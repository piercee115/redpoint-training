import { NextResponse } from "next/server";
import { auth, validatePasswordComplexity } from "@/lib/auth";
import { headers } from "next/headers";
import {
  getAllUsersWithProgress,
  approveUserInDb,
  denyUserInDb,
  updateUserRoleInDb,
  deleteUserFromDb,
  isRegistrationEnabled,
  setRegistrationEnabled,
  logAdminAction,
  canActorManageUser,
  canActorAssignRole,
  db,
} from "@/lib/db";

async function verifyAdminOrManager() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return { error: "Unauthorized. Please sign in.", status: 401 };
  }

  // Check role from database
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

    const users = getAllUsersWithProgress();
    const registrationEnabled = isRegistrationEnabled();
    const actorRole = authCheck.role;
    return NextResponse.json({ users, registrationEnabled, actorRole });
  } catch (err) {
    console.error("GET /api/admin/users error:", err);
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 });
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
    const { action, userId, role, name, email, password, enabled } = body;

    if (action === "toggleRegistration") {
      if (actorRole !== "admin") {
        return NextResponse.json(
          { error: "Access Denied. Only Administrators can toggle public registration." },
          { status: 403 }
        );
      }

      const targetState = Boolean(enabled);
      setRegistrationEnabled(targetState);

      logAdminAction({
        actorId: actor.id,
        actorName: actor.name || actor.email,
        actorEmail: actor.email,
        actorRole,
        action: "toggle_registration",
        details: `Public staff registration set to ${targetState ? "OPEN" : "CLOSED"}`,
      });

      return NextResponse.json({
        success: true,
        registrationEnabled: targetState,
        message: targetState
          ? "Public staff registration is now OPEN."
          : "Public staff registration is now CLOSED.",
      });
    }

    if (action === "approve") {
      if (!userId) return NextResponse.json({ error: "userId is required" }, { status: 400 });
      const targetUser = db.prepare("SELECT name, email, role FROM user WHERE id = ?").get(userId) as { name?: string; email?: string; role?: string } | undefined;
      const targetRole = targetUser?.role || "staff";

      const check = canActorManageUser(actorRole, targetRole, userId, actor.id);
      if (!check.allowed) {
        return NextResponse.json({ error: check.reason || "Forbidden" }, { status: 403 });
      }

      approveUserInDb(userId);

      logAdminAction({
        actorId: actor.id,
        actorName: actor.name || actor.email,
        actorEmail: actor.email,
        actorRole,
        action: "approve_user",
        targetId: userId,
        targetName: targetUser?.name || "Staff Member",
        targetEmail: targetUser?.email,
        details: `Approved registration for ${targetUser?.name || targetUser?.email || userId}`,
      });

      return NextResponse.json({ success: true, message: "User approved successfully" });
    }

    if (action === "deny") {
      if (!userId) return NextResponse.json({ error: "userId is required" }, { status: 400 });
      const targetUser = db.prepare("SELECT name, email, role FROM user WHERE id = ?").get(userId) as { name?: string; email?: string; role?: string } | undefined;
      const targetRole = targetUser?.role || "staff";

      const check = canActorManageUser(actorRole, targetRole, userId, actor.id);
      if (!check.allowed) {
        return NextResponse.json({ error: check.reason || "Forbidden" }, { status: 403 });
      }

      denyUserInDb(userId);

      logAdminAction({
        actorId: actor.id,
        actorName: actor.name || actor.email,
        actorEmail: actor.email,
        actorRole,
        action: "deny_user",
        targetId: userId,
        targetName: targetUser?.name || "Staff Member",
        targetEmail: targetUser?.email,
        details: `Denied registration request for ${targetUser?.name || targetUser?.email || userId}`,
      });

      return NextResponse.json({ success: true, message: "User registration denied" });
    }

    if (action === "updateRole") {
      if (!userId || !role) return NextResponse.json({ error: "userId and role are required" }, { status: 400 });
      const targetUser = db.prepare("SELECT name, email, role FROM user WHERE id = ?").get(userId) as { name?: string; email?: string; role?: string } | undefined;
      const prevRole = targetUser?.role || "staff";

      // 1. Can actor manage target?
      const manageCheck = canActorManageUser(actorRole, prevRole, userId, actor.id);
      if (!manageCheck.allowed) {
        return NextResponse.json({ error: manageCheck.reason || "Forbidden" }, { status: 403 });
      }

      // 2. Can actor assign target role?
      const assignCheck = canActorAssignRole(actorRole, role);
      if (!assignCheck.allowed) {
        return NextResponse.json({ error: assignCheck.reason || "Forbidden" }, { status: 403 });
      }

      updateUserRoleInDb(userId, role);

      logAdminAction({
        actorId: actor.id,
        actorName: actor.name || actor.email,
        actorEmail: actor.email,
        actorRole,
        action: "update_role",
        targetId: userId,
        targetName: targetUser?.name || "Staff Member",
        targetEmail: targetUser?.email,
        details: `Changed role from '${prevRole}' to '${role}' for ${targetUser?.name || targetUser?.email || userId}`,
      });

      return NextResponse.json({ success: true, message: "Role updated" });
    }

    if (action === "delete") {
      if (!userId) return NextResponse.json({ error: "userId is required" }, { status: 400 });
      if (userId === actor.id) {
        return NextResponse.json({ error: "You cannot delete your own account while signed in." }, { status: 400 });
      }

      const targetUser = db.prepare("SELECT name, email, role FROM user WHERE id = ?").get(userId) as { name?: string; email?: string; role?: string } | undefined;
      const targetRole = targetUser?.role || "staff";

      const check = canActorManageUser(actorRole, targetRole, userId, actor.id);
      if (!check.allowed) {
        return NextResponse.json({ error: check.reason || "Forbidden" }, { status: 403 });
      }

      deleteUserFromDb(userId);

      logAdminAction({
        actorId: actor.id,
        actorName: actor.name || actor.email,
        actorEmail: actor.email,
        actorRole,
        action: "delete_user",
        targetId: userId,
        targetName: targetUser?.name || "Staff Member",
        targetEmail: targetUser?.email,
        details: `Permanently deleted account ${targetUser?.name || targetUser?.email || userId} (Role: ${targetRole})`,
      });

      return NextResponse.json({ success: true, message: "User deleted" });
    }

    if (action === "create") {
      if (!email || !password || !name) {
        return NextResponse.json({ error: "Name, email, and password are required" }, { status: 400 });
      }

      const passCheck = validatePasswordComplexity(password);
      if (!passCheck.valid) {
        return NextResponse.json({ error: passCheck.reason || "Password does not meet complexity requirements." }, { status: 400 });
      }

      const desiredRole = role || "staff";
      const assignCheck = canActorAssignRole(actorRole, desiredRole);
      if (!assignCheck.allowed) {
        return NextResponse.json({ error: assignCheck.reason || "Forbidden" }, { status: 403 });
      }

      // Check if user exists
      const existing = db.prepare("SELECT id FROM user WHERE LOWER(email) = ?").get(email.toLowerCase().trim());
      if (existing) {
        return NextResponse.json({ error: "A user with this email already exists." }, { status: 400 });
      }

      // Create through Better-Auth
      try {
        const created = await auth.api.signUpEmail({
          body: {
            email: email.trim().toLowerCase(),
            password,
            name: name.trim(),
          },
        });

        if (created?.user?.id) {
          db.prepare("UPDATE user SET role = ?, status = 'approved' WHERE id = ?").run(desiredRole, created.user.id);
        }

        logAdminAction({
          actorId: actor.id,
          actorName: actor.name || actor.email,
          actorEmail: actor.email,
          actorRole,
          action: "create_user",
          targetId: created?.user?.id || null,
          targetName: name.trim(),
          targetEmail: email.trim().toLowerCase(),
          details: `Directly provisioned and approved user ${name} with role '${desiredRole}'`,
        });

        return NextResponse.json({ success: true, user: created?.user });
      } catch (err: unknown) {
        return NextResponse.json({ error: (err as Error).message || "Failed to create user" }, { status: 400 });
      }
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    console.error("POST /api/admin/users error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
