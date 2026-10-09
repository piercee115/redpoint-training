import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import {
  getInviteTokensFromDb,
  createInviteTokenInDb,
  revokeInviteTokenInDb,
  deleteInviteTokenFromDb,
  canActorAssignRole,
  logAdminAction,
  db,
} from "@/lib/db";

async function verifyAdminOrManager() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return { error: "Unauthorized. Please sign in.", status: 401 };
  }

  const userRow = db
    .prepare("SELECT role, status FROM user WHERE id = ?")
    .get(session.user.id) as { role?: string; status?: string } | undefined;

  const role = (userRow?.role || (session.user as { role?: string }).role || "staff") as "admin" | "manager" | "staff";
  const isApproved = userRow?.status === "approved";

  if (!isApproved || (role !== "admin" && role !== "manager")) {
    return { error: "Access Denied. Administrator or Manager permissions required.", status: 403 };
  }

  return { session, role };
}

export async function GET() {
  try {
    const authCheck = await verifyAdminOrManager();
    if ("error" in authCheck) {
      return NextResponse.json({ error: authCheck.error }, { status: authCheck.status });
    }

    const invites = getInviteTokensFromDb(200);
    return NextResponse.json({ invites, actorRole: authCheck.role });
  } catch (err) {
    console.error("GET /api/admin/invites error:", err);
    return NextResponse.json({ error: "Failed to fetch invite links" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const authCheck = await verifyAdminOrManager();
    if ("error" in authCheck) {
      return NextResponse.json({ error: authCheck.error }, { status: authCheck.status });
    }

    const actor = authCheck.session.user;
    const actorRole = authCheck.role;

    const body = await req.json();
    const {
      assignedRole = "staff",
      recipientEmail,
      recipientName,
      expiresInHours,
    } = body;

    // Validate role escalation
    const roleCheck = canActorAssignRole(actorRole, assignedRole);
    if (!roleCheck.allowed) {
      return NextResponse.json({ error: roleCheck.reason || "Unauthorized role assignment." }, { status: 403 });
    }

    // Calculate expiry date if specified
    let expiresAt: string | null = null;
    if (expiresInHours && typeof expiresInHours === "number" && expiresInHours > 0) {
      const exp = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);
      expiresAt = exp.toISOString();
    }

    const invite = createInviteTokenInDb({
      assignedRole: assignedRole as "admin" | "manager" | "staff",
      createdByUserId: actor.id,
      createdByName: actor.name || actor.email,
      recipientEmail: recipientEmail?.trim() || null,
      recipientName: recipientName?.trim() || null,
      expiresAt,
      maxUses: 1,
    });

    logAdminAction({
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorEmail: actor.email,
      actorRole,
      action: "create_invite_token",
      targetName: recipientName || null,
      targetEmail: recipientEmail || null,
      details: `Generated one-time auto-approved invite link (${assignedRole.toUpperCase()}) for ${recipientName || recipientEmail || "general onboarding"} (Expires: ${expiresAt ? new Date(expiresAt).toLocaleString() : "Never"})`,
    });

    const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "localhost:3000";
    const proto = req.headers.get("x-forwarded-proto") || "http";
    const baseUrl = `${proto}://${host}`;
    const inviteUrl = `${baseUrl}/login?invite=${invite.token}`;

    return NextResponse.json({
      success: true,
      invite,
      inviteUrl,
      message: `One-time invite link generated for ${assignedRole.toUpperCase()} role.`,
    });
  } catch (err) {
    console.error("POST /api/admin/invites error:", err);
    return NextResponse.json({ error: "Failed to generate invite link." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const authCheck = await verifyAdminOrManager();
    if ("error" in authCheck) {
      return NextResponse.json({ error: authCheck.error }, { status: authCheck.status });
    }

    const actor = authCheck.session.user;
    const actorRole = authCheck.role;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const permanent = searchParams.get("permanent") === "true";

    if (!id) {
      return NextResponse.json({ error: "Invite ID is required." }, { status: 400 });
    }

    if (permanent) {
      deleteInviteTokenFromDb(id);
      logAdminAction({
        actorId: actor.id,
        actorName: actor.name || actor.email,
        actorEmail: actor.email,
        actorRole,
        action: "delete_invite_token",
        targetId: id,
        details: `Permanently deleted invite record ${id}`,
      });
    } else {
      revokeInviteTokenInDb(id);
      logAdminAction({
        actorId: actor.id,
        actorName: actor.name || actor.email,
        actorEmail: actor.email,
        actorRole,
        action: "revoke_invite_token",
        targetId: id,
        details: `Revoked one-time invite token ${id}`,
      });
    }

    return NextResponse.json({
      success: true,
      message: permanent ? "Invite link removed." : "Invite link revoked.",
    });
  } catch (err) {
    console.error("DELETE /api/admin/invites error:", err);
    return NextResponse.json({ error: "Failed to revoke invite link." }, { status: 500 });
  }
}
