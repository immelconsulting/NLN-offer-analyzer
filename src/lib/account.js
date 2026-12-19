import { useEffect, useState } from "react";

// The browser side of partner accounts (JobJenny's Negotiation Toolkit). The
// sign-in cookie is HttpOnly, so the page can't read it; it asks the server.
// Only browsers that have signed in here before ask at all (a localStorage
// hint), so the public site makes no extra call for everyone else.

const HINT_KEY = "nln:hasAccount";
const SIGNED_OUT = { signedIn: false };

function hasHint() {
  try {
    return localStorage.getItem(HINT_KEY) === "1";
  } catch {
    return false;
  }
}

export function rememberSignedIn() {
  try {
    localStorage.setItem(HINT_KEY, "1");
  } catch {
    // Then results pages just won't know; the account page still works.
  }
  cached = null;
}

let cached = null;

export function fetchAccount({ force = false } = {}) {
  if (!cached || force) {
    cached = fetch("/api/access?action=me", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : SIGNED_OUT))
      .catch(() => SIGNED_OUT);
  }
  return cached;
}

// { loaded, account }. With always: true it asks even without the hint (the
// account and partner pages).
export function useAccount({ always = false } = {}) {
  const ask = always || hasHint();
  const [state, setState] = useState(() => (ask ? { loaded: false, account: SIGNED_OUT } : { loaded: true, account: SIGNED_OUT }));

  useEffect(() => {
    if (!ask) return undefined;
    let live = true;
    fetchAccount().then((account) => {
      if (live) setState({ loaded: true, account });
    });
    return () => {
      live = false;
    };
  }, [ask]);

  return state;
}

export async function signOut() {
  await fetch("/api/access?action=sign-out", { method: "POST" }).catch(() => {});
  try {
    localStorage.removeItem(HINT_KEY);
  } catch {
    // nothing to clear
  }
  cached = null;
}

export async function postAccess(action, body) {
  const res = await fetch(`/api/access?action=${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}

export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "";
