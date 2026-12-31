import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
register("./loader.mjs", import.meta.url);
const { default: worker, buildMime } = await import("../src/index.js");

const ORIGIN = "https://subhashsharma-glitch.github.io";
function mkEnv(over = {}) {
  const sent = [];
  return {
    sent,
    env: {
      EMAIL: { send: async (m) => { sent.push(m); return { messageId: "x" }; } },
      ENQUIRY_LIMIT: { limit: async () => ({ success: true }) },
      ENQUIRY_TO: "inbox@example.com",
      ALLOWED_ORIGINS: "https://jorvikwatt.co.uk,https://www.jorvikwatt.co.uk,https://subhashsharma-glitch.github.io",
      ...over,
    },
  };
}
const good = () => ({
  name: "Test Person", email: "person@example.com", phone: "", type: "A home",
  setup: "I already have solar and a battery", message: "Hello, I'd like a report.",
  consent: true, website: "", form_started: String(Date.now() - 10000),
});
function post(body, origin = ORIGIN, headers = {}) {
  return new Request("https://example.workers.dev/enquiry", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(origin ? { Origin: origin } : {}), "CF-Connecting-IP": "203.0.113.5", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

test("valid enquiry is emailed to the verified inbox", async () => {
  const { env, sent } = mkEnv();
  const r = await worker.fetch(post(good()), env);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true });
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), ORIGIN);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "inbox@example.com");
  assert.equal(sent[0].from, "enquiries@jorvikwatt.co.uk");
  assert.match(sent[0].raw, /From: Jorvik Watt website <enquiries@jorvikwatt.co.uk>\r\n/);
  assert.match(sent[0].raw, /To: inbox@example.com\r\n/);
  assert.match(sent[0].raw, /Message-ID: <[^>]+@jorvikwatt.co.uk>\r\n/);
  assert.match(sent[0].raw, /Date: .+\r\n/);
  const raw = sent[0].raw;
  assert.match(raw, /Reply-To: person@example.com/);
  const body = raw.split("\r\n\r\n")[1].replace(/\r\n/g, "");
  assert.match(Buffer.from(body, "base64").toString("utf8"), /Hello, I'd like a report/);
});

test("form-encoded body works", async () => {
  const { env, sent } = mkEnv();
  const p = new URLSearchParams({ ...good(), consent: "on" });
  const r = await worker.fetch(post(p.toString(), ORIGIN, { "Content-Type": "application/x-www-form-urlencoded" }), env);
  assert.equal(r.status, 200);
  assert.equal(sent.length, 1);
});

test("honeypot filled: pretend ok, send nothing", async () => {
  const { env, sent } = mkEnv();
  const r = await worker.fetch(post({ ...good(), website: "http://spam" }), env);
  assert.equal(r.status, 200);
  assert.equal(sent.length, 0);
});

test("too fast is rejected", async () => {
  const { env, sent } = mkEnv();
  const r = await worker.fetch(post({ ...good(), form_started: String(Date.now() - 500) }), env);
  assert.equal(r.status, 400);
  assert.equal(sent.length, 0);
});

test("missing consent or bad email rejected", async () => {
  const { env, sent } = mkEnv();
  assert.equal((await worker.fetch(post({ ...good(), consent: false }), env)).status, 400);
  assert.equal((await worker.fetch(post({ ...good(), email: "nope" }), env)).status, 400);
  assert.equal(sent.length, 0);
});

test("header injection in name is neutralised", async () => {
  const { env, sent } = mkEnv();
  await worker.fetch(post({ ...good(), name: "Bob\r\nBcc: x@example.com" }), env);
  assert.equal(sent.length, 1);
  assert.doesNotMatch(sent[0].raw.split("\r\n\r\n")[0], /\r\nBcc:/);
});

test("disallowed origin rejected, preflight ok for allowed", async () => {
  const { env, sent } = mkEnv();
  const r = await worker.fetch(post(good(), "https://evil.example"), env);
  assert.equal(r.status, 403);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), null);
  assert.equal(sent.length, 0);
  const p = await worker.fetch(new Request("https://example.workers.dev/enquiry", { method: "OPTIONS", headers: { Origin: "https://jorvikwatt.co.uk" } }), env);
  assert.equal(p.status, 204);
  assert.equal(p.headers.get("Access-Control-Allow-Origin"), "https://jorvikwatt.co.uk");
});

test("rate limit returns 429", async () => {
  const { env, sent } = mkEnv({ ENQUIRY_LIMIT: { limit: async () => ({ success: false }) } });
  const r = await worker.fetch(post(good()), env);
  assert.equal(r.status, 429);
  assert.equal(sent.length, 0);
});

test("Turnstile enforced only when secret set", async () => {
  const a = mkEnv();
  assert.equal((await a.worker ?? await worker.fetch(post(good()), a.env)).status, 200);
  const b = mkEnv({ TURNSTILE_SECRET: "test-secret" });
  const r = await worker.fetch(post(good()), b.env);
  assert.equal(r.status, 400);
  assert.equal(b.sent.length, 0);
});

test("send failure returns 502", async () => {
  const { env } = mkEnv({ EMAIL: { send: async () => { const e = new Error("x"); e.code = "E_RECIPIENT_NOT_ALLOWED"; throw e; } } });
  const r = await worker.fetch(post(good()), env);
  assert.equal(r.status, 502);
});

test("GET not allowed, health ok", async () => {
  const { env } = mkEnv();
  assert.equal((await worker.fetch(new Request("https://example.workers.dev/enquiry"), env)).status, 405);
  assert.equal((await worker.fetch(new Request("https://example.workers.dev/health"), env)).status, 200);
});

test("non-ascii subject encoded", () => {
  const m = buildMime({ from: "a", to: "hello@jorvikwatt.co.uk", replyTo: "b@example.com", subject: "Enquiry from Zoë", text: "héllo" });
  assert.match(m, /Subject: =\?UTF-8\?B\?/);
});

test("missing or invalid recipient secret sends nothing", async () => {
  for (const value of [undefined, "", "not an email", "a@example.com\r\nBcc: b@example.com"]) {
    const { env, sent } = mkEnv({ ENQUIRY_TO: value });
    const r = await worker.fetch(post({ ...good(), to: "other@example.com", ENQUIRY_TO: "other@example.com" }), env);
    assert.equal(r.status, 502);
    assert.equal(sent.length, 0);
  }
});
