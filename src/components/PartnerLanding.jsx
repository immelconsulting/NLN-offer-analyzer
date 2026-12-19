import { Link, useParams } from "react-router-dom";
import SiteHeader from "./SiteHeader.jsx";
import EmailSignIn from "./EmailSignIn.jsx";
import LandingPage from "./LandingPage.jsx";
import { getPartner } from "../lib/partners.js";
import { useAccount } from "../lib/account.js";

// /<partner slug>, e.g. /jobjenny: the co-branded page a partner's clients
// land on from their invite. Any other single-word path shows the normal home
// page, as it always did.

const INCLUDES = [
  ["Unlimited custom scripts for 6 months", "Word-for-word scripts built around your role, your market and your numbers."],
  ["Every stage of the negotiation", "The recruiter screening call, the offer call, and your counter-offer."],
  ["Free salary research with every analysis", "Live market data for your role and location, so you know what to ask for."],
  ["Saved to your account", "Open and download every script you make, any time, even after your 6 months."],
];

export default function PartnerLanding() {
  const { partnerSlug } = useParams();
  const partner = getPartner(partnerSlug);
  const { loaded, account } = useAccount();
  if (!partner) return <LandingPage />;

  const signedIn = loaded && account.signedIn;

  return (
    <div className="min-h-screen bg-navy-50">
      <SiteHeader />
      <main className="max-w-3xl mx-auto px-6 py-10 space-y-8">
        <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-wide text-navy-600">
            {partner.logo ? <img src={partner.logo} alt={partner.displayName} className="inline h-8 w-auto mr-2" /> : partner.displayName}
            {" × Next Level Negotiation"}
          </p>
          <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-navy-950 mt-3">
            Your {partner.productName}
          </h1>
          <p className="text-slate-700 mt-4">
            Your {partner.displayName} package includes the Job Offer Analyzer’s negotiation scripts, unlimited, for 6
            months. Your 6 months start the first time you sign in.
          </p>

          <ul className="mt-6 space-y-4">
            {INCLUDES.map(([title, body]) => (
              <li key={title} className="flex gap-3">
                <span className="mt-0.5 text-navy-600 font-bold" aria-hidden="true">✓</span>
                <span>
                  <span className="block font-semibold text-navy-900">{title}</span>
                  <span className="block text-slate-600 text-sm">{body}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-8 border-t border-slate-200 pt-8">
            {signedIn ? (
              <div className="text-center">
                <p className="text-slate-700">You’re signed in as {account.email}.</p>
                <Link
                  to="/account"
                  className="inline-block mt-4 bg-navy-900 hover:bg-navy-600 text-white font-semibold rounded-md px-6 py-3 transition"
                >
                  Go to my account
                </Link>
              </div>
            ) : (
              <>
                <h2 className="text-xl font-serif font-semibold text-navy-900 mb-4">Sign in to get started</h2>
                <EmailSignIn partner={partner} />
              </>
            )}
          </div>
        </section>

        <p className="text-center text-sm text-slate-500">
          Scripts are written by AI, guided by NLN’s negotiation methodology. Strategy Sessions with Jenny Foss are
          booked separately.
        </p>
      </main>
    </div>
  );
}
