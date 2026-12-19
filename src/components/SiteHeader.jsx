import { Link } from "react-router-dom";
import wordmarkWhite from "../assets/nln-wordmark-white.png";
import { useAccount } from "../lib/account.js";

// Dark navy top bar with the white wordmark and the product name, shared by
// every page, so visitors arriving from a "Job Offer Analyzer" promotion see
// that name wherever they land. Hidden in print so PDFs don't render a
// white-on-white logo.
//
// Someone signed in on this device (a partner client) also gets a "My account"
// link. Everyone else sees no change and no extra request (see useAccount).
export default function SiteHeader() {
  const { account } = useAccount();
  return (
    <div className="bg-navy-950 print:hidden">
      <div className="max-w-3xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <Link to="/">
          <img
            src={wordmarkWhite}
            alt="Next Level Negotiation"
            className="h-10 sm:h-12 w-auto"
          />
        </Link>
        <div className="text-right">
          <Link
            to="/"
            className="block font-serif font-semibold text-navy-100 hover:text-white text-sm sm:text-base leading-tight transition"
          >
            Job Offer Analyzer
          </Link>
          {account.signedIn && (
            <Link to="/account" className="inline-block mt-1 text-xs sm:text-sm text-navy-200 hover:text-white underline transition">
              My account
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
