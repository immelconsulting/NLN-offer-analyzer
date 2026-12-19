import { getRedis, getSubmission, listSubmissionIdsByEmail } from "./_lib/store.js";
import {
  normalizeEmail,
  signedInEmail,
  sessionSecret,
  createAccountSession,
  accountCookie,
  clearAccountCookie,
  ACCOUNT_SESSION_MAX_AGE,
  createSignInToken,
  consumeSignInToken,
  getEntitlement,
  saveEntitlement,
  listPartnerClients,
  accessStatus,
  activate,
  activateSignedIn,
  isPartnerAdmin,
  superAdmins,
  listAccountScriptIds,
  underSignInLimit,
  monthlyReport,
  reportCsv,
  DAY_MS,
} from "./_lib/account.js";
import { clientIp } from "./_lib/rateLimit.js";
import { sendInviteEmail, sendSignInEmail, sendAccessEndingEmail, sendAlexNote } from "./_lib/email.js";
import { PARTNERS, getPartner, dollars } from "../src/lib/partners.js";
import { STRATEGY_SESSION_URL } from "../src/lib/config.js";

// Everything about partner accounts, in one function because the Vercel Hobby
// plan caps the site at 12 functions and this is the twelfth. The job is
// picked by ?action=:
//
//   request-link   POST { email, partner, admin? }  emails a one-time sign-in link
//   sign-in        POST { token }                   swaps the link for the cookie
//   me             GET                              who's signed in, and their access
//   sign-out       POST
//   my-scripts     GET                              the signed-in person's scripts
//   partner-*      the partner admin page (allowlisted admins only)
//   reminders      GET, Vercel cron: "access ends in 14 days" emails
//
// Personal details never go to the logs: errors are logged without emails.

const PRODUCTION_ORIGIN = new URL(STRATEGY_SESSION_URL).origin;
const REMINDER_DAYS = 14;

// Links in emails point back at the site that sent them, so a Vercel preview
// sends preview links. Anything unexpected falls back to the live site.
function siteOrigin(req) {
  const host = String(req.headers?.host || "").toLowerCase();
  if (/^([a-z0-9-]+\.)*(jobofferanalyzer\.com|vercel\.app)$/.test(host)) return `https://${host}`;
  return PRODUCTION_ORIGIN;
}

const formatDate = (iso, timeZone = "America/Los_Angeles") =>
  new Date(iso).toLocaleDateString("en-US", { timeZone, month: "long", day: "numeric", year: "numeric" });

const SCRIPT_TYPES = {
  offer: "Counter-offer",
  apply: "Recruiter call",
  interview: "Recruiter call",
  offer_soon: "Offer call",
};

function publicClient(ent, scripts) {
  return {
    name: ent.name || "",
    email: ent.email,
    package: ent.package,
    addedAt: ent.addedAt,
    addedBy: ent.addedBy,
    activatedAt: ent.activatedAt || null,
    expiresAt: ent.expiresAt || null,
    revokedAt: ent.revokedAt || null,
    status: accessStatus(ent),
    scripts,
  };
}

// ---------- Sign-in ----------

async function requestLink(req, res, redis) {
  const { email: rawEmail, partner: slug, admin } = req.body || {};
  const email = normalizeEmail(rawEmail);
  const partner = getPartner(slug);
  if (!email) return res.status(400).json({ error: "Please enter a valid email address." });
  if (!partner) return res.status(400).json({ error: "Unknown page." });

  if (!(await underSignInLimit(redis, email, clientIp(req)))) {
    return res.status(429).json({ error: "Too many sign-in requests. Please wait an hour and try again." });
  }

  const isAdmin = isPartnerAdmin(email, partner.slug);
  let next = null;
  if (admin) {
    if (isAdmin) next = `/partner/${partner.slug}`;
  } else {
    const ent = await getEntitlement(redis, email);
    if (ent && ent.partner === partner.slug && accessStatus(ent) !== "removed") next = "/account";
    else if (isAdmin) next = `/partner/${partner.slug}`;
  }
  if (!next) return res.status(200).json({ ok: false, notAllowed: true });

  const token = await createSignInToken(redis, email, { next });
  // The token rides after "#", which browsers keep through redirects (the
  // Vercel login on previews was dropping "?token=") and never send to a server.
  await sendSignInEmail({ to: email, link: `${siteOrigin(req)}/signin#token=${encodeURIComponent(token)}` });
  return res.status(200).json({ ok: true });
}

async function signIn(req, res, redis) {
  if (!sessionSecret()) {
    console.error("SESSION_SECRET is not set; account sign-in is off.");
    return res.status(500).json({ error: "Sign-in isn't set up yet. Please email us." });
  }
  const record = await consumeSignInToken(redis, req.body?.token);
  if (!record?.email) {
    return res.status(400).json({ error: "This sign-in link has expired or was already used. Please ask for a new one." });
  }
  const email = normalizeEmail(record.email);
  const ent = await getEntitlement(redis, email);
  if (ent && accessStatus(ent) === "invited") await saveEntitlement(redis, activate(ent));
  res.setHeader("Set-Cookie", accountCookie(createAccountSession(email, sessionSecret()), ACCOUNT_SESSION_MAX_AGE));
  return res.status(200).json({ ok: true, next: record.next || "/account" });
}

