import { NextResponse } from "next/server";
import { findInviteTokenInDb } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token")?.trim();

    if (!token) {
      return NextResponse.json({ valid: false, error: "Invite token is required." }, { status: 400 });
    }

    const invite = findInviteTokenInDb(token);

    if (!invite) {
      return NextResponse.json({ valid: false, error: "Invalid or unrecognized invite link." }, { status: 404 });
    }

    if (invite.revoked) {
      return NextResponse.json({ valid: false, error: "This invite link has been revoked by an administrator." }, { status: 410 });
    }

    if (invite.isUsed >= invite.maxUses) {
      return NextResponse.json({
        valid: false,
        error: "This one-time invite link has already been used.",
        usedAt: invite.usedAt,
        usedByName: invite.usedByName,
      }, { status: 410 });
    }

    if (invite.expiresAt && new Date(invite.expiresAt) < new Date()) {
      return NextResponse.json({
        valid: false,
        error: "This invite link has expired. Please request a new invite from gym management.",
        expiresAt: invite.expiresAt,
      }, { status: 410 });
    }

    return NextResponse.json({
      valid: true,
      token: invite.token,
      assignedRole: invite.assignedRole,
      recipientEmail: invite.recipientEmail,
      recipientName: invite.recipientName,
      createdByName: invite.createdByName,
      expiresAt: invite.expiresAt,
    });
  } catch (err) {
    console.error("GET /api/invites/validate error:", err);
    return NextResponse.json({ valid: false, error: "Failed to validate invite link." }, { status: 500 });
  }
}
