import { logAdminAction } from "./db";

export interface SendPasswordResetParams {
  to: string;
  name?: string;
  resetUrl: string;
}

export interface EmailSendResult {
  success: boolean;
  messageId?: string;
  method: "resend" | "logged" | "failed";
  error?: string;
}

/**
 * Determines the sender address.
 * Defaults to 'Redpoint Training <training@redpointclimbing.com>' or 'onboarding@resend.dev' for sandbox.
 */
function getFromAddress(): string {
  let from = (
    process.env.EMAIL_FROM ||
    process.env.RESEND_FROM ||
    process.env.FROM_EMAIL ||
    "Redpoint Training <onboarding@resend.dev>"
  ).trim();

  // Ensure trailing angle bracket if opening bracket exists
  if (from.includes("<") && !from.includes(">")) {
    from = `${from}>`;
  }
  return from;
}

/**
 * Generates an accessible, gym-branded HTML email for password resets.
 */
function buildPasswordResetHtml({ name, resetUrl }: { name?: string; resetUrl: string }): string {
  const displayName = name ? name.split(" ")[0] : "Staff Member";
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Redpoint Training Password</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #09090b;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #e4e4e7;
    }
    .wrapper {
      width: 100%;
      background-color: #09090b;
      padding: 40px 16px;
    }
    .container {
      max-width: 520px;
      margin: 0 auto;
      background-color: #121215;
      border: 1px solid #27272a;
      border-radius: 20px;
      overflow: hidden;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.6);
    }
    .header {
      padding: 32px 32px 24px;
      text-align: center;
      border-bottom: 1px solid #1f1f23;
      background: linear-gradient(180deg, #18181b 0%, #121215 100%);
    }
    .badge {
      display: inline-block;
      width: 48px;
      height: 48px;
      line-height: 48px;
      border-radius: 14px;
      background: linear-gradient(135deg, #dc2626 0%, #d97706 100%);
      color: #ffffff;
      font-weight: 800;
      font-size: 20px;
      text-align: center;
      margin-bottom: 12px;
      box-shadow: 0 8px 16px rgba(220, 38, 38, 0.35);
    }
    .title {
      margin: 0;
      font-size: 22px;
      font-weight: 700;
      color: #f4f4f5;
      letter-spacing: -0.02em;
    }
    .subtitle {
      margin: 6px 0 0;
      font-size: 13px;
      color: #a1a1aa;
    }
    .content {
      padding: 32px;
    }
    .greeting {
      font-size: 15px;
      line-height: 24px;
      color: #d4d4d8;
      margin-top: 0;
      margin-bottom: 16px;
    }
    .text {
      font-size: 14px;
      line-height: 22px;
      color: #a1a1aa;
      margin-bottom: 24px;
    }
    .btn-wrap {
      text-align: center;
      margin: 28px 0;
    }
    .btn {
      display: inline-block;
      background: linear-gradient(135deg, #dc2626 0%, #ea580c 100%);
      color: #ffffff !important;
      text-decoration: none;
      font-weight: 700;
      font-size: 14px;
      padding: 14px 32px;
      border-radius: 12px;
      box-shadow: 0 6px 20px rgba(220, 38, 38, 0.4);
    }
    .callout {
      background-color: #1c1917;
      border-left: 3px solid #f59e0b;
      padding: 12px 16px;
      border-radius: 8px;
      margin-bottom: 24px;
    }
    .callout-text {
      font-size: 12px;
      line-height: 18px;
      color: #d6d3d1;
      margin: 0;
    }
    .alt-link-wrap {
      padding-top: 16px;
      border-top: 1px solid #27272a;
    }
    .alt-link-label {
      font-size: 11px;
      color: #71717a;
      margin-bottom: 6px;
    }
    .alt-link {
      font-size: 11px;
      color: #f87171;
      word-break: break-all;
      text-decoration: none;
    }
    .footer {
      padding: 20px 32px;
      background-color: #0c0c0e;
      border-top: 1px solid #1f1f23;
      text-align: center;
      font-size: 11px;
      color: #71717a;
      line-height: 16px;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <div class="badge">RP</div>
        <h1 class="title">Staff Password Reset</h1>
        <p class="subtitle">Redpoint Climbing Gym Training Portal</p>
      </div>
      <div class="content">
        <p class="greeting">Hello ${displayName},</p>
        <p class="text">
          A password reset was requested for your Redpoint staff account. Click the button below to choose a new password.
        </p>
        <div class="btn-wrap">
          <a href="${resetUrl}" class="btn" target="_blank" rel="noopener noreferrer">Reset My Password</a>
        </div>
        <div class="callout">
          <p class="callout-text">
            <strong>Security Notice:</strong> This one-time reset link is active for <strong>1 hour</strong>. If you did not request this change, you can safely ignore this email — your existing password will remain active.
          </p>
        </div>
        <div class="alt-link-wrap">
          <div class="alt-link-label">Button not working? Copy and paste this URL into your browser:</div>
          <a href="${resetUrl}" class="alt-link">${resetUrl}</a>
        </div>
      </div>
      <div class="footer">
        Redpoint Training Portal &bull; Internal Climbing Gym Operations<br>
        This is an automated system notification.
      </div>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Sends a password reset email using Resend REST API, or falls back to system logging if unconfigured.
 */
export async function sendPasswordResetEmail({
  to,
  name,
  resetUrl,
}: SendPasswordResetParams): Promise<EmailSendResult> {
  const cleanEmail = to.trim().toLowerCase();
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!apiKey) {
    console.warn(
      `[Email Dispatch] RESEND_API_KEY is not set. Reset link for ${cleanEmail}: ${resetUrl}`
    );
    try {
      logAdminAction({
        actorId: "system",
        actorName: "System Auth",
        actorEmail: "system@redpointclimbing.com",
        actorRole: "system",
        action: "password_reset_link_generated",
        targetEmail: cleanEmail,
        details: `Reset link generated without email transport (RESEND_API_KEY unset). Link: ${resetUrl}`,
      });
    } catch {}

    return {
      success: true,
      method: "logged",
    };
  }

  try {
    const fromAddress = getFromAddress();
    const html = buildPasswordResetHtml({ name, resetUrl });

    let res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: cleanEmail,
        subject: "Reset your Redpoint Training password",
        html,
      }),
    });

    let data = await res.json().catch(() => ({}));

    // If custom domain is not verified (HTTP 403 or 422), fallback to onboarding@resend.dev
    if (!res.ok && (res.status === 403 || res.status === 422) && !fromAddress.includes("onboarding@resend.dev")) {
      console.warn(
        `[Resend Notice] Custom domain in '${fromAddress}' was rejected (${data.message || ""}). Retrying with fallback 'Redpoint Training <onboarding@resend.dev>'...`
      );
      res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Redpoint Training <onboarding@resend.dev>",
          to: cleanEmail,
          subject: "Reset your Redpoint Training password",
          html,
        }),
      });
      data = await res.json().catch(() => ({}));
    }

    if (!res.ok) {
      const errMsg = data.message || `Resend HTTP error ${res.status}`;
      console.error(`[Resend Error] Failed to send email to ${cleanEmail}:`, data);
      console.warn(`[Reset Link Fallback] Active reset link for ${cleanEmail}: ${resetUrl}`);

      try {
        logAdminAction({
          actorId: "system",
          actorName: "System Auth",
          actorEmail: "system@redpointclimbing.com",
          actorRole: "system",
          action: "password_reset_email_failed",
          targetEmail: cleanEmail,
          details: `Email dispatch failed (${errMsg}). Reset link: ${resetUrl}`,
        });
      } catch {}

      return {
        success: false,
        method: "failed",
        error: errMsg,
      };
    }

    return {
      success: true,
      messageId: data.id,
      method: "resend",
    };
  } catch (err: unknown) {
    console.error(`[Email Exception] Error delivering email to ${cleanEmail}:`, err);
    console.warn(`[Reset Link Fallback] Active reset link for ${cleanEmail}: ${resetUrl}`);
    return {
      success: false,
      method: "failed",
      error: (err as Error).message || "Unexpected error delivering reset email.",
    };
  }
}
