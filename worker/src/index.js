// Jorvik Watt enquiry form Worker.
// Receives the enquiry form POST and emails it directly to our verified inbox via the
// send_email binding. Nothing is stored: no database, no KV, no logs of form content.
import { EmailMessage } from "cloudflare:email";

const FROM_ADDRESS = "enquiries@jorvikwatt.co.uk";
const FROM = "Jorvik Watt website <" + FROM_ADDRESS + ">";
const MIN_FILL_MS = 3000;          // reject forms submitted faster than 3 seconds
const MAX_FORM_AGE_MS = 24 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 20000;

const LIMITS = { name: 100, email: 200, phone: 40, type: 60, setup: 80, message: 4000 };

function allowedOrigins(env) {
  const raw = env.ALLOWED_ORIGINS || "https://jorvikwatt.co.uk,https://www.jorvikwatt.co.uk,https://subhashsharma-glitch.github.io";
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

function corsHeaders(origin, env) {
  const h = { "Vary": "Origin" };
  if (origin && allowedOrigins(env).includes(origin)) {
    h["Access-Control-Allow-Origin"] = origin;
    h["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    h["Access-Control-Allow-Headers"] = "Content-Type, Accept";
    h["Access-Control-Max-Age"] = "86400";
  }
  return h;
}

function json(body, status, origin, env) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...corsHeaders(origin, env) },
  });
}

const clean = (v, max) => String(v ?? "").replace(/\r/g, "").trim().slice(0, max);
const headerSafe = (v) => String(v ?? "").replace(/[\r\n]+/g, " ").trim();
const validEmail = (e) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(e) && e.length <= 200;

function b64utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/(.{76})/g, "$1\r\n");
}
function encodeHeader(str) {
  // RFC 2047 encoded-word for non-ASCII header text
  return /^[\x20-\x7e]*$/.test(str) ? str : "=?UTF-8?B?" + b64utf8(str).replace(/\r\n/g, "") + "?=";
}

export function buildMime({ from, to, replyTo, subject, text }) {
  const id = crypto.randomUUID();
  const domain = "jorvikwatt.co.uk";
  return [
    "From: " + from,
    "To: " + to,
    "Reply-To: " + replyTo,
    "Subject: " + encodeHeader(subject),
    "Message-ID: <" + id + "@" + domain + ">",
    "Date: " + new Date().toUTCString(),
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64utf8(text),
    "",
  ].join("\r\n");
}

async function readBody(request) {
  const type = (request.headers.get("Content-Type") || "").toLowerCase();
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return null;
  if (type.includes("application/json")) {
    try { const o = JSON.parse(raw); return o && typeof o === "object" ? o : {}; } catch { return {}; }
  }
  if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
    const fd = type.includes("multipart")
      ? await new Response(raw, { headers: { "Content-Type": request.headers.get("Content-Type") } }).formData()
      : new URLSearchParams(raw);
    const o = {};
    for (const [k, v] of fd.entries()) o[k] = typeof v === "string" ? v : "";
    if ("consent" in o) o.consent = true;
    return o;
  }
  return {};
}