async function me(req, res, redis) {
  const email = signedInEmail(req);
  if (!email) return res.status(200).json({ signedIn: false });
  const ent = await activateSignedIn(redis, await getEntitlement(redis, email));
  const status = accessStatus(ent);
  const partner = ent && status !== "removed" ? getPartner(ent.partner) : null;
  return res.status(200).json({
    signedIn: true,
    email,
    name: ent?.name || "",
    status,
    partner: partner ? { slug: partner.slug, displayName: partner.displayName, productName: partner.productName } : null,
    activatedAt: ent?.activatedAt || null,
    expiresAt: ent?.expiresAt || null,
    adminOf: Object.keys(PARTNERS).filter((slug) => isPartnerAdmin(email, slug)),
    superAdmin: superAdmins().includes(email),
  });
}

// Toolkit scripts plus any $47 scripts bought with the same email.
async function myScripts(req, res, redis) {
  const email = signedInEmail(req);
  if (!email) return res.status(401).json({ error: "Please sign in." });
  const ids = [...new Set([...(await listAccountScriptIds(redis, email)), ...(await listSubmissionIdsByEmail(redis, email, 500))])];
  const records = await Promise.all(ids.map((id) => getSubmission(redis, id).catch(() => null)));
  const scripts = records
    .filter((r) => r?.script)
    .map((r) => {
      const flow = r.flow || "offer";
      const f = r.form || {};
      return {
        id: r.id,
        date: r.scriptGeneratedAt || r.timestamp,
        role: f.role || f.targetRole || "",
        company: f.company || f.targetCompany || "",
        type: SCRIPT_TYPES[flow] || "Script",
      };
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return res.status(200).json({ scripts });
}

// ---------- Partner admin ----------

function requireAdmin(req, res, slug) {
  const email = signedInEmail(req);
  if (!email) {
    res.status(401).json({ error: "Please sign in." });
    return null;
  }
  if (!isPartnerAdmin(email, slug)) {
    res.status(403).json({ error: "This page is only for the partner's team." });
    return null;
  }
  return email;
}

async function partnerClients(req, res, redis, partner) {
  const clients = await listPartnerClients(redis, partner.slug);
  const rows = await Promise.all(
    clients
      .filter((c) => !c.removedAt)
      .map(async (c) => publicClient(c, (await listAccountScriptIds(redis, c.email)).length))
  );
  rows.sort((a, b) => String(b.addedAt).localeCompare(String(a.addedAt)));
  return res.status(200).json({ clients: rows, packages: partner.packages, report: monthlyReport(clients, partner) });
}

async function sendInvite(req, partner, ent) {
  await sendInviteEmail({
    to: ent.email,
    name: ent.name,
    partnerName: partner.displayName,
    productName: partner.productName,
    landingUrl: `${siteOrigin(req)}/${partner.slug}`,
  });
}

async function partnerAdd(req, res, redis, partner, adminEmail) {
  const { name, email: rawEmail, package: pkg } = req.body || {};
  const email = normalizeEmail(rawEmail);
  const cleanName = String(name || "").trim().slice(0, 120);
  if (!cleanName) return res.status(400).json({ error: "Please enter the client's name." });
  if (!email) return res.status(400).json({ error: "Please enter a valid email address." });
  if (!partner.packages[pkg]) return res.status(400).json({ error: "Please choose a package." });

  const existing = await getEntitlement(redis, email);
  if (existing && accessStatus(existing) !== "removed") {
    return res.status(409).json({ error: "That email is already a client. Use Resend invite instead." });
  }
  const ent = await saveEntitlement(redis, {
    email,
    name: cleanName,
    partner: partner.slug,
    package: pkg,
    addedBy: adminEmail,
    addedAt: new Date().toISOString(),
    status: "invited",
  });

  let invited = true;
  try {
    await sendInvite(req, partner, ent);
  } catch (err) {
    invited = false;
    console.error("Sending a partner invite failed:", err.message);
  }
  await sendAlexNote({
    subject: `${partner.displayName} added a client (${partner.packages[pkg]})`,
    text: [
      `${partner.displayName} added a ${partner.productName} client.`,
      "",
      `Name: ${cleanName}`,
      `Email: ${email}`,
      `Package: ${partner.packages[pkg]}`,
      `Added by: ${adminEmail}`,
      `Split: ${dollars(partner.valueCents)} value, ${dollars(partner.nlnShareCents)} to NLN`,
      invited ? "" : "\nThe invite email FAILED to send. They can still sign in at the partner page.",
    ].join("\n"),
  }).catch((err) => console.error("Client-added alert failed:", err.message));

  return res.status(200).json({ ok: true, invited, client: publicClient(ent, 0) });
}

async function findClient(res, redis, partner, rawEmail) {
  const ent = await getEntitlement(redis, normalizeEmail(rawEmail));
  if (!ent || ent.partner !== partner.slug || ent.removedAt) {
    res.status(404).json({ error: "Client not found." });
    return null;
  }
  return ent;
}

async function partnerResend(req, res, redis, partner) {
  const ent = await findClient(res, redis, partner, req.body?.email);
  if (!ent) return;
  if (ent.revokedAt) return res.status(400).json({ error: "This client's access was revoked." });
  await sendInvite(req, partner, ent);
  return res.status(200).json({ ok: true });
}

// Revoked clients keep counting in the report (they were sold), keep their
// existing scripts, and can't make new free ones.
async function partnerRevoke(req, res, redis, partner, adminEmail) {
  const ent = await findClient(res, redis, partner, req.body?.email);
  if (!ent) return;
  if (!ent.revokedAt) await saveEntitlement(redis, { ...ent, revokedAt: new Date().toISOString(), revokedBy: adminEmail });
  return res.status(200).json({ ok: true });
}

// For someone added by mistake. Partner admins can only do it before the
// client's first sign-in; Alex (a super-admin, the other side of the split)
// can do it any time, e.g. to clear his own test client. It takes them out of
// the monthly count. The record is kept, marked, as a log.
async function partnerRemove(req, res, redis, partner, adminEmail) {
  const ent = await findClient(res, redis, partner, req.body?.email);
  if (!ent) return;
  if (ent.activatedAt && !superAdmins().includes(adminEmail)) {
    return res.status(400).json({ error: "This client has already signed in, so they can be revoked but not removed." });
  }
  await saveEntitlement(redis, { ...ent, removedAt: new Date().toISOString(), removedBy: adminEmail });
  return res.status(200).json({ ok: true });
}

async function partnerReport(req, res, redis, partner) {
  const clients = await listPartnerClients(redis, partner.slug);
  if (req.query?.format === "csv") {
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${partner.slug}-monthly-report.csv"`);
    return res.status(200).send(reportCsv(clients, partner));
  }
  return res.status(200).json({ report: monthlyReport(clients, partner) });
}

// ---------- Daily cron ----------

async function reminders(req, res, redis) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers?.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: "Unauthorized" });
  const now = Date.now();
  let sent = 0;
  for (const partner of Object.values(PARTNERS)) {
    for (const ent of await listPartnerClients(redis, partner.slug)) {
      if (accessStatus(ent, now) !== "active" || ent.reminderSentAt) continue;
      if (Date.parse(ent.expiresAt) - now > REMINDER_DAYS * DAY_MS) continue;
      try {
        await sendAccessEndingEmail({
          to: ent.email,
          name: ent.name,
          productName: partner.productName,
          endDate: formatDate(ent.expiresAt, partner.reportTimeZone),
          accountUrl: `${PRODUCTION_ORIGIN}/account`,
        });
        await saveEntitlement(redis, { ...ent, reminderSentAt: new Date(now).toISOString() });
        sent += 1;
      } catch (err) {
        console.error("Access-ending reminder failed:", err.message);
      }
    }
  }
  return res.status(200).json({ ok: true, sent });
}

