import { describe, it, expect, vi, beforeEach } from "vitest";

// Partner access: sign-in links, access status, the partner admin page and the
// monthly split report. Redis and Resend are faked.

const h = vi.hoisted(() => ({ db: new Map(), sets: new Map(), lists: new Map(), emails: [] }));

const fakeRedis = {
  get: async (k) => (h.db.has(k) ? JSON.parse(h.db.get(k)) : null),
  getdel: async (k) => {
    const v = h.db.has(k) ? JSON.parse(h.db.get(k)) : null;
    h.db.delete(k);
    return v;
  },
  set: async (k, v, o = {}) => {
    if (o.nx && h.db.has(k)) return null;
    h.db.set(k, JSON.stringify(v));
    return "OK";
  },
  mget: async (...ks) => ks.map((k) => (h.db.has(k) ? JSON.parse(h.db.get(k)) : null)),
  incr: async (k) => {
    const n = (h.db.has(k) ? JSON.parse(h.db.get(k)) : 0) + 1;
    h.db.set(k, JSON.stringify(n));
    return n;
  },
  expire: async () => {},
  sadd: async (k, v) => (h.sets.get(k) || h.sets.set(k, new Set()).get(k)).add(v),
  smembers: async (k) => [...(h.sets.get(k) || [])],
  lrange: async (k) => h.lists.get(k) || [],
  lrem: async () => {},
  lpush: async (k, v) => h.lists.set(k, [v, ...(h.lists.get(k) || [])]),
};

vi.mock("../api/_lib/store.js", () => ({
  getRedis: () => fakeRedis,
  getSubmission: async () => null,
  listSubmissionIdsByEmail: async () => [],
}));
vi.mock("../api/_lib/email.js", () => ({
  sendInviteEmail: async (a) => h.emails.push({ kind: "invite", ...a }),
  sendSignInEmail: async (a) => h.emails.push({ kind: "signin", ...a }),
  sendAccessEndingEmail: async (a) => h.emails.push({ kind: "ending", ...a }),
  sendAlexNote: async (a) => h.emails.push({ kind: "alex", ...a }),
}));

process.env.SESSION_SECRET = "test-secret-test-secret";
process.env.PARTNER_ADMINS_JOBJENNY = "alisa@jobjenny.com, Jenny@JobJenny.com";
process.env.PARTNER_SUPER_ADMINS = "alex@nextlevelnegotiation.com";

const account = await import("../api/_lib/account.js");
const { default: handler } = await import("../api/access.js");
const { PARTNERS } = await import("../src/lib/partners.js");

const cookieFor = (email) => `${account.ACCOUNT_COOKIE}=${account.createAccountSession(email, process.env.SESSION_SECRET)}`;

function call(action, { method = "POST", body, email, query = {}, headers = {} } = {}) {
  return new Promise((resolve) => {
    const res = {
      headers: {},
      setHeader(k, v) {
        this.headers[k] = v;
      },
      status(c) {
        this.c = c;
        return this;
      },
      json(b) {
        resolve({ status: this.c, body: b, headers: this.headers });
      },
      send(b) {
        resolve({ status: this.c, body: b, headers: this.headers });
      },
    };
    handler(
      {
        method,
        body,
        query: { action, ...query },
        headers: { host: "www.jobofferanalyzer.com", "x-real-ip": "1.2.3.4", ...(email ? { cookie: cookieFor(email) } : {}), ...headers },
      },
      res
    );
  });
}

const tokenFrom = (link) => new URLSearchParams(new URL(link).hash.slice(1)).get("token");

beforeEach(() => {
  h.db.clear();
  h.sets.clear();
  h.lists.clear();
  h.emails.length = 0;
});

describe("emails", () => {
  it("are trimmed and lowercased, and junk is rejected", () => {
    expect(account.normalizeEmail("  Pat@Example.COM ")).toBe("pat@example.com");
    expect(account.normalizeEmail("not an email")).toBe("");
  });
});

