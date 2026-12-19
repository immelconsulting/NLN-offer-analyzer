import crypto from "node:crypto";
import { safeEqual, parseCookies } from "./auth.js";
import { CONTACT_EMAIL } from "../../src/lib/config.js";
import { getPartner } from "../../src/lib/partners.js";

// Accounts for partner clients (JobJenny's Negotiation Toolkit) and partner
// admins. No passwords: someone types their email, gets a one-time link, and
// the link is swapped for a signed cookie. Everything here is plain logic over
// Redis so it can be tested without a server.
//
//   nln:signin:<sha256 of token>      one-time sign-in link, 15 minutes
//   nln:ent:<email>                   a client's access (entitlement)
//   nln:partner:<slug>:clients        set of client emails per partner
//   nln:acct:scripts:<email>          analysis ids with a Toolkit script, newest first
//   nln:acct:cap:<email>:<day>        Toolkit scripts started today
//
// Emails are always trimmed and lowercased before they touch a key.

export const ACCOUNT_COOKIE = "nln_account";
export const ACCOUNT_SESSION_DAYS = 30;
export const ACCOUNT_SESSION_MAX_AGE = ACCOUNT_SESSION_DAYS * 24 * 60 * 60;
export const SIGN_IN_TTL_SECONDS = 15 * 60;
export const DAY_MS = 24 * 60 * 60 * 1000;

export function normalizeEmail(email) {
  const clean = String(email ?? "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) && clean.length <= 254 ? clean : "";
}

// ---------- The session cookie ----------

export const sessionSecret = () => process.env.SESSION_SECRET || "";

const sign = (payload, secret) => crypto.createHmac("sha256", secret).update(payload).digest("base64url");

export function createAccountSession(email, secret, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ e: email, exp: now + ACCOUNT_SESSION_MAX_AGE * 1000 })).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

// The signed-in email, or null.
export function readAccountSession(value, secret, now = Date.now()) {
  if (!value || !secret) return null;
  const [payload, signature] = String(value).split(".");
  if (!payload || !signature || !safeEqual(signature, sign(payload, secret))) return null;
  try {
    const { e, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    return typeof exp === "number" && exp > now ? normalizeEmail(e) || null : null;
  } catch {
    return null;
  }
}

export function accountCookie(value, maxAge) {
  const parts = [`${ACCOUNT_COOKIE}=${value}`, "Path=/", "HttpOnly", "SameSite=Lax", `Max-Age=${maxAge}`];
  if (process.env.VERCEL) parts.push("Secure");
  return parts.join("; ");
}

export const clearAccountCookie = () => accountCookie("", 0);

// Who this request is signed in as, from the cookie alone. Never from the body.
export function signedInEmail(req) {
  return readAccountSession(parseCookies(req?.headers?.cookie)[ACCOUNT_COOKIE], sessionSecret());
}

// ---------- One-time sign-in links ----------

const hashToken = (token) => crypto.createHash("sha256").update(String(token)).digest("hex");
const signInKey = (token) => `nln:signin:${hashToken(token)}`;

// Only the hash is stored, so a copy of the database can't be used to sign in.
export async function createSignInToken(redis, email, { next = "/account" } = {}) {
  const token = crypto.randomBytes(32).toString("base64url");
  await redis.set(signInKey(token), { email, next }, { ex: SIGN_IN_TTL_SECONDS });
  return token;
}

// Single use: the read deletes it. Null once used or expired.
export async function consumeSignInToken(redis, token) {
  if (typeof token !== "string" || token.length < 20 || token.length > 100) return null;
  const record = await redis.getdel(signInKey(token));
  if (!record) return null;
  return typeof record === "string" ? JSON.parse(record) : record;
}

// ---------- Entitlements ----------

const entKey = (email) => `nln:ent:${email}`;
const clientsKey = (slug) => `nln:partner:${slug}:clients`;

export async function getEntitlement(redis, email) {
  if (!email) return null;
  const raw = await redis.get(entKey(email));
  return raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : null;
}

export async function saveEntitlement(redis, ent) {
  await redis.set(entKey(ent.email), ent);
  await redis.sadd(clientsKey(ent.partner), ent.email);
  return ent;
}

export async function listPartnerClients(redis, slug) {
  const emails = (await redis.smembers(clientsKey(slug))) || [];
  if (!emails.length) return [];
  const raws = await redis.mget(...emails.map(entKey));
  return raws.filter(Boolean).map((r) => (typeof r === "string" ? JSON.parse(r) : r));
}

// "removed" (added by mistake) | "revoked" | "invited" (never signed in) |
// "expired" | "active" | "none"
export function accessStatus(ent, now = Date.now()) {
  if (!ent) return "none";
  if (ent.removedAt) return "removed";
  if (ent.revokedAt) return "revoked";
  if (!ent.activatedAt) return "invited";
  if (!ent.expiresAt || now >= Date.parse(ent.expiresAt)) return "expired";
  return "active";
}

export const canGetFreeScript = (ent, now = Date.now()) => accessStatus(ent, now) === "active";

// The 6 months start at the first successful sign-in, never at purchase.
export function activate(ent, now = Date.now()) {
  if (!ent || ent.activatedAt || ent.revokedAt || ent.removedAt) return ent;
  const days = getPartner(ent.partner)?.accessDays || 183;
  return {
    ...ent,
    activatedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + days * DAY_MS).toISOString(),
  };
}

