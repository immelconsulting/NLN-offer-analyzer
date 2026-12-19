import { useState } from "react";
import { Link } from "react-router-dom";
import { postAccess } from "../lib/account.js";

// The email box that sends a one-time sign-in link. Shared by the partner
// landing page (clients) and the partner admin page (admin: true).
export default function EmailSignIn({ partner, admin = false, buttonLabel = "Email me a sign-in link" }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | sent | notAllowed
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    setState("sending");
    try {
      const result = await postAccess("request-link", { email, partner: partner.slug, admin });
      setState(result.ok ? "sent" : "notAllowed");
    } catch (err) {
      setError(err.message);
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="rounded-lg bg-navy-50 border border-navy-100 p-5 text-left" role="status">
        <p className="font-semibold text-navy-900">Check your email.</p>
        <p className="text-slate-700 mt-1">
          We sent a sign-in link to <strong>{email.trim()}</strong>. It works once and expires in 15 minutes. If you
          don’t see it, check your spam folder.
        </p>
        <button type="button" onClick={() => setState("idle")} className="mt-3 text-sm font-medium text-navy-600 underline">
          Use a different email
        </button>
      </div>
    );
  }

  if (state === "notAllowed") {
    return (
      <div className="rounded-lg bg-navy-50 border border-navy-100 p-5 text-left" role="status">
        {admin ? (
          <p className="text-slate-700">This page is only for the {partner.displayName} team.</p>
        ) : (
          <>
            <p className="font-semibold text-navy-900">This page is for {partner.displayName} clients.</p>
            <p className="text-slate-700 mt-1">
              We couldn’t find <strong>{email.trim()}</strong> on {partner.displayName}’s client list. If you’re a
              client, try the email address {partner.displayName} has for you, or ask them to add you.
            </p>
            <p className="text-slate-700 mt-3">
              Not a client? The <Link to="/" className="font-medium text-navy-600 underline">Job Offer Analyzer</Link> is
              free to use.
            </p>
          </>
        )}
        <button type="button" onClick={() => setState("idle")} className="mt-3 text-sm font-medium text-navy-600 underline">
          Try another email
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="text-left">
      <label htmlFor="signin-email" className="block text-sm font-medium text-navy-900">
        Your email
      </label>
      <div className="mt-2 flex flex-col sm:flex-row gap-3">
        <input
          id="signin-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1 rounded-md border border-slate-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-navy-600"
          placeholder="you@example.com"
        />
        <button
          type="submit"
          disabled={state === "sending"}
          className="bg-navy-900 hover:bg-navy-600 disabled:opacity-60 text-white font-semibold rounded-md px-6 py-3 transition"
        >
          {state === "sending" ? "Sending…" : buttonLabel}
        </button>
      </div>
      <p className="text-sm text-slate-500 mt-2">No password needed. We’ll email you a link that signs you in.</p>
      {error && <p className="text-sm text-rose-700 mt-2">{error}</p>}
    </form>
  );
}