describe("access status", () => {
  const now = Date.parse("2027-01-10T00:00:00Z");
  it("covers every state", () => {
    expect(account.accessStatus(null)).toBe("none");
    expect(account.accessStatus({ addedAt: "x" })).toBe("invited");
    expect(account.accessStatus({ activatedAt: "2027-01-01", expiresAt: "2027-06-01T00:00:00Z" }, now)).toBe("active");
    expect(account.accessStatus({ activatedAt: "2026-01-01", expiresAt: "2026-07-01T00:00:00Z" }, now)).toBe("expired");
    expect(account.accessStatus({ activatedAt: "2027-01-01", expiresAt: "2027-06-01T00:00:00Z", revokedAt: "x" }, now)).toBe("revoked");
    expect(account.accessStatus({ removedAt: "x" }, now)).toBe("removed");
  });

  it("only active access gets free scripts", () => {
    expect(account.canGetFreeScript({ addedAt: "x" }, now)).toBe(false);
    expect(account.canGetFreeScript({ activatedAt: "2027-01-01", expiresAt: "2027-06-01T00:00:00Z" }, now)).toBe(true);
  });

  it("starts 183 days at first sign-in, once", () => {
    const ent = account.activate({ partner: "jobjenny", email: "a@b.co" }, now);
    expect(ent.activatedAt).toBe("2027-01-10T00:00:00.000Z");
    expect(Date.parse(ent.expiresAt) - now).toBe(183 * account.DAY_MS);
    expect(account.activate(ent, now + 1000)).toBe(ent);
  });
});

describe("session cookie", () => {
  it("round-trips and rejects tampering and expiry", () => {
    const v = account.createAccountSession("a@b.co", "s", 1000);
    expect(account.readAccountSession(v, "s", 2000)).toBe("a@b.co");
    expect(account.readAccountSession(v, "other", 2000)).toBe(null);
    expect(account.readAccountSession(v.replace(/.$/, "x"), "s", 2000)).toBe(null);
    expect(account.readAccountSession(v, "s", 1000 + account.ACCOUNT_SESSION_MAX_AGE * 1000 + 1)).toBe(null);
  });
  it("is HttpOnly, SameSite=Lax and lasts 30 days", () => {
    const c = account.accountCookie("v", account.ACCOUNT_SESSION_MAX_AGE);
    expect(c).toContain("HttpOnly");
    expect(c).toContain("SameSite=Lax");
    expect(c).toContain(`Max-Age=${30 * 24 * 3600}`);
  });
});

async function addClient(email = "client@example.com", pkg = "el_presidente") {
  return call("partner-add", { email: "alisa@jobjenny.com", body: { partner: "jobjenny", name: "Pat Client", email, package: pkg } });
}

