import fs from 'node:fs/promises';
import path from 'node:path';
import nodemailer from 'nodemailer';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function loadStickerBuffer(num, origin) {
  const padded = String(num).padStart(2, '0');
  const filename = `sticker-${padded}.jpg`;

  // 1. Try local filesystem (works in local dev and when bundled in Vercel)
  const localPaths = [
    path.join(process.cwd(), 'public', 'stickers', filename),
    path.join(process.cwd(), 'dist', 'stickers', filename),
  ];
  for (const p of localPaths) {
    try {
      const buf = await fs.readFile(p);
      return { filename, buffer: buf, url: `${origin}/stickers/${filename}` };
    } catch {
      // Try next path
    }
  }

  // 2. Fallback: fetch from the deployed site origin
  if (origin) {
    const resp = await fetch(`${origin}/stickers/${filename}`);
    if (resp.ok) {
      const arr = await resp.arrayBuffer();
      return { filename, buffer: Buffer.from(arr), url: `${origin}/stickers/${filename}` };
    }
  }

  return null;
}

function buildHtmlEmail({ senderName, subject, message, stickers, useCid }) {
  const safeSender = escapeHtml(senderName || 'IT Team — Ceylon Petroleum Corporation');
  const safeSubject = escapeHtml(subject || 'Merry Christmas!');
  const safeMessage = escapeHtml(message || '').replace(/\n/g, '<br/>');

  const stickersHtml =
    stickers.length > 0
      ? `
      <div style="margin-top:24px;padding-top:20px;border-top:1px solid rgba(245,198,107,0.28);">
        <p style="margin:0 0 12px;font-size:13px;letter-spacing:0.06em;text-transform:uppercase;color:#f5c66b;font-weight:600;">
          Attached Team Stickers (${stickers.length})
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          ${stickers
            .map(
              (s) => `
            <div style="display:inline-block;margin:4px;padding:6px;background:#ffffff;border-radius:10px;box-shadow:0 4px 12px rgba(0,0,0,0.25);">
              <img src="${useCid ? `cid:${s.cid}` : s.url}" alt="${escapeHtml(s.filename)}" width="140" style="display:block;width:140px;height:140px;object-fit:cover;border-radius:6px;" />
            </div>`
            )
            .join('')}
        </div>
      </div>`
      : '';

  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#0b1326;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f8fafc;">
    <div style="max-width:600px;margin:0 auto;background:linear-gradient(160deg,#111d38 0%,#0f172a 100%);border:1px solid rgba(245,198,107,0.35);border-radius:16px;overflow:hidden;box-shadow:0 16px 40px rgba(0,0,0,0.45);">
      <div style="padding:26px 28px;background:linear-gradient(135deg,#991b1b 0%,#7f1d1d 60%,#14532d 100%);text-align:center;">
        <div style="font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#fde68a;font-weight:700;">
          Ceylon Petroleum Corporation &bull; IT Team
        </div>
        <h1 style="margin:8px 0 0;font-family:Georgia,serif;font-size:28px;color:#fffbeb;font-weight:700;">
          ${safeSubject}
        </h1>
      </div>
      <div style="padding:26px 28px;line-height:1.65;font-size:15px;color:#e2e8f0;">
        <p style="margin:0 0 14px;">${safeMessage}</p>
        ${stickersHtml}
        <p style="margin:24px 0 0;font-size:13px;color:#f5c66b;font-style:italic;">
          &mdash; Warmly, ${safeSender}
        </p>
      </div>
    </div>
  </body>
</html>`;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const rawTo = String(body.to || '').trim();
    const recipients = rawTo
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (recipients.length === 0 || !recipients.every((r) => EMAIL_RE.test(r))) {
      return res.status(400).json({ error: 'Please enter a valid receiver email address.' });
    }

    const senderName = String(body.senderName || 'IT Team — Ceylon Petroleum Corporation').slice(0, 120);
    const subject = String(body.subject || 'Merry Christmas from CPC IT Team!').slice(0, 180);
    const message = String(body.message || 'Wishing you a joyful Christmas and a wonderful New Year!').slice(0, 3000);

    const rawIds = Array.isArray(body.stickerIds) ? body.stickerIds : [];
    const validIds = Array.from(
      new Set(
        rawIds
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= 26)
      )
    ).slice(0, 12);

    const proto = req.headers['x-forwarded-proto'] || 'https';
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'cpc-christmas-web.vercel.app';
    const origin = `${proto}://${host}`;

    const loaded = [];
    for (const id of validIds) {
      const item = await loadStickerBuffer(id, origin);
      if (item) {
        loaded.push({
          ...item,
          id,
          cid: `cpc-sticker-${String(id).padStart(2, '0')}@cpc.local`,
        });
      }
    }

    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const resendKey = process.env.RESEND_API_KEY;

    // 1. Prefer SMTP (e.g. Gmail App Password) when configured — sends to ANY recipient without a custom domain
    if (smtpUser && smtpPass) {
      const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
      const smtpPort = Number(process.env.SMTP_PORT || 465);
      const secure = smtpPort === 465;

      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure,
        auth: { user: smtpUser, pass: smtpPass },
      });

      const html = buildHtmlEmail({ senderName, subject, message, stickers: loaded, useCid: true });

      const info = await transporter.sendMail({
        from: `"${senderName.replace(/"/g, '')}" <${smtpUser}>`,
        to: recipients.join(', '),
        subject,
        text: `${message}\n\n— Warmly, ${senderName}`,
        html,
        attachments: loaded.map((s) => ({
          filename: s.filename,
          content: s.buffer,
          cid: s.cid,
          contentDisposition: 'attachment',
        })),
      });

      return res.status(200).json({
        ok: true,
        provider: 'smtp',
        id: info.messageId,
        attachedCount: loaded.length,
      });
    }

    // 2. Fallback to Resend API (requires a verified domain in Resend to send to other recipients)
    if (resendKey) {
      const fromAddress = process.env.EMAIL_FROM || 'CPC Christmas Office <onboarding@resend.dev>';
      const html = buildHtmlEmail({ senderName, subject, message, stickers: loaded, useCid: false });

      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: recipients,
          subject,
          html,
          attachments: loaded.map((s) => ({
            filename: s.filename,
            content: s.buffer.toString('base64'),
          })),
        }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        return res.status(resp.status).json({
          error: data.message || data.error || 'Failed to send email via Resend.',
        });
      }

      return res.status(200).json({
        ok: true,
        provider: 'resend',
        id: data.id,
        attachedCount: loaded.length,
      });
    }

    return res.status(503).json({
      needsConfig: true,
      error:
        'Email server is not configured yet. Add SMTP_USER & SMTP_PASS (Gmail App Password) or RESEND_API_KEY in Vercel Environment Variables.',
    });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Unexpected error while sending email.',
    });
  }
}
