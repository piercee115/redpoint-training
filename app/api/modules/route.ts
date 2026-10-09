import { NextResponse } from "next/server";
import { getGroupedModules, getAllModules, getStaffTrackGroups } from "@/lib/modules";

export async function GET() {
  try {
    const groups = getGroupedModules();
    const staffTrackGroups = getStaffTrackGroups();
    const modules = getAllModules();
    return NextResponse.json({
      groups,
      staffTrackGroups,
      totalCount: modules.length,
    });
  } catch {
    return NextResponse.json({ error: "Failed to load modules" }, { status: 500 });
  }
}
