import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import SiteHeader from "./SiteHeader.jsx";
import EmailSignIn from "./EmailSignIn.jsx";
import { getPartner, dollars } from "../lib/partners.js";
import { useAccount, postAccess, signOut, formatDate } from "../lib/account.js";

// /partner/<slug>: the partner's team adds clients, manages access, and gets
// the monthly split report. Only emails on the partner's allowlist (a Vercel
// setting) get in; the server checks every request.

const STATUS_LABELS = { invited: "Invited", active: "Active", expired: "Expired", revoked: "Revoked" };
const STATUS_STYLES = {
  invited: "bg-amber-50 text-amber-800",
  active: "bg-emerald-50 text-emerald-800",
  expired: "bg-slate-100 text-slate-600",
  revoked: "bg-rose-50 text-rose-700",
};

function AddClient({ partner, onAdded }) {
  const [form, setForm] = useState({ name: "", email: "", package: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const result = await postAccess("partner-add", { partner: partner.slug, ...form });
      setMessage({
        ok: true,
        text: result.invited
          ? `Added ${form.name}. Their invite is on its way.`
          : `Added ${form.name}, but the invite email didn't send. Try Resend invite.`,
      });
      setForm({ name: "", email: "", package: "" });
      onAdded();
    } catch (err) {
      setMessage({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  }

  const field = "w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-navy-600";
  return (
    <form onSubmit={submit} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <h2 className="text-xl font-serif font-semibold text-navy-900">Add a client</h2>
      <div className="grid sm:grid-cols-3 gap-3 mt-4">
        <label className="text-sm font-medium text-navy-900">
          Name
          <input required className={`${field} mt-1`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label className="text-sm font-medium text-navy-900">
          Email
          <input required type="email" className={`${field} mt-1`} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label className="text-sm font-medium text-navy-900">
          Package
          <select required className={`${field} mt-1 bg-white`} value={form.package} onChange={(e) => setForm({ ...form, package: e.target.value })}>
            <option value="">Choose…</option>
            {Object.entries(partner.packages).map(([id, label]) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </select>
        </label>
      </div>
      <button
        type="submit"
        disabled={busy}
        className="mt-4 bg-navy-900 hover:bg-navy-600 disabled:opacity-60 text-white font-semibold rounded-md px-5 py-2.5 transition"
      >
        {busy ? "Adding…" : "Add client and send invite"}
      </button>
      {message && <p className={`text-sm mt-3 ${message.ok ? "text-emerald-700" : "text-rose-700"}`}>{message.text}</p>}
    </form>
  );
}

function ClientRow({ client, partner, onChanged, superAdmin }) {
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");

  async function act(action, confirmText) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(action);
    setNote("");
    try {
      await postAccess(action, { partner: partner.slug, email: client.email });
      setNote(action === "partner-resend" ? "Invite sent." : "");
      if (action !== "partner-resend") onChanged();
    } catch (err) {
      setNote(err.message);
    } finally {
      setBusy("");
    }
  }

  const canResend = client.status !== "revoked";
  const canRevoke = client.status !== "revoked";
  const canRemove = !client.activatedAt || superAdmin;
  return (
    <tr className="border-t border-slate-200 align-top">
      <td className="py-3 pr-3 font-medium text-navy-900">{client.name}</td>
      <td className="py-3 pr-3 text-slate-700 break-all">{client.email}</td>
      <td className="py-3 pr-3">{partner.packages[client.package] || client.package}</td>
      <td className="py-3 pr-3 whitespace-nowrap">{formatDate(client.addedAt)}</td>
      <td className="py-3 pr-3">
        <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${STATUS_STYLES[client.status] || ""}`}>
          {STATUS_LABELS[client.status] || client.status}
        </span>
      </td>
      <td className="py-3 pr-3 whitespace-nowrap">{formatDate(client.activatedAt) || "Not yet"}</td>
      <td className="py-3 pr-3 whitespace-nowrap">{formatDate(client.expiresAt) || ""}</td>
      <td className="py-3 pr-3 text-center">{client.scripts}</td>
      <td className="py-3 text-sm space-y-1">
        {canResend && (
          <button type="button" disabled={!!busy} onClick={() => act("partner-resend")} className="block text-navy-600 underline">
            Resend invite
          </button>
        )}
        {canRevoke && (
          <button
            type="button"
            disabled={!!busy}
            onClick={() =>
              act(
                "partner-revoke",
                `Revoke ${client.name}'s access? They keep the scripts they already made but can't make new free ones. They still count in the monthly report.`
              )
            }
            className="block text-rose-700 underline"
          >
            Revoke access
          </button>
        )}
        {canRemove && (
          <button
            type="button"
            disabled={!!busy}
            onClick={() =>
              act(
                "partner-remove",
                `Remove ${client.name} as added by mistake? They disappear from this list and from the monthly report. Use this only for a client who shouldn't have been added.`
              )
            }
            className="block text-slate-500 underline"
          >
            Remove, added by mistake
          </button>
        )}
        {note && <span className="block text-xs text-slate-600">{note}</span>}
      </td>
    </tr>
  );
}

function Report({ partner, report }) {
  const packageIds = Object.keys(partner.packages);
  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-serif font-semibold text-navy-900">Monthly report</h2>
        <a
          href={`/api/access?action=partner-report&partner=${partner.slug}&format=csv`}
          className="text-sm font-medium bg-navy-900 hover:bg-navy-600 text-white rounded-md px-4 py-2 transition"
        >
          Download CSV
        </a>
      </div>
      <p className="text-sm text-slate-600 mt-2">
        Clients counted by the month they were added (Pacific time). Each client is {dollars(partner.valueCents)},{" "}
        {dollars(partner.nlnShareCents)} of it to Next Level Negotiation. Revoked clients count; clients removed as added
        by mistake don’t.
      </p>
      {report.length === 0 ? (
        <p className="text-slate-500 mt-4">No clients yet.</p>
      ) : (
        <div className="overflow-x-auto mt-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="py-2 pr-3">Month</th>
                {packageIds.map((id) => (
                  <th key={id} className="py-2 pr-3">{partner.packages[id]}</th>
                ))}
                <th className="py-2 pr-3">Clients</th>
                <th className="py-2 pr-3">Total value</th>
                <th className="py-2">Owed to NLN</th>
              </tr>
            </thead>
            <tbody>
              {report.map((row) => (
                <tr key={row.month} className="border-t border-slate-200">
                  <td className="py-2 pr-3 font-medium">{row.month}</td>
                  {packageIds.map((id) => (
                    <td key={id} className="py-2 pr-3">{row.byPackage[id] || 0}</td>
                  ))}
                  <td className="py-2 pr-3">{row.clients}</td>
                  <td className="py-2 pr-3">{dollars(row.valueCents)}</td>
                  <td className="py-2 font-semibold">{dollars(row.nlnShareCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function PartnerAdminPage() {
  const { partnerSlug } = useParams();
  const partner = getPartner(partnerSlug);
  const { loaded, account } = useAccount({ always: true });
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const allowed = loaded && account.signedIn && account.adminOf?.includes(partnerSlug);

  const load = useCallback(() => {
    fetch(`/api/access?action=partner-clients&partner=${encodeURIComponent(partnerSlug)}`)
      .then((r) => r.json().then((b) => (r.ok ? b : Promise.reject(new Error(b.error)))))
      .then(setData)
      .catch((err) => setError(err.message || "Couldn't load clients."));
  }, [partnerSlug]);

  useEffect(() => {
    if (allowed) load();
  }, [allowed, load]);

  if (!partner) {
    return (
      <div className="min-h-screen bg-navy-50">
        <SiteHeader />
        <p className="text-center text-slate-600 py-16">Page not found. <Link to="/" className="underline">Home</Link></p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy-50">
      <SiteHeader />
      <main className="max-w-6xl mx-auto px-6 py-10 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-navy-950">
            {partner.displayName} · {partner.productName} clients
          </h1>
          {loaded && account.signedIn && (
            <button
              type="button"
              onClick={async () => {
                await signOut();
                window.location.reload();
              }}
              className="text-sm font-medium text-navy-600 underline"
            >
              Sign out ({account.email})
            </button>
          )}
        </div>

        {!loaded && <p className="text-slate-500" role="status">Loading…</p>}

        {loaded && !allowed && (
          <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 max-w-xl">
            {account.signedIn && <p className="text-rose-700 mb-4">This page is only for the {partner.displayName} team.</p>}
            <h2 className="text-xl font-serif font-semibold text-navy-900 mb-4">Team sign-in</h2>
            <EmailSignIn partner={partner} admin />
          </section>
        )}

        {allowed && (
          <>
            <AddClient partner={partner} onAdded={load} />
            {error && <p className="text-rose-700">{error}</p>}
            <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <h2 className="text-xl font-serif font-semibold text-navy-900">Clients</h2>
              {!data ? (
                <p className="text-slate-500 mt-3">Loading…</p>
              ) : data.clients.length === 0 ? (
                <p className="text-slate-500 mt-3">No clients yet.</p>
              ) : (
                <div className="overflow-x-auto mt-4">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-slate-500">
                        <th className="py-2 pr-3">Name</th>
                        <th className="py-2 pr-3">Email</th>
                        <th className="py-2 pr-3">Package</th>
                        <th className="py-2 pr-3">Added</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 pr-3">Activated</th>
                        <th className="py-2 pr-3">Expires</th>
                        <th className="py-2 pr-3">Scripts</th>
                        <th className="py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {data.clients.map((c) => (
                        <ClientRow key={c.email} client={c} partner={partner} onChanged={load} superAdmin={account.superAdmin} />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            {data && <Report partner={partner} report={data.report} />}
          </>
        )}
      </main>
    </div>
  );
}
