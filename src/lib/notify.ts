/**
 * Optional email notifications via Resend.
 * Cleanly no-ops when RESEND_API_KEY is not configured.
 */

export interface MatchNotificationInput {
  toEmail: string | null | undefined;
  subject: string;
  headline: string;
  body: string;
  dashboardUrl?: string;
}

export async function sendNotification(input: MatchNotificationInput): Promise<{ sent: boolean; skipped?: boolean }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!input.toEmail || !apiKey) {
    return { sent: false, skipped: true };
  }

  const from = process.env.RESEND_FROM || "Doppel <hello@doppel.fm>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.toEmail],
        subject: input.subject,
        html: `
          <div style="background:#0a0c09;color:#d8f68b;padding:32px;font-family:system-ui,sans-serif;border-radius:16px;max-width:520px;margin:0 auto;">
            <p style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;opacity:0.7;margin:0 0 12px;">DOPPEL · AUDIO TWIN RADAR</p>
            <h1 style="font-size:28px;margin:0 0 14px;color:#d8f68b;">${escapeHtml(input.headline)}</h1>
            <p style="font-size:15px;line-height:1.6;color:#e7f3c8;margin:0 0 24px;">${escapeHtml(input.body)}</p>
            ${
              input.dashboardUrl
                ? `<a href="${escapeHtml(input.dashboardUrl)}" style="display:inline-block;background:#d8f68b;color:#0a0c09;font-weight:700;padding:12px 22px;border-radius:999px;text-decoration:none;">Open your radar</a>`
                : ""
            }
            <p style="font-size:11px;opacity:0.5;margin-top:28px;">Fan-made. Not affiliated with Spotify.</p>
          </div>
        `,
      }),
    });

    return { sent: res.ok };
  } catch {
    return { sent: false };
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
