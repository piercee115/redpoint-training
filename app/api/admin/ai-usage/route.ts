import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { getAIUsageStats, db } from "@/lib/db";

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

export async function GET() {
  try {
    const authCheck = await verifyAdminOrManager();
    if ("error" in authCheck) {
      return NextResponse.json({ error: authCheck.error }, { status: authCheck.status });
    }

    const stats = getAIUsageStats();
    return NextResponse.json(stats);
  } catch (err) {
    console.error("Failed to get AI usage stats:", err);
    return NextResponse.json({ error: "Failed to load AI usage statistics" }, { status: 500 });
  }
}
