import { auth, validatePasswordComplexity } from "@/lib/auth";
import { db, logAdminAction } from "@/lib/db";
import { sendPasswordResetEmail } from "@/lib/email";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const reqHeaders = await headers();
    const session = await auth.api.getSession({ headers: reqHeaders });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const actor = session.user as {
      id: string;
      name?: string;
      email: string;
      role?: string;
    };
    const actorRole = actor.role || "staff";

    if (actorRole !== "admin" && actorRole !== "manager") {
      return NextResponse.json(
        { error: "Forbidden: Only Gym Managers and Administrators can perform password resets." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { action, userId, tempPassword } = body;

    if (!userId || !action) {
      return NextResponse.json(
        { error: "Missing required parameters (userId and action are required)." },
        { status: 400 }
      );
    }

    const targetUser = db
      .prepare("SELECT id, name, email, role FROM user WHERE id = ?")
      .get(userId) as
      | { id: string; name: string; email: string; role: string }
      | undefined;

    if (!targetUser) {
      return NextResponse.json({ error: "Target user not found." }, { status: 404 });
    }

    // Role safety: Managers cannot reset Administrator accounts
    if (actorRole === "manager" && targetUser.role === "admin") {
      return NextResponse.json(
        { error: "Forbidden: Managers cannot reset passwords for Administrator accounts." },
        { status: 403 }
      );
    }

    // Derive public base origin
    const origin =
      reqHeaders.get("origin") ||
      (reqHeaders.get("x-forwarded-host")
        ? `${reqHeaders.get("x-forwarded-proto") || "https"}://${reqHeaders.get("x-forwarded-host")}`
        : null) ||
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.BETTER_AUTH_URL ||
      "https://redpoint.bowieslab.xyz";

    const cleanOrigin = origin.replace(/\/$/, "");

    // 1. Generate 1-Time Reset Link
    if (action === "generate_link") {
      const token = crypto.randomBytes(24).toString("hex");
      const expiresAt = new Date(Date.now() + 3600 * 1000); // 1 hour

      db.prepare(`
        INSERT INTO verification (id, identifier, value, expiresAt, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        `reset-password:${token}`,
        targetUser.id,
        expiresAt.toISOString(),
        new Date().toISOString(),
        new Date().toISOString()
      );

      const resetUrl = `${cleanOrigin}/reset-password?token=${token}`;

      logAdminAction({
        actorId: actor.id,
        actorName: actor.name || actor.email,
        actorEmail: actor.email,
        actorRole,
        action: "generate_reset_link",
        targetId: targetUser.id,
        targetName: targetUser.name,
        targetEmail: targetUser.email,
        details: `Generated 1-time password reset link for ${targetUser.email} (valid 1 hour).`,
      });

      return NextResponse.json({
        success: true,
        resetUrl,
        expiresAt: expiresAt.toISOString(),
      });
    }

    // 2. Send Reset Email via Resend/Email service
    if (action === "send_email") {
      const token = crypto.randomBytes(24).toString("hex");
      const expiresAt = new Date(Date.now() + 3600 * 1000);

      db.prepare(`
        INSERT INTO verification (id, identifier, value, expiresAt, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        `reset-password:${token}`,
        targetUser.id,
        expiresAt.toISOString(),
        new Date().toISOString(),
        new Date().toISOString()
      );

      const resetUrl = `${cleanOrigin}/reset-password?token=${token}`;

      const emailResult = await sendPasswordResetEmail({
        to: targetUser.email,
        name: targetUser.name,
        resetUrl,
      });

      logAdminAction({
        actorId: actor.id,
        actorName: actor.name || actor.email,
        actorEmail: actor.email,
        actorRole,
        action: "send_reset_email",
        targetId: targetUser.id,
        targetName: targetUser.name,
        targetEmail: targetUser.email,
        details: `Triggered password reset email for ${targetUser.email} (Method: ${emailResult.method}).`,
      });

      if (emailResult.method === "failed") {
        return NextResponse.json({
          success: true,
          emailDelivered: false,
          method: "failed",
          resetUrl,
          error: emailResult.error,
          message: `Email dispatch failed (${emailResult.error}). A secure reset link has been generated below for manual delivery.`,
        });
      }

      return NextResponse.json({
        success: true,
        emailDelivered: true,
        method: emailResult.method,
        resetUrl: emailResult.method === "logged" ? resetUrl : undefined,
        message:
          emailResult.method === "resend"
            ? "Password reset email delivered to staff inbox."
            : "Reset link generated and logged to system audit log.",
      });
    }

    // 3. Set Temporary Password Directly
    if (action === "set_password") {
      if (!tempPassword) {
        return NextResponse.json(
          { error: "Temporary password is required." },
          { status: 400 }
        );
      }

      const passCheck = validatePasswordComplexity(tempPassword);
      if (!passCheck.valid) {
        return NextResponse.json(
          { error: passCheck.reason || "Password does not meet complexity requirements." },
          { status: 400 }
        );
      }

      // Create a temporary verification token and consume it via Better-Auth resetPassword
      const token = crypto.randomBytes(24).toString("hex");
      const expiresAt = new Date(Date.now() + 300 * 1000); // 5 min

      db.prepare(`
        INSERT INTO verification (id, identifier, value, expiresAt, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        `reset-password:${token}`,
        targetUser.id,
        expiresAt.toISOString(),
        new Date().toISOString(),
        new Date().toISOString()
      );

      await auth.api.resetPassword({
        body: {
          token,
          newPassword: tempPassword,
        },
      });

      // Revoke any active sessions for the user so they must log in with the new password
      db.prepare("DELETE FROM session WHERE userId = ?").run(targetUser.id);

      logAdminAction({
        actorId: actor.id,
        actorName: actor.name || actor.email,
        actorEmail: actor.email,
        actorRole,
        action: "admin_set_password",
        targetId: targetUser.id,
        targetName: targetUser.name,
        targetEmail: targetUser.email,
        details: `Administrator set a temporary password and revoked existing sessions for ${targetUser.email}.`,
      });

      return NextResponse.json({
        success: true,
        message: "Password updated successfully. Existing sessions have been revoked.",
      });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err: unknown) {
    console.error("[Admin Password Reset Error]:", err);
    return NextResponse.json(
      { error: (err as Error).message || "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
