import { Routes, Route } from "react-router-dom";
import LandingPage from "./components/LandingPage.jsx";
import OfferForm from "./components/OfferForm.jsx";
import ApplyForm from "./components/ApplyForm.jsx";
import ThankYou from "./components/ThankYou.jsx";
import ResultsPage from "./components/ResultsPage.jsx";
import ApplyResultsPage from "./components/ApplyResultsPage.jsx";
import OfferSoonForm from "./components/OfferSoonForm.jsx";
import OfferSoonResultsPage from "./components/OfferSoonResultsPage.jsx";
import ProofPage from "./components/ProofPage.jsx";
import SessionProofPage from "./components/SessionProofPage.jsx";
import BookingPage from "./components/BookingPage.jsx";
import ScriptPage from "./components/ScriptPage.jsx";
import PrivacyPolicy from "./components/PrivacyPolicy.jsx";
import AdminPage from "./components/AdminPage.jsx";
import ResultsLinkPage from "./components/ResultsLinkPage.jsx";
import SiteFooter from "./components/SiteFooter.jsx";
import PartnerLanding from "./components/PartnerLanding.jsx";
import SignInPage from "./components/SignInPage.jsx";
import AccountPage from "./components/AccountPage.jsx";
import PartnerAdminPage from "./components/PartnerAdminPage.jsx";

export default function App() {
  return (
    <>
    <Routes>
      <Route path="/" element={<LandingPage />} />

      {/* Offer flow: an offer already in hand. */}
      <Route path="/offer" element={<OfferForm />} />
      <Route path="/results" element={<ResultsPage />} />
      <Route path="/proof" element={<ProofPage />} />

      {/* Pre-offer flows: no offer yet, preparing for the salary question.
          Applying and Interviewing share every component and differ only in
          copy (src/lib/flows.js). All flows converge on /script, which
          branches on the stashed flow. */}
      <Route path="/apply" element={<ApplyForm flow="apply" />} />
      <Route path="/apply/results" element={<ApplyResultsPage flow="apply" />} />
      <Route path="/apply/proof" element={<ProofPage flow="apply" />} />

      <Route path="/interview" element={<ApplyForm flow="interview" />} />
      <Route path="/interview/results" element={<ApplyResultsPage flow="interview" />} />
      <Route path="/interview/proof" element={<ProofPage flow="interview" />} />

      {/* Expecting an offer soon: no offer yet either, but the next call is
          the offer call, so this has its own form, analyzer, and prompts. */}
      <Route path="/offer-soon" element={<OfferSoonForm />} />
      <Route path="/offer-soon/results" element={<OfferSoonResultsPage />} />
      <Route path="/offer-soon/proof" element={<ProofPage flow="offer_soon" />} />

      <Route path="/thanks" element={<ThankYou />} />
      <Route path="/r/:id" element={<ResultsLinkPage />} />
      <Route path="/session" element={<SessionProofPage />} />
      <Route path="/booking" element={<BookingPage />} />
      <Route path="/script" element={<ScriptPage />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/admin" element={<AdminPage />} />

      {/* Partner access (src/lib/partners.js): a partner's clients land on
          /<slug> (e.g. /jobjenny), sign in by emailed link, and keep their
          scripts on /account. /:partnerSlug ranks below every fixed path, and
          an unknown slug shows the normal home page. */}
      <Route path="/signin" element={<SignInPage />} />
      <Route path="/account" element={<AccountPage />} />
      <Route path="/partner/:partnerSlug" element={<PartnerAdminPage />} />
      <Route path="/:partnerSlug" element={<PartnerLanding />} />
    </Routes>
    <SiteFooter />
    </>
  );
}
