import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import SiteHeader from "./SiteHeader.jsx";
import { postAccess, rememberSignedIn } from "../lib/account.js";

// Where the emailed sign-in link lands. It signs in only when the button is
// pressed: work email systems often "open" links to scan them, and a link that
// signed in on its own would be used up before the person ever clicked it.
export default function SignInPage() {
  const [params] = useSearchParams();
  const { hash } = useLocation();
  // Links carry the token after "#"; older ones used "?token=".
  const token = new URLSearchParams(hash.replace(/^#/, "")).get("token") || params.get("token");
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signIn() {
    setBusy(true);
    setError("");
    try {
      const { next } = await postAccess("sign-in", { token });
      rememberSignedIn();
      navigate(next || "/account", { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-navy-50">
      <SiteHeader />
      <main className="max-w-md mx-auto px-6 py-16">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
          <h1 className="text-2xl font-serif font-semibold text-navy-900">Sign in</h1>
          {token ? (
            <>
              <p className="text-slate-700 mt-3">Press the button to finish signing in.</p>
              <button
                type="button"
                onClick={signIn}
                disabled={busy}
                className="mt-6 w-full bg-navy-900 hover:bg-navy-600 disabled:opacity-60 text-white font-semibold rounded-md px-6 py-3 transition"
              >
                {busy ? "Signing you in…" : "Sign me in"}
              </button>
            </>
          ) : (
            <p className="text-slate-700 mt-3">This sign-in link is incomplete. Please ask for a new one.</p>
          )}
          {error && (
            <div className="mt-6">
              <p className="rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-sm px-4 py-3">{error}</p>
              <Link to="/jobjenny" className="inline-block mt-4 text-sm font-medium text-navy-600 underline">
                Get a new sign-in link
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
