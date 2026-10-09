import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { getUserProgressFromDb, saveUserProgressToDb, logModuleCompletion, db } from "@/lib/db";

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.id) {
      return NextResponse.json({ completed: [], favorites: [], quizScores: {} });
    }

    const progress = getUserProgressFromDb(session.user.id);
    return NextResponse.json(progress);
  } catch (err) {
    console.error("GET /api/progress error:", err);
    return NextResponse.json({ completed: [], favorites: [], quizScores: {} });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const saved = saveUserProgressToDb(session.user.id, body);

    // If an SOP completion/quiz attempt event was submitted, log it to module_completion_logs
    if (body.completionEvent) {
      try {
        const userRow = db
          .prepare("SELECT name, email, role FROM user WHERE id = ?")
          .get(session.user.id) as { name?: string; email?: string; role?: string } | undefined;

        const event = body.completionEvent;
        logModuleCompletion({
          userId: session.user.id,
          userName: userRow?.name || session.user.name || session.user.email || "Staff Member",
          userEmail: userRow?.email || session.user.email || "",
          userRole: userRow?.role || (session.user as { role?: string }).role || "staff",
          moduleSlug: event.moduleSlug || event.slug,
          moduleTitle: event.moduleTitle || event.title || event.moduleSlug || "Module Knowledge Check",
          category: event.category || "Staff Training",
          readTime: event.readTime || "4 min",
          timeSpentSeconds: event.timeSpentSeconds,
          quizScore: typeof event.score === "number" ? event.score : (event.quizScore ?? 2),
          quizTotal: typeof event.total === "number" ? event.total : (event.quizTotal ?? 2),
          quizPassed: Boolean(event.passed ?? event.quizPassed),
        });
      } catch (logErr) {
        console.error("Failed to log module completion event:", logErr);
      }
    }

    return NextResponse.json(saved);
  } catch (err) {
    console.error("POST /api/progress error:", err);
    return NextResponse.json({ error: "Failed to save progress" }, { status: 500 });
  }
}

