import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { getModuleCompletionLogs, db } from "@/lib/db";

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

  const role = userRow?.role || (session.user as { role?: string }).role;
  const isApproved = userRow?.status === "approved";

  if (!isApproved || (role !== "admin" && role !== "manager")) {
    return { error: "Access Denied. Administrator or Manager permissions required.", status: 403 };
  }

  return { session, role };
}

export async function GET(req: Request) {
  try {
    const authCheck = await verifyAdminOrManager();
    if ("error" in authCheck) {
      return NextResponse.json({ error: authCheck.error }, { status: authCheck.status });
    }

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId") || undefined;
    const moduleSlug = searchParams.get("moduleSlug") || undefined;
    const statusParam = searchParams.get("status");
    const status = statusParam === "passed" || statusParam === "failed" ? statusParam : "all";
    const category = searchParams.get("category") || undefined;
    const search = searchParams.get("search") || undefined;
    const limit = Math.min(500, Math.max(1, parseInt(searchParams.get("limit") || "100", 10)));
    const offset = Math.max(0, parseInt(searchParams.get("offset") || "0", 10));

    const result = getModuleCompletionLogs({
      userId,
      moduleSlug,
      status,
      category,
      search,
      limit,
      offset,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("GET /api/admin/completion-logs error:", err);
    return NextResponse.json({ error: "Failed to fetch completion logs" }, { status: 500 });
  }
}
