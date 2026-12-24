// Email delivery. Uses Resend when RESEND_API_KEY is set.
// When email is not configured, links are returned to the caller in development only.

export function appUrl(path = '') {
  const base = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '');
  return `${base}${path}`;
}

export function devLinksAllowed() {
  return process.env.NODE_ENV !== 'production'; // dev links are NEVER exposed in production
}

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

function wrap(title, body) {
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#F7FAF8;font-family:Arial,Helvetica,sans-serif;color:#EFF6F1">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #E5ECE7;border-radius:14px;padding:32px">
      <div style="font-size:13px;font-weight:700;letter-spacing:.14em;color:#075B39;text-transform:uppercase">FoodBridge</div>
      <h1 style="font-size:22px;margin:16px 0 12px;color:#EFF6F1">${title}</h1>
      <div style="font-size:15px;line-height:1.6;color:#66746C">${body}</div>
      <p style="margin-top:28px;font-size:12px;color:#66746C">Rescue Food. Reduce Waste. Feed Hope.</p>
    </div></body></html>`;
}

function button(url, label) {
  return `<p style="margin:24px 0"><a href="${url}" style="display:inline-block;background:#138A52;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600">${label}</a></p>
  <p style="font-size:13px;color:#66746C;word-break:break-all">Or open this link: ${url}</p>`;
}

export async function sendEmail({ to, subject, html, text }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email:not-configured] "${subject}" for ${to} was not sent (RESEND_API_KEY is missing).`);
    return { delivered: false, reason: 'not_configured' };
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'FoodBridge <onboarding@resend.dev>',
        to: [to],
        subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      console.error('[email] Resend error:', res.status, detail.slice(0, 300));
      return { delivered: false, reason: 'provider_error' };
    }
    return { delivered: true };
  } catch (error) {
    console.error('[email] Network error:', error.message);
    return { delivered: false, reason: 'network_error' };
  }
}

export function verificationEmail(name, url) {
  const html = wrap(
    `Verify your email, ${name}`,
    `<p>Thanks for joining FoodBridge. Confirm your email address so we can keep your account secure.</p>${button(url, 'Verify email')}
     <p>This link expires in 24 hours. If you did not create this account, ignore this email.</p>`
  );
  return { subject: 'Verify your FoodBridge email', html, text: `Verify your FoodBridge email: ${url}` };
}

export function resetEmail(name, url) {
  const html = wrap(
    `Reset your password, ${name}`,
    `<p>We received a request to reset your FoodBridge password.</p>${button(url, 'Choose a new password')}
     <p>This link expires in 30 minutes and can be used once. If you did not ask for this, ignore this email.</p>`
  );
  return { subject: 'Reset your FoodBridge password', html, text: `Reset your FoodBridge password: ${url}` };
}