// For someone already signed in when they were added as a client (an admin
// adding themselves, say): being signed in is proof enough, so their access
// starts the first time they use the site, without a second sign-in.
export async function activateSignedIn(redis, ent, now = Date.now()) {
  if (accessStatus(ent, now) !== "invited") return ent;
  return saveEntitlement(redis, activate(ent, now));
}

// ---------- Partner admins ----------

const emailList = (value) =>
  String(value || "")
    .split(/[,\s]+/)
    .map(normalizeEmail)
    .filter(Boolean);

// Alex sees every partner. PARTNER_SUPER_ADMINS overrides the default.
export const superAdmins = () => emailList(process.env.PARTNER_SUPER_ADMINS || CONTACT_EMAIL);

export function isPartnerAdmin(email, slug) {
  const partner = getPartner(slug);
  if (!email || !partner) return false;
  return superAdmins().includes(email) || emailList(process.env[partner.adminsEnv]).includes(email);
}

// ---------- Scripts on an account ----------

const scriptsKey = (email) => `nln:acct:scripts:${email}`;

export async function addAccountScript(redis, email, submissionId) {
  await redis.lrem(scriptsKey(email), 0, submissionId);
  await redis.lpush(scriptsKey(email), submissionId);
}

export const listAccountScriptIds = async (redis, email) => (await redis.lrange(scriptsKey(email), 0, 499)) || [];

// ---------- Daily cap (cost guardrail) ----------

export const dailyScriptCap = () => {
  const n = Number(process.env.ACCOUNT_DAILY_SCRIPT_CAP);
  return Number.isFinite(n) && n > 0 ? n : 10;
};

export async function takeDailyScript(redis, email, day) {
  const key = `nln:acct:cap:${email}:${day}`;
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, 60 * 60 * 48);
  return { allowed: count <= dailyScriptCap(), count };
}

// Once per account per day, so Alex isn't flooded.
export async function firstCapAlertToday(redis, email, day) {
  return Boolean(await redis.set(`nln:acct:cap-alerted:${email}:${day}`, 1, { nx: true, ex: 60 * 60 * 48 }));
}

// ---------- Sign-in rate limits ----------

export const SIGN_IN_LIMITS = { email: 5, ip: 20 }; // per hour

export async function underSignInLimit(redis, email, ip, now = Date.now()) {
  const hour = new Date(now).toISOString().slice(0, 13);
  for (const [kind, value] of [["email", email], ["ip", ip]]) {
    const key = `nln:rl:signin-${kind}:${hour}:${value}`;
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, 60 * 60 * 2);
    if (count > SIGN_IN_LIMITS[kind]) return false;
  }
  return true;
}

// ---------- Monthly split report ----------

// "YYYY-MM" for a moment, in the partner's time zone.
export function monthIn(iso, timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit" }).formatToParts(new Date(iso));
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get("year")}-${get("month")}`;
}

// Clients counted by the month they were added. Revoked clients still count
// (they were sold); clients removed as added-by-mistake don't. Newest month first.
export function monthlyReport(clients, partner) {
  const months = new Map();
  for (const c of clients) {
    if (c.removedAt || !c.addedAt) continue;
    const month = monthIn(c.addedAt, partner.reportTimeZone);
    if (!months.has(month)) {
      months.set(month, { month, byPackage: Object.fromEntries(Object.keys(partner.packages).map((k) => [k, 0])), clients: 0 });
    }
    const row = months.get(month);
    row.byPackage[c.package] = (row.byPackage[c.package] || 0) + 1;
    row.clients += 1;
  }
  return [...months.values()]
    .map((row) => ({ ...row, valueCents: row.clients * partner.valueCents, nlnShareCents: row.clients * partner.nlnShareCents }))
    .sort((a, b) => b.month.localeCompare(a.month));
}

const csvCell = (v) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// One summary row per month, then every counted client, so JobJenny can check
// the total name by name.
export function reportCsv(clients, partner) {
  const money = (c) => (c / 100).toFixed(2);
  const packageNames = Object.values(partner.packages);
  const lines = [["Month", ...packageNames, "Clients", "Total value", "Owed to NLN"]];
  for (const row of monthlyReport(clients, partner)) {
    lines.push([row.month, ...Object.keys(partner.packages).map((k) => row.byPackage[k]), row.clients, money(row.valueCents), money(row.nlnShareCents)]);
  }
  lines.push([]);
  lines.push(["Month", "Name", "Email", "Package", "Date added", "Status"]);
  const counted = clients
    .filter((c) => !c.removedAt && c.addedAt)
    .sort((a, b) => a.addedAt.localeCompare(b.addedAt));
  for (const c of counted) {
    lines.push([monthIn(c.addedAt, partner.reportTimeZone), c.name, c.email, partner.packages[c.package] || c.package, c.addedAt, accessStatus(c)]);
  }
  return lines.map((l) => l.map(csvCell).join(",")).join("\n") + "\n";
}
