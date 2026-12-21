import { WorkerMailer } from "worker-mailer";

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8" };
// No whitespace/control chars and no , ; : < > ( ) [ ] \ " so the address cannot add recipients or break headers.
const EMAIL_RE = /^[^\s\u0000-\u001f\u007f@.,;:<>()[\]\\"]+(\.[^\s\u0000-\u001f\u007f@.,;:<>()[\]\\"]+)*@[^\s\u0000-\u001f\u007f@.,;:<>()[\]\\"]+(\.[^\s\u0000-\u001f\u007f@.,;:<>()[\]\\"]+)+$/;
const LOCAL_HOSTS = ["localhost", "127.0.0.1"];
const TURNSTILE_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const SOURCE_NAME = "Notizblock";
const SOURCE_URL = "https://notizblock.wilhelm-global.com";
const MAX_BODY_BYTES = 20000;
const LIMITS = { prename: 100, name: 100, email: 320, message: 5000 };

const reply = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });

const fail = (error, status) => reply({ success: false, error }, status);

const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Strips control characters so a name can never break out of a mail header. */
const cleanName = (s) => s.replace(/[\u0000-\u001f\u007f<>"]/g, " ").replace(/\s+/g, " ").trim();

/**
 * Verifies the Turnstile token server-side and checks that it was issued for
 * this hostname. Fails closed when TURNSTILE_SECRET is missing; only local
 * `wrangler dev` (localhost) skips the check, matching the frontend.
 */
async function verifyTurnstile(token, ip, hostname, env) {
  if (LOCAL_HOSTS.includes(hostname)) return true;
  if (!env.TURNSTILE_SECRET) {
    console.error("TURNSTILE_SECRET not set: request rejected");
    return false;
  }
  if (!token) return false;
  const body = new FormData();
  body.append("secret", env.TURNSTILE_SECRET);
  body.append("response", token);
  if (ip) body.append("remoteip", ip);
  return requestTurnstileResult(body, hostname);
}

async function requestTurnstileResult(body, hostname) {
  try {
    const result = await (await fetch(TURNSTILE_URL, { method: "POST", body })).json();
    return result.success === true && result.hostname === hostname;
  } catch (err) {
    console.error("Turnstile verification failed:", err?.message);
    return false;
  }
}

const smtpConfig = (env) => ({
  host: env.SMTP_HOST,
  port: Number(env.SMTP_PORT),
  secure: env.SMTP_SECURE !== "false",
  credentials: { username: env.SMTP_USER, password: env.SMTP_PASS },
  authType: "plain",
});

/** Builds the mail to the owner; the visitor's address is only used as Reply-To. */
function ownerMail(env, fields) {
  const fullName = `${fields.prename} ${fields.name}`;
  const lines = [`Quelle: ${SOURCE_NAME} (${SOURCE_URL})`, `Name: ${fullName}`, `E-Mail: ${fields.email}`, "", "Nachricht:", fields.message];
  return {
    from: { name: `${SOURCE_NAME} Kontaktformular`, email: env.MAIL_FROM },
    to: env.MAIL_TO,
    reply: { name: fullName, email: fields.email },
    subject: `[${SOURCE_NAME}] Neue Kontaktanfrage von ${fullName}`,
    text: lines.join("\n"),
    html: ownerHtml(fullName, fields),
  };
}

function ownerHtml(fullName, fields) {
  return `<strong>Quelle:</strong> ${SOURCE_NAME} (<a href="${SOURCE_URL}">${SOURCE_URL}</a>)<br>
<strong>Name:</strong> ${escapeHtml(fullName)}<br>
<strong>E-Mail:</strong> ${escapeHtml(fields.email)}<br><br>
<strong>Nachricht:</strong><br>${escapeHtml(fields.message).replace(/\r?\n/g, "<br>")}`;
}

function readFields(data) {
  const text = (key) => String(data?.[key] ?? "");
  return {
    prename: cleanName(text("prename")),
    name: cleanName(text("name")),
    email: text("email").trim(),
    message: text("message").trim(),
  };
}

/** Required fields, length limits, email format and the accepted privacy notice. */
function isValid(fields, data) {
  const withinLimits = Object.keys(LIMITS).every((key) => fields[key].length <= LIMITS[key]);
  const filled = Boolean(fields.prename && fields.name && fields.message);
  return filled && withinLimits && EMAIL_RE.test(fields.email) && data?.datasecurity === true;
}

/** Humans never see the honeypot field; anything in it marks a bot. */
const isHoneypotFilled = (data) => String(data?.website ?? "").trim() !== "";

async function parseJson(request) {
  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_BODY_BYTES) return null;
  try {
    const data = await request.json();
    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
}

async function isRateLimited(env, ip) {
  if (!env.RATE_LIMITER) return false;
  const { success } = await env.RATE_LIMITER.limit({ key: ip || "unknown" });
  return !success;
}

async function deliver(env, fields) {
  try {
    await WorkerMailer.send(smtpConfig(env), ownerMail(env, fields));
    return reply({ success: true });
  } catch (err) {
    console.error("SMTP send failed:", err?.message);
    return fail("Mail delivery failed", 500);
  }
}

async function handleContact(request, env) {
  if (request.method !== "POST") return fail("Method not allowed", 405);
  const ip = request.headers.get("CF-Connecting-IP") ?? "";
  if (await isRateLimited(env, ip)) return fail("Too many requests", 429);
  const data = await parseJson(request);
  if (!data) return fail("Invalid JSON", 400);
  if (isHoneypotFilled(data)) return reply({ success: true });
  const fields = readFields(data);
  if (!isValid(fields, data)) return fail("Invalid input data", 400);
  const host = new URL(request.url).hostname;
  if (!(await verifyTurnstile(data["cf-turnstile-response"], ip, host, env))) return fail("Bot check failed", 403);
  return deliver(env, fields);
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/contact") return handleContact(request, env);
    return env.ASSETS.fetch(request);
  },
};