async function verifyTurnstile(secret, token, ip) {
  if (!token) return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    const d = await r.json();
    return d && d.success === true;
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      if (!allowedOrigins(env).includes(origin)) return new Response(null, { status: 403, headers: { "Vary": "Origin" } });
      return new Response(null, { status: 204, headers: corsHeaders(origin, env) });
    }
    if (request.method === "GET" && url.pathname.endsWith("/health")) {
      return json({ ok: true }, 200, origin, env);
    }
    if (request.method !== "POST") {
      return json({ ok: false, error: "Method not allowed." }, 405, origin, env);
    }
    // Browser requests must come from an allowed site.
    if (origin && !allowedOrigins(env).includes(origin)) {
      return json({ ok: false, error: "Origin not allowed." }, 403, origin, env);
    }

    const ip = request.headers.get("CF-Connecting-IP") || "unknown";

    // Rate limit per IP (Cloudflare Rate Limiting binding, no storage of our own).
    if (env.ENQUIRY_LIMIT) {
      try {
        const { success } = await env.ENQUIRY_LIMIT.limit({ key: ip });
        if (!success) return json({ ok: false, error: "Too many enquiries. Please wait a minute and try again." }, 429, origin, env);
      } catch { /* if the limiter fails, continue with the other checks */ }
    }

    const data = await readBody(request);
    if (data === null) return json({ ok: false, error: "Your message is too long." }, 413, origin, env);

    // Honeypot: bots fill the hidden "website" field. Pretend success, send nothing.
    if (clean(data.website, 200)) return json({ ok: true }, 200, origin, env);

    // Minimum fill-time check.
    const started = Number(data.form_started);
    const elapsed = Date.now() - started;
    if (!started || !isFinite(started) || elapsed < MIN_FILL_MS || elapsed > MAX_FORM_AGE_MS) {
      return json({ ok: false, error: "Please check the form and try again." }, 400, origin, env);
    }

    const f = {
      name: clean(data.name, LIMITS.name),
      email: clean(data.email, LIMITS.email),
      phone: clean(data.phone, LIMITS.phone),
      type: clean(data.type, LIMITS.type),
      setup: clean(data.setup, LIMITS.setup),
      message: clean(data.message, LIMITS.message),
    };
    const consent = data.consent === true || data.consent === "true" || data.consent === "on" || data.consent === "yes";
    if (!f.name || !validEmail(f.email) || !f.message || !consent) {
      return json({ ok: false, error: "Please fill in your name, a valid email address and your message, and tick the privacy box." }, 400, origin, env);
    }

    // Optional Turnstile, only enforced when the secret is configured.
    if (env.TURNSTILE_SECRET) {
      const ok = await verifyTurnstile(env.TURNSTILE_SECRET, clean(data.turnstileToken, 3000), ip);
      if (!ok) return json({ ok: false, error: "The spam check didn't pass. Please try again." }, 400, origin, env);
    }

    const text = [
      "New enquiry from the Jorvik Watt website",
      "",
      "Name: " + f.name,
      "Email: " + f.email,
      "Phone: " + (f.phone || "not given"),
      "Enquiring about: " + (f.type || "not given"),
      "Solar and battery: " + (f.setup || "not given"),
      "Sent from: " + (origin || "unknown"),
      "",
      "Message:",
      f.message,
      "",
      "Reply to this email to answer " + f.name + ".",
    ].join("\n");

    // The recipient comes only from the ENQUIRY_TO Worker secret.
    const TO = String(env.ENQUIRY_TO || "").trim();
    if (!validEmail(TO)) {
      console.error(JSON.stringify({ event: "enquiry_email_failed", code: "ENQUIRY_TO_MISSING_OR_INVALID" }));
      return json({ ok: false, error: "Sorry, your enquiry couldn't be sent. Please email hello@jorvikwatt.co.uk." }, 502, origin, env);
    }

    const raw = buildMime({
      from: FROM,
      to: TO,
      replyTo: headerSafe(f.email),
      subject: "Jorvik Watt enquiry from " + headerSafe(f.name),
      text,
    });

    try {
      await env.EMAIL.send(new EmailMessage(FROM_ADDRESS, TO, raw));
    } catch (e) {
      // Log the error only, with email addresses and any form content removed.
      let detail = String((e && e.message) || "");
      for (const value of [...Object.values(f), TO].filter(Boolean).sort((a, b) => b.length - a.length)) {
        detail = detail.split(value).join("[redacted]");
      }
      detail = detail.replace(/[^\s<>"'(),;:]+@[^\s<>"'(),;:]+/g, "[email]").replace(/[\r\n]+/g, " ").slice(0, 500);
      console.error(JSON.stringify({
        event: "enquiry_email_failed",
        name: String((e && e.name) || "Error"),
        code: String((e && e.code) || "unknown"),
        detail,
      }));
      return json({ ok: false, error: "Sorry, your enquiry couldn't be sent. Please email hello@jorvikwatt.co.uk." }, 502, origin, env);
    }
    return json({ ok: true }, 200, origin, env);
  },
};
