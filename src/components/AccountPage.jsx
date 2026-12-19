import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import SiteHeader from "./SiteHeader.jsx";
import { useAccount, signOut, formatDate } from "../lib/account.js";

// /account: a signed-in partner client's access and every script they have,
// including $47 scripts bought earlier with the same email.

function AccessStatus({ account }) {
  const product = account.partner?.productName || "Negotiation Toolkit";
  if (account.status === "active") {
    return (
      <p className="text-lg text-navy-900">
        <span className="font-semibold">Unlimited scripts until {formatDate(account.expiresAt)}</span>
        <span className="block text-sm text-slate-600 mt-1">Included in your {product}.</span>
      </p>
    );
  }
  if (account.status === "expired") {
    return (
      <p className="text-slate-700">
        Your {product} access to new scripts ended on {formatDate(account.expiresAt)}. Every script you made is below,
        and new scripts are $47 each.
      </p>
    );
  }
  if (account.status === "revoked") {
    return <p className="text-slate-700">Your {product} access to new scripts has ended. Your scripts are below.</p>;
  }
  return null;
}

export default function AccountPage() {
  const { loaded, account } = useAccount({ always: true });
  const navigate = useNavigate();
  const [scripts, setScripts] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!account.signedIn) return;
    fetch("/api/access?action=my-scripts")
      .then((r) => r.json().then((b) => (r.ok ? b : Promise.reject(new Error(b.error)))))
      .then((b) => setScripts(b.scripts || []))
      .catch(() => setError("We couldn't load your scripts. Please refresh the page."));
  }, [account.signedIn]);

  async function handleSignOut() {
    await signOut();
    navigate("/", { replace: true });
  }

  return (
    <div className="min-h-screen bg-navy-50">
      <SiteHeader />
      <main className="max-w-3xl mx-auto px-6 py-10 space-y-6">
        {!loaded && <p className="text-center text-slate-500" role="status">Loading your account…</p>}

        {loaded && !account.signedIn && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
            <h1 className="text-2xl font-serif font-semibold text-navy-900">Sign in to see your account</h1>
            <p className="text-slate-700 mt-3">Your scripts are saved here once you sign in.</p>
            <Link
              to="/jobjenny"
              className="inline-block mt-6 bg-navy-900 hover:bg-navy-600 text-white font-semibold rounded-md px-6 py-3 transition"
            >
              Sign in
            </Link>
          </div>
        )}

        {loaded && account.signedIn && (
          <>
            <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-navy-950">Your account</h1>
                <button type="button" onClick={handleSignOut} className="text-sm font-medium text-navy-600 underline">
                  Sign out
                </button>
              </div>
              <p className="text-sm text-slate-500 mt-1">{account.email}</p>
              <div className="mt-5">
                <AccessStatus account={account} />
              </div>
              <Link
                to="/"
                className="mt-6 block w-full text-center bg-navy-900 hover:bg-navy-600 text-white font-semibold rounded-md px-6 py-4 transition shadow-sm"
              >
                Analyze a new offer
              </Link>
              <p className="text-sm text-slate-500 mt-2 text-center">
                Pick your stage (applying, interviewing, expecting an offer, or offer in hand) and your script follows the
                analysis.
              </p>
              {account.adminOf?.length > 0 && (
                <p className="text-sm mt-4">
                  {account.adminOf.map((slug) => (
                    <Link key={slug} to={`/partner/${slug}`} className="font-medium text-navy-600 underline mr-4">
                      Partner admin: {slug}
                    </Link>
                  ))}
                </p>
              )}
            </section>

            <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
              <h2 className="text-xl font-serif font-semibold text-navy-900">Your scripts</h2>
              {error && <p className="text-rose-700 text-sm mt-3">{error}</p>}
              {!error && scripts === null && <p className="text-slate-500 text-sm mt-3">Loading…</p>}
              {scripts?.length === 0 && (
                <p className="text-slate-600 mt-3">No scripts yet. Analyze an offer or a recruiter call to make your first one.</p>
              )}
              {scripts?.length > 0 && (
                <ul className="mt-4 divide-y divide-slate-200">
                  {scripts.map((s) => (
                    <li key={s.id}>
                      <Link
                        to={`/script?analysis=${encodeURIComponent(s.id)}`}
                        className="flex flex-wrap items-center justify-between gap-2 py-4 hover:bg-navy-50 -mx-2 px-2 rounded"
                      >
                        <span>
                          <span className="block font-medium text-navy-900">
                            {s.role || "Untitled role"}
                            {s.company ? ` at ${s.company}` : ""}
                          </span>
                          <span className="block text-sm text-slate-500">
                            {s.type} script · {formatDate(s.date)}
                          </span>
                        </span>
                        <span className="text-sm font-medium text-navy-600">Open →</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
