import { NextResponse } from "next/server";
import { getRolePermissions, ALL_STATION_IDS } from "@/lib/db";
import { STATION_META } from "@/lib/types";

export async function GET() {
  try {
    const permissions = getRolePermissions();
    return NextResponse.json({
      permissions,
      stations: STATION_META,
      allStationIds: ALL_STATION_IDS,
    });
  } catch {
    return NextResponse.json({ error: "Failed to load permissions" }, { status: 500 });
  }
}
