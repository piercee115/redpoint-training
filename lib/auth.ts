import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import {
  db,
  isRegistrationEnabled,
  findInviteTokenInDb,
  consumeInviteTokenInDb,
  logAdminAction,
} from "./db";
import { sendPasswordResetEmail } from "./email";

const DEFAULT_APPROVED_EMAILS = [
  "staff@redpointclimbing.com",
  "manager@redpointclimbing.com",
  "admin@redpointclimbing.com",
  "trainer@redpointclimbing.com",
  "user@example.com",
];

function isAdminEmailAddress(email: string | undefined): boolean {
  if (!email) return false;
  const clean = email.toLowerCase().trim();
  if (clean === "admin@redpointclimbing.com") return true;
  const extra = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return extra.includes(clean);
}

export function getApprovedEmails(): string[] {
  const envEmails = process.env.APPROVED_STAFF_EMAILS;
  if (!envEmails) return DEFAULT_APPROVED_EMAILS;
  return envEmails
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isEmailWhitelisted(email: string): boolean {
  if (!email) return false;
  const clean = email.toLowerCase().trim();

  // Allow any @redpointclimbing.com staff email or explicitly whitelisted email
  if (clean.endsWith("@redpointclimbing.com")) return true;

  const approved = getApprovedEmails();
  return approved.includes(clean);
}

export function validatePasswordComplexity(password: string): { valid: boolean; reason?: string } {
  if (!password || password.length < 8) {
    return { valid: false, reason: "Password must be at least 8 characters long." };
  }
  if (!/[a-zA-Z]/.test(password)) {
    return { valid: false, reason: "Password must contain at least one letter." };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, reason: "Password must contain at least one number." };
  }
  if (!/[^a-zA-Z0-9]/.test(password)) {
    return { valid: false, reason: "Password must contain at least one special character (!@#$%^&* etc)." };
  }
  return { valid: true };
}

const TRUSTED_ORIGIN_PATTERNS = [
  /^https?:\/\/redpoint\.bowieslab\.xyz$/,
  /^https?:\/\/.*\.bowieslab\.xyz$/,
  /^https?:\/\/localhost(:\d+)?$/,
  /^https?:\/\/127\.0\.0\.1(:\d+)?$/,
  /^https?:\/\/10\.0\.0\.\d+(:\d+)?$/,
  /^https?:\/\/100\.120\.\d+\.\d+(:\d+)?$/,
  /^https?:\/\/0\.0\.0\.0(:\d+)?$/,
];

function isOriginAllowed(originStr: string): boolean {
  if (!originStr) return false;
  return TRUSTED_ORIGIN_PATTERNS.some((pattern) => pattern.test(originStr));
}