// ---------- Router ----------

const POST_ONLY = new Set([
  "request-link",
  "sign-in",
  "sign-out",
  "partner-add",
  "partner-resend",
  "partner-revoke",
  "partner-remove",
]);

export default async function handler(req, res) {
  const action = String(req.query?.action || "");
  if (POST_ONLY.has(action) && req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  res.setHeader("Cache-Control", "no-store");

  if (action === "sign-out") {
    res.setHeader("Set-Cookie", clearAccountCookie());
    return res.status(200).json({ ok: true });
  }

  const redis = getRedis();
  if (!redis) return res.status(503).json({ error: "Accounts are unavailable right now. Please try again shortly." });

  try {
    switch (action) {
      case "request-link":
        return await requestLink(req, res, redis);
      case "sign-in":
        return await signIn(req, res, redis);
      case "me":
        return await me(req, res, redis);
      case "my-scripts":
        return await myScripts(req, res, redis);
      case "reminders":
        return await reminders(req, res, redis);
    }

    if (action.startsWith("partner-")) {
      const slug = req.query?.partner || req.body?.partner;
      const partner = getPartner(slug);
      if (!partner) return res.status(404).json({ error: "Unknown partner." });
      const adminEmail = requireAdmin(req, res, partner.slug);
      if (!adminEmail) return;
      switch (action) {
        case "partner-clients":
          return await partnerClients(req, res, redis, partner);
        case "partner-add":
          return await partnerAdd(req, res, redis, partner, adminEmail);
        case "partner-resend":
          return await partnerResend(req, res, redis, partner);
        case "partner-revoke":
          return await partnerRevoke(req, res, redis, partner, adminEmail);
        case "partner-remove":
          return await partnerRemove(req, res, redis, partner, adminEmail);
        case "partner-report":
          return await partnerReport(req, res, redis, partner);
      }
    }
    return res.status(404).json({ error: "Unknown action." });
  } catch (err) {
    console.error(`Access action ${action} failed:`, err.message);
    return res.status(500).json({ error: "Something went wrong. Please try again." });
  }
}
