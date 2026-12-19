import { Link } from "react-router-dom";
import SiteHeader from "./SiteHeader.jsx";
import { CONTACT_EMAIL } from "../lib/config.js";

const EFFECTIVE_DATE = "December 19, 2026";

function SectionHeading({ children }) {
  return (
    <h2 className="text-lg font-serif font-semibold text-navy-900 mt-8 mb-3">
      {children}
    </h2>
  );
}

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-navy-50">
      <SiteHeader />

      <main className="max-w-3xl mx-auto px-6 py-10">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-10">
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-navy-900">
            Privacy Policy
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            Effective {EFFECTIVE_DATE}
          </p>

          <p className="text-slate-700 mt-6">
            Next Level Negotiation ("NLN," "we," "us") respects your privacy.
            This policy explains what information we collect through our offer
            analyzer and script generator tool, and how we use it.
          </p>

          <SectionHeading>Information we collect</SectionHeading>
          <ul className="list-disc pl-6 space-y-2 text-slate-700">
            <li>
              Your email address, which is optional. You can use our free
              analysis without giving it. We collect it only if you ask us to
              email your results, or when you give it to Stripe at checkout
            </li>
            <li>
              Details you enter about your job offer (role, location, salary
              figures, and any additional context you provide), used only to
              generate your personalized analysis and script
            </li>
            <li>
              If you choose to share them, the text of your resume and/or a
              job description, used only to add context to your analysis and
              script (we keep the extracted text, not the file itself)
            </li>
            <li>
              Usage data: which pages of the tool you visit and the steps you
              take (for example, starting an analysis or a checkout), recorded
              with a random identifier stored in your browser. Once you give
              us your email, we link that activity to it
            </li>
            <li>
              If you make a purchase, the name and email you give Stripe at
              checkout
            </li>
            <li>
              The analysis and any negotiation script generated for you,
              which we retain along with your submission
            </li>
          </ul>

          <SectionHeading>Accounts and sign-in</SectionHeading>
          <p className="text-slate-700">
            If a partner such as JobJenny.com includes our scripts in a package
            you bought from them, they give us your name and email address and
            the package you bought, so we can invite you and turn on your
            access. You sign in with a one-time link we email you; there is no
            password. Signing in places a cookie in your browser that keeps
            you signed in for up to 30 days, and is used only for that. We keep
            a record of your access (when you were added, first signed in, and
            when your access ends) and the scripts you make, so you can reopen
            them from your account. We share with that partner your name,
            email, access dates and how many scripts you have made, so they can
            manage your package; we don't share your offer details or scripts
            with them through your account.
          </p>

          <SectionHeading>How we use your information</SectionHeading>
          <ul className="list-disc pl-6 space-y-2 text-slate-700">
            <li>To generate your offer analysis and negotiation script</li>
            <li>
              To send you the results you requested, including emailing you a
              copy of any script you purchase
            </li>
            <li>
              If you opt in, to send you occasional negotiation tips and
              resources by email
            </li>
            <li>
              To improve our tool and understand how it's used, including
              seeing where people get stuck on their way through it
            </li>
            <li>
              To prepare for coaching calls you book with us: we may review
              your submission, analysis, and script before speaking with you
            </li>
            <li>
              In anonymized, aggregated form (never your name, email, or
              identifying details) to provide market context in other users'
              analyses
            </li>
          </ul>

          <SectionHeading>How we share your information</SectionHeading>
          <ul className="list-disc pl-6 space-y-2 text-slate-700">
            <li>
              We use Anthropic's Claude API to generate your analysis and
              script; your offer details are processed by Anthropic's API for
              this purpose
            </li>
            <li>We use Stripe to process payments for paid features</li>
            <li>
              We use Resend, an email service provider, to send emails such as
              your purchased script; it processes your email address and the
              email's contents on our behalf
            </li>
            <li>
              Negotiation Strategy Sessions are delivered by our partner
              JobJenny.com. If you book one, we share your name, email address,
              phone number if you gave one, and the session you purchased with
              JobJenny.com so they can schedule and run it. To help them prepare,
              we also share your Job Offer Analyzer submission: the one you
              most recently viewed in the browser you booked from, or otherwise
              your most recent one made with the same email address. That
              includes your answers, your analysis, the text of any resume or
              job description you uploaded, and any script you purchased
            </li>
            <li>We do not sell your personal information to third parties</li>
          </ul>

          <SectionHeading>Your choices</SectionHeading>
          <ul className="list-disc pl-6 space-y-2 text-slate-700">
            <li>
              You can unsubscribe from marketing emails at any time using the
              link in any email we send
            </li>
            <li>
              You can contact us at{" "}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-medium text-navy-600 hover:text-navy-900 transition"
              >
                {CONTACT_EMAIL}
              </a>{" "}
              with questions or to request that your information be deleted
            </li>
          </ul>

          <SectionHeading>Changes to this policy</SectionHeading>
          <p className="text-slate-700">
            We may update this policy from time to time. The effective date
            above reflects the most recent update.
          </p>
        </div>

        <p className="text-center mt-6">
          <Link
            to="/"
            className="inline-block py-2 text-sm font-medium text-navy-700 hover:text-navy-900 transition"
          >
            ← Back to Home
          </Link>
        </p>
      </main>
    </div>
  );
}