export const auth = betterAuth({
  database: db,
  baseURL: process.env.BETTER_AUTH_URL || "https://redpoint.bowieslab.xyz",
  secret:
    process.env.BETTER_AUTH_SECRET ||
    "dev-only-better-auth-secret-32chars",
  trustedOrigins: async (request: Request | undefined) => {
    const origin = request?.headers?.get("origin");
    const host =
      request?.headers?.get("x-forwarded-host") ||
      request?.headers?.get("host");
    const proto = request?.headers?.get("x-forwarded-proto") || "http";

    const allowed = [
      "https://redpoint.bowieslab.xyz",
      "http://redpoint.bowieslab.xyz",
      "https://dev.redpoint.bowieslab.xyz",
      "http://dev.redpoint.bowieslab.xyz",
      "https://redpoint-dev.bowieslab.xyz",
      "http://redpoint-dev.bowieslab.xyz",
      "http://localhost:3000",
      "http://localhost:3005",
      "http://localhost:3027",
      "http://localhost:3028",
      "http://localhost:8080",
      "http://127.0.0.1:3000",
      "http://127.0.0.1:3005",
      "http://127.0.0.1:3027",
      "http://127.0.0.1:3028",
      "http://127.0.0.1:3027",
      "http://127.0.0.1:3005",
      "http://127.0.0.1:3028",
      "http://127.0.0.1:8080",
      "http://127.0.0.1:3005",
      "http://127.0.0.1:3027",
      "http://127.0.0.1:3028",
      "http://0.0.0.0:3005",
      "http://0.0.0.0:3027",
      "http://0.0.0.0:3028",
    ];

    if (origin && isOriginAllowed(origin)) {
      allowed.push(origin);
    }
    if (host) {
      const constructedWithProto = `${proto}://${host}`;
      const constructedHttp = `http://${host}`;
      const constructedHttps = `https://${host}`;

      if (isOriginAllowed(constructedWithProto)) allowed.push(constructedWithProto);
      if (isOriginAllowed(constructedHttp)) allowed.push(constructedHttp);
      if (isOriginAllowed(constructedHttps)) allowed.push(constructedHttps);
    }

    return Array.from(new Set(allowed));
  },
  advanced: {
    trustedProxyHeaders: true,
    useSecureCookies: process.env.NODE_ENV === "production",
    disableCSRFCheck: process.env.NODE_ENV !== "production",
  },
  session: {
    expiresIn: 60 * 60 * 8, // 8 hours absolute session expiration (standard staff shift)
    updateAge: 60 * 15, // Rolling session refresh every 15 minutes of active usage
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
    resetPasswordTokenExpiresIn: 3600,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url, token }, request) => {
      const headerOrigin = request?.headers?.get?.("origin");
      const host =
        request?.headers?.get?.("x-forwarded-host") ||
        request?.headers?.get?.("host");
      const proto =
        request?.headers?.get?.("x-forwarded-proto") ||
        (host?.includes("localhost") || host?.includes("127.0.0.1") || host?.includes("127.0.0.1") ? "http" : "https");

      const origin =
        headerOrigin ||
        (host ? `${proto}://${host}` : null) ||
        process.env.NEXT_PUBLIC_APP_URL ||
        process.env.BETTER_AUTH_URL ||
        (process.env.PORT === "3028" ? "https://dev.redpoint.bowieslab.xyz" : "https://redpoint.bowieslab.xyz");

      const resetUrl = `${origin.replace(/\/$/, "")}/reset-password?token=${token}`;

      await sendPasswordResetEmail({
        to: user.email,
        name: user.name || user.email,
        resetUrl,
      });
    },
    onPasswordReset: async ({ user }) => {
      try {
        logAdminAction({
          actorId: user.id,
          actorName: user.name || user.email,
          actorEmail: user.email,
          actorRole: (user as Record<string, unknown>).role
            ? String((user as Record<string, unknown>).role)
            : "staff",
          action: "password_reset_completed",
          targetId: user.id,
          targetEmail: user.email,
          details: "Staff member completed password reset.",
        });
      } catch {}
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "staff",
      },
      status: {
        type: "string",
        defaultValue: "pending",
      },
    },
  },
  plugins: [nextCookies()],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      // 0. Enforce password complexity on reset password
      if (ctx.path === "/reset-password") {
        const password = ctx.body?.newPassword;
        if (password) {
          const passCheck = validatePasswordComplexity(password);
          if (!passCheck.valid) {
            throw new APIError("BAD_REQUEST", {
              message: passCheck.reason || "Password does not meet complexity requirements.",
            });
          }
        }
      }
      // 1. Check if public staff registration is enabled or if valid invite token is provided
      if (ctx.path === "/sign-up/email") {
        const password = ctx.body?.password;
        const passCheck = validatePasswordComplexity(password);
        if (!passCheck.valid) {
          throw new APIError("BAD_REQUEST", {
            message: passCheck.reason || "Password does not meet complexity requirements.",
          });
        }

        const email = ctx.body?.email?.toLowerCase()?.trim();
        const isAdminEmail = isAdminEmailAddress(email);

        const rawToken =
          ctx.headers?.get?.("x-invite-token") ||
          (ctx.query as Record<string, unknown> | undefined)?.invite;
        const inviteToken = rawToken ? String(rawToken).trim() : null;

        if (inviteToken) {
          const invite = findInviteTokenInDb(inviteToken);
          if (!invite) {
            throw new APIError("BAD_REQUEST", {
              message: "Invalid or unrecognized invite link. Please check the URL or request a new invite.",
            });
          }
          if (invite.revoked) {
            throw new APIError("FORBIDDEN", {
              message: "This invite link has been revoked by gym management.",
            });
          }
          if (invite.isUsed >= invite.maxUses) {
            throw new APIError("FORBIDDEN", {
              message: "This one-time invite link has already been used.",
            });
          }
          if (invite.expiresAt && new Date(invite.expiresAt) < new Date()) {
            throw new APIError("FORBIDDEN", {
              message: "This invite link has expired. Please contact management for a new link.",
            });
          }
          if (invite.recipientEmail && email !== invite.recipientEmail.toLowerCase().trim()) {
            throw new APIError("BAD_REQUEST", {
              message: `This invite link was generated for ${invite.recipientEmail}. Please sign up using that email address.`,
            });
          }
          // Valid invite token -> bypasses public registration closure!
        } else if (!isAdminEmail && !isRegistrationEnabled()) {
          throw new APIError("FORBIDDEN", {
            message:
              "Staff registration is currently closed by gym management. Please contact an administrator or use an invite link.",
          });
        }
      }

      // 2. Approval status check on sign in
      if (ctx.path === "/sign-in/email") {
        const email = ctx.body?.email?.toLowerCase()?.trim();
        if (email) {
          const userRow = db
            .prepare("SELECT status FROM user WHERE LOWER(email) = ?")
            .get(email) as { status?: string } | undefined;

          if (userRow) {
            if (userRow.status === "pending") {
              throw new APIError("FORBIDDEN", {
                message:
                  "Account Pending Approval. An administrator or gym manager must approve your registration before you can log in.",
              });
            }
            if (userRow.status === "denied") {
              throw new APIError("FORBIDDEN", {
                message:
                  "Registration Denied. Your staff account request was not approved by gym management.",
              });
            }
          }
        }
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const email = ctx.body?.email?.toLowerCase()?.trim();
        const isAdmin = isAdminEmailAddress(email);

        const rawToken =
          ctx.headers?.get?.("x-invite-token") ||
          (ctx.query as Record<string, unknown> | undefined)?.invite;
        const inviteToken = rawToken ? String(rawToken).trim() : null;

        if (isAdmin) {
          db.prepare("UPDATE user SET role = 'admin', status = 'approved' WHERE LOWER(email) = ?").run(email);
        } else if (inviteToken) {
          const invite = findInviteTokenInDb(inviteToken);
          if (invite && !invite.revoked && invite.isUsed < invite.maxUses) {
            const userRow = db
              .prepare("SELECT id, name, email FROM user WHERE LOWER(email) = ?")
              .get(email) as { id: string; name: string; email: string } | undefined;

            if (userRow) {
              const assignedRole = invite.assignedRole || "staff";
              db.prepare("UPDATE user SET role = ?, status = 'approved', updatedAt = ? WHERE id = ?").run(
                assignedRole,
                new Date().toISOString(),
                userRow.id
              );
              consumeInviteTokenInDb(invite.token, userRow);
              logAdminAction({
                actorId: userRow.id,
                actorName: userRow.name || userRow.email,
                actorEmail: userRow.email,
                actorRole: assignedRole,
                action: "use_invite_token",
                targetId: userRow.id,
                targetName: userRow.name,
                targetEmail: userRow.email,
                details: `Redeemed one-time invite token created by ${invite.createdByName}. Role: ${assignedRole.toUpperCase()}. Auto-approved.`,
              });
              // Auto-approved invited users stay logged in immediately
            }
          }
        } else if (email) {
          const userRow = db
            .prepare("SELECT id FROM user WHERE LOWER(email) = ?")
            .get(email) as { id: string } | undefined;

          if (userRow) {
            // Explicitly set pending status and staff role for public self-registration
            db.prepare("UPDATE user SET role = 'staff', status = 'pending' WHERE id = ?").run(userRow.id);
            // Invalidate any session auto-created on sign-up so pending user is not logged in
            db.prepare("DELETE FROM session WHERE userId = ?").run(userRow.id);
          }
        }
      }
    }),
  },
});

export type Session = typeof auth.$Infer.Session;