describe("sign-in links", () => {
  it("only clients and admins get a link; everyone else gets the 'for JobJenny clients' answer", async () => {
    const stranger = await call("request-link", { body: { email: "who@example.com", partner: "jobjenny" } });
    expect(stranger.body).toEqual({ ok: false, notAllowed: true });
    expect(h.emails).toHaveLength(0);

    await addClient();
    h.emails.length = 0;
    const client = await call("request-link", { body: { email: " Client@Example.com ", partner: "jobjenny" } });
    expect(client.body.ok).toBe(true);
    expect(h.emails[0].to).toBe("client@example.com");
  });

  it("works once, activates access and sets the cookie", async () => {
    await addClient();
    await call("request-link", { body: { email: "client@example.com", partner: "jobjenny" } });
    const token = tokenFrom(h.emails.find((e) => e.kind === "signin").link);
    // Only a hash is stored.
    expect([...h.db.keys()].some((k) => k.includes(token))).toBe(false);

    const first = await call("sign-in", { body: { token } });
    expect(first.status).toBe(200);
    expect(first.body.next).toBe("/account");
    expect(first.headers["Set-Cookie"]).toContain("nln_account=");
    expect(account.accessStatus(await account.getEntitlement(fakeRedis, "client@example.com"))).toBe("active");

    const again = await call("sign-in", { body: { token } });
    expect(again.status).toBe(400);
  });

  it("expires after 15 minutes", async () => {
    expect(account.SIGN_IN_TTL_SECONDS).toBe(900);
    const sets = [];
    const spy = { ...fakeRedis, set: async (k, v, o) => sets.push(o) };
    await account.createSignInToken(spy, "a@b.co");
    expect(sets[0]).toEqual({ ex: 900 });
    // An expired key is simply gone, which reads as an unknown link.
    const r = await call("sign-in", { body: { token: "x".repeat(43) } });
    expect(r.status).toBe(400);
  });

  it("is rate limited per email", async () => {
    await addClient();
    for (let i = 0; i < account.SIGN_IN_LIMITS.email; i += 1) {
      await call("request-link", { body: { email: "client@example.com", partner: "jobjenny" } });
    }
    const over = await call("request-link", { body: { email: "client@example.com", partner: "jobjenny" } });
    expect(over.status).toBe(429);
  });

  it("previews send preview links", async () => {
    await addClient();
    await call("request-link", {
      body: { email: "client@example.com", partner: "jobjenny" },
      headers: { host: "nln-git-branch.vercel.app" },
    });
    expect(h.emails.find((e) => e.kind === "signin").link).toMatch(/^https:\/\/nln-git-branch\.vercel\.app\/signin#token=/);
  });
});

describe("added while already signed in", () => {
  it("starts their access on their next visit, without a new sign-in", async () => {
    await addClient("alisa@jobjenny.com");
    const before = await account.getEntitlement(fakeRedis, "alisa@jobjenny.com");
    expect(account.accessStatus(before)).toBe("invited");
    const r = await call("me", { method: "GET", email: "alisa@jobjenny.com" });
    expect(r.body.status).toBe("active");
    expect(r.body.expiresAt).toBeTruthy();
  });

  it("never restarts revoked access", async () => {
    await addClient();
    await call("partner-revoke", { email: "alisa@jobjenny.com", body: { partner: "jobjenny", email: "client@example.com" } });
    const r = await call("me", { method: "GET", email: "client@example.com" });
    expect(r.body.status).toBe("revoked");
  });
});

describe("partner admin", () => {
  it("is limited to the allowlist (and Alex)", async () => {
    expect((await call("partner-clients", { method: "GET", query: { partner: "jobjenny" } })).status).toBe(401);
    expect((await call("partner-clients", { method: "GET", email: "client@example.com", query: { partner: "jobjenny" } })).status).toBe(403);
    expect((await call("partner-clients", { method: "GET", email: "jenny@jobjenny.com", query: { partner: "jobjenny" } })).status).toBe(200);
    expect((await call("partner-clients", { method: "GET", email: "alex@nextlevelnegotiation.com", query: { partner: "jobjenny" } })).status).toBe(200);
    expect((await addClient()).status).toBe(200);
    const asClient = await call("partner-add", { email: "client@example.com", body: { partner: "jobjenny", name: "X", email: "y@z.co", package: "toolkit_addon" } });
    expect(asClient.status).toBe(403);
  });

  it("admins get an admin-only link from the team sign-in", async () => {
    const r = await call("request-link", { body: { email: "alisa@jobjenny.com", partner: "jobjenny", admin: true } });
    expect(r.body.ok).toBe(true);
    const signIn = await call("sign-in", { body: { token: tokenFrom(h.emails[0].link) } });
    expect(signIn.body.next).toBe("/partner/jobjenny");
    const notAdmin = await call("request-link", { body: { email: "client@example.com", partner: "jobjenny", admin: true } });
    expect(notAdmin.body.notAllowed).toBe(true);
  });

  it("adding sends the invite and alerts Alex; duplicates are refused", async () => {
    await addClient();
    expect(h.emails.map((e) => e.kind)).toEqual(["invite", "alex"]);
    expect(h.emails[0].landingUrl).toBe("https://www.jobofferanalyzer.com/jobjenny");
    expect((await addClient("CLIENT@example.com")).status).toBe(409);
  });

  it("revoke keeps the client counted; remove only works before first sign-in", async () => {
    await addClient("a@example.com");
    await addClient("b@example.com", "toolkit_addon");
    await call("partner-revoke", { email: "alisa@jobjenny.com", body: { partner: "jobjenny", email: "a@example.com" } });
    expect(account.accessStatus(await account.getEntitlement(fakeRedis, "a@example.com"))).toBe("revoked");

    const ent = await account.getEntitlement(fakeRedis, "b@example.com");
    await account.saveEntitlement(fakeRedis, account.activate(ent));
    const blocked = await call("partner-remove", { email: "alisa@jobjenny.com", body: { partner: "jobjenny", email: "b@example.com" } });
    expect(blocked.status).toBe(400);
    const removed = await call("partner-remove", { email: "alisa@jobjenny.com", body: { partner: "jobjenny", email: "a@example.com" } });
    expect(removed.status).toBe(200);

    const list = await call("partner-clients", { method: "GET", email: "alisa@jobjenny.com", query: { partner: "jobjenny" } });
    expect(list.body.clients.map((c) => c.email)).toEqual(["b@example.com"]);
    expect(list.body.report[0].clients).toBe(1);
  });

  it("Alex can remove a client who already signed in (e.g. his own test)", async () => {
    await addClient("t@example.com");
    const ent = await account.getEntitlement(fakeRedis, "t@example.com");
    await account.saveEntitlement(fakeRedis, account.activate(ent));
    const r = await call("partner-remove", { email: "alex@nextlevelnegotiation.com", body: { partner: "jobjenny", email: "t@example.com" } });
    expect(r.status).toBe(200);
    expect(account.accessStatus(await account.getEntitlement(fakeRedis, "t@example.com"))).toBe("removed");
  });
});

describe("monthly report", () => {
  const partner = PARTNERS.jobjenny;
  const c = (addedAt, pkg = "el_presidente", extra = {}) => ({ email: `${addedAt}${pkg}@x.co`, name: "N", addedAt, package: pkg, ...extra });

  it("counts by the month added, in Pacific time", () => {
    const report = account.monthlyReport(
      [
        c("2027-01-01T07:30:00Z"), // Dec 31, 11:30pm Pacific
        c("2027-01-01T08:30:00Z"), // Jan 1, 12:30am Pacific
        c("2027-01-15T12:00:00Z", "toolkit_addon"),
        c("2027-01-20T12:00:00Z", "toolkit_addon", { revokedAt: "2027-02-01" }),
        c("2027-01-21T12:00:00Z", "el_presidente", { removedAt: "2027-01-21" }),
      ],
      partner
    );
    expect(report).toEqual([
      { month: "2027-01", byPackage: { el_presidente: 1, toolkit_addon: 2 }, clients: 3, valueCents: 29700, nlnShareCents: 14850 },
      { month: "2026-12", byPackage: { el_presidente: 1, toolkit_addon: 0 }, clients: 1, valueCents: 9900, nlnShareCents: 4950 },
    ]);
  });

  it("exports a CSV with the totals and every counted client", () => {
    const csv = account.reportCsv([c("2027-02-03T18:00:00Z"), c("2027-02-04T18:00:00Z", "toolkit_addon", { removedAt: "x" })], partner);
    expect(csv).toContain("2027-02,1,0,1,99.00,49.50");
    expect(csv.split("\n").filter((l) => l.startsWith("2027-02,N,"))).toHaveLength(1);
  });

  it("CSV download needs an admin", async () => {
    expect((await call("partner-report", { method: "GET", query: { partner: "jobjenny", format: "csv" } })).status).toBe(401);
    const r = await call("partner-report", { method: "GET", email: "alisa@jobjenny.com", query: { partner: "jobjenny", format: "csv" } });
    expect(r.headers["Content-Type"]).toContain("text/csv");
  });
});

describe("14-day reminder", () => {
  it("needs the cron secret and sends once", async () => {
    process.env.CRON_SECRET = "cron";
    expect((await call("reminders", { method: "GET" })).status).toBe(401);
    const soon = new Date(Date.now() + 5 * account.DAY_MS).toISOString();
    await account.saveEntitlement(fakeRedis, { email: "s@x.co", partner: "jobjenny", addedAt: "2026-07-01", activatedAt: "2026-07-01", expiresAt: soon });
    const later = new Date(Date.now() + 60 * account.DAY_MS).toISOString();
    await account.saveEntitlement(fakeRedis, { email: "l@x.co", partner: "jobjenny", addedAt: "2026-07-01", activatedAt: "2026-07-01", expiresAt: later });
    const auth = { authorization: "Bearer cron" };
    expect((await call("reminders", { method: "GET", headers: auth })).body.sent).toBe(1);
    expect((await call("reminders", { method: "GET", headers: auth })).body.sent).toBe(0);
  });
});
