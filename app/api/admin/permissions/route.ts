import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import {
  getRolePermissions,
  setRolePermissions,
  logAdminAction,
  RolePermissionsMatrix,
  ALL_STATION_IDS,
  db,
} from "@/lib/db";
import { STATION_META } from "@/lib/types";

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

    const permissions = getRolePermissions();
    const canEdit = authCheck.role === "admin";

    return NextResponse.json({
      permissions,
      stations: STATION_META,
      allStationIds: ALL_STATION_IDS,
      actorRole: authCheck.role,
      canEdit,
    });
  } catch (err) {
    console.error("GET /api/admin/permissions error:", err);
    return NextResponse.json({ error: "Failed to fetch role permissions" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const authCheck = await verifyAdminOrManager();
    if ("error" in authCheck) {
      return NextResponse.json({ error: authCheck.error }, { status: authCheck.status });
    }

    // Strict Anti-Escalation Check: Only Admins can modify the role permissions matrix
    if (authCheck.role !== "admin") {
      return NextResponse.json(
        { error: "Access Denied. Only Administrators can configure role access permissions." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { permissions } = body as { permissions: Partial<RolePermissionsMatrix> };

    if (!permissions || typeof permissions !== "object") {
      return NextResponse.json({ error: "Invalid permissions payload" }, { status: 400 });
    }

    const updated = setRolePermissions(permissions);

    const actor = authCheck.session.user;
    const details = `Updated station access permissions for roles (Staff: ${updated.staff.length} stations, Manager: ${updated.manager.length} stations, Admin: ${updated.admin.length} stations)`;

    logAdminAction({
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorEmail: actor.email,
      actorRole: "admin",
      action: "update_role_permissions",
      details,
    });

    return NextResponse.json({
      success: true,
      permissions: updated,
      message: "Role station permissions successfully updated.",
    });
  } catch (err) {
    console.error("POST /api/admin/permissions error:", err);
    return NextResponse.json({ error: "Failed to update role permissions" }, { status: 500 });
  }
}
