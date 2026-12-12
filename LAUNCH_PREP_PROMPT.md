# Claude Code Prompt: Stripe Links, Thryv Wiring, and Launch Prep (target: Oct 20)

**How to run it:** this is too long to paste into the terminal in one go, so drop it into the root of your `NLN-offer-analyzer` folder as `LAUNCH_PREP_PROMPT.md`, open Claude Code there, and send: "Read LAUNCH_PREP_PROMPT.md and work through it phase by phase, checking in with me between phases rather than running straight through. Don't commit this instruction file." Working phase by phase matters here because Phase 0 has two decisions only I can make (test vs. live Stripe mode, and whether to wait on the domain) and because Phase 2 is blocked on feedback I don't have yet.

**Before you start, two decisions for me, Alex, not for Claude Code to guess:**
1. Are the two session Payment Links going live in test mode or live mode? We're about to take real client payments on Oct 20, so this should be live mode, but confirm the Stripe secret key you're using is the live key for the correct account before running anything.
2. Is the branded domain ready, or should Phase 0 point the new Payment Links at the current Vercel domain for now and get updated later? Stripe Payment Links can have their redirect URL edited after creation via the API, so this doesn't have to block launch prep, but decide now so Claude Code doesn't wire in a dead-end URL.

---

## Context

Alisa and Jenny signed off on the pilot terms and the four flows on our Oct 6 call. What's left before the Oct 20 launch is almost entirely plumbing, not new flows: we don't have real Stripe Payment Links for the two session tiers yet, Alisa just sent over two direct Thryv scheduling links (one per tier, replacing the single generic link we were routing everyone to), and there's copy cleanup to finish (drop "Quickie," make it unmistakable that Jenny is the one running the sessions). Jenny and Alisa are auditing all four flows and owe me feedback by Monday Oct 12, so anything in Phase 2 below is blocked until that feedback lands.

Start by reading `CLAUDE.md` (especially the Stripe account gotchas section and the file map), then `src/lib/config.js`, `api/verify-payment.js`, `api/_lib/payment.js`, `src/components/SessionProofPage.jsx`, and whichever component serves the `/booking` route (grep the router file for `/booking` the way `LandingPage.jsx` maps `STAGE_ROUTES`; I don't have its exact filename memorized). Reuse what's there. Don't change how the $47 script flow or any of the four analysis flows behave.

---

## Phase 0: Blocking work, do this first (target: before Oct 12, so Jenny and Alisa audit the real thing)

### 1. Create the two Stripe Payment Links

Write a one-off script, `scripts/create-session-payment-links.js`, that I run locally (never commit a secret key). It should:

- Read `STRIPE_SECRET_KEY` from the local shell environment, not from a file.
- Before creating anything, call `GET /v1/account` and confirm the account id is `acct_1MRh0gKjxEB5kBDn` ("Next Level Negotiation"). I have multiple Stripe accounts with similar names, and this has bitten us before. Abort with a clear error if it doesn't match.
- Create two Products: "Negotiation Strategy Session, 30 Minutes" and "Negotiation Strategy Session, 60 Minutes."
- Create one-time Prices: $199.00 USD for the 30-minute product, $329.00 USD for the 60-minute product.
- Create a Payment Link for each Price, with `after_completion.type = "redirect"` and the redirect URL set to `https://<domain>/booking?session_id={CHECKOUT_SESSION_ID}`, matching the pattern the $47 script link already uses for its own redirect. Use the current Vercel domain as `<domain>` for now if the branded domain isn't ready yet (see the decision above), since the redirect is editable later via `POST /v1/payment_links/:id`.
- Print both resulting Payment Link URLs clearly at the end, labeled by tier, so I can drop them into Vercel's environment variables as `STRATEGY_SESSION_30MIN_CHECKOUT_URL` and `STRATEGY_SESSION_60MIN_CHECKOUT_URL`.
- Do not run this script yourself. Write it, show it to me, and let me run it with my own key.

### 2. Wire in Alisa's two Thryv scheduling links

Alisa isolated direct booking links per tier, replacing the single general Thryv link we'd been using as a placeholder:

- 30-minute: `https://go.thryv.com/site/JobJenny/online-scheduling?service=uc1jg8nykyxc12fg`
- 60-minute: `https://go.thryv.com/site/JobJenny/online-scheduling?service=zlah96bvp0955skx`

Replace the single `THRIVE_BOOKING_URL` in `config.js` with `THRIVE_30MIN_BOOKING_URL` and `THRIVE_60MIN_BOOKING_URL` pointing at these two. Then make the `/booking` page tier-aware: right now it likely sends everyone to one link regardless of which session they paid for. Use `api/verify-payment.js` (or `api/_lib/payment.js`) to retrieve the Checkout Session for the incoming `session_id`, read which Price/Product was purchased, and send the visitor to the matching Thryv link rather than a generic one. This also closes the gap Alisa flagged on the call, where someone who paid for 30 minutes could land on a page listing every Thryv service and pick the 60-minute slot by mistake.

If reading the Price from the Checkout Session turns out to be awkward (for example if Stripe Payment Links don't cleanly expose which link was used), the fallback is two separate `/booking` query params or routes, one per tier, each hardcoded to its own Thryv link, with each Payment Link's redirect URL pointing at its own route. Use your judgment on which is cleaner given what the Checkout Session object actually returns, and tell me which you picked and why.

### 3. Drop "Quickie," make Jenny unmistakable

- Site-wide, replace any remaining "Quickie" language with "Negotiation Strategy Session" (or "Strategy Session" where space is tight), matching the verbiage Alisa wants so it's consistent with JobJenny's own site.
- On `SessionProofPage.jsx` and anywhere else a "book a session" CTA appears, make it explicit the session is with Jenny Foss by name, not generic. Jenny and Alisa floated options like "Get Jenny in your corner" or a subheading naming her directly; use your judgment on exact copy, but the requirement is that nobody can land on this page unsure who they're booking with.

### 4. Domain

If the branded domain is ready by the time you reach this step, move the site off the current Vercel preview domain to the new one and update any absolute URLs in `config.js` (`STRATEGY_SESSION_URL`, the Stripe redirect URLs, anything else hardcoded to the old domain) accordingly. If it isn't ready, skip this step for now and flag it back to me rather than guessing at a domain name.

---

## Phase 1: Non-blocking, slot in whenever (target: before Oct 16)

### 5. Payment notification to JobJenny

Alisa wants to know within hours, not days, when someone buys a session, so she can forward them a welcome and a client-portal invite before the negotiation goes stale. Investigate whether Stripe can send an automatic receipt or notification to `info@jobjenny.com` on successful payment (a second recipient on the Checkout Session's `receipt_email`, or a Stripe webhook). If Stripe can't cleanly do it, build a lightweight webhook handler (`api/webhooks/stripe.js` or similar) that listens for `checkout.session.completed` on the two session Prices and sends a short email alert (to, from, whatever's cleanest with what's already in the stack) with the buyer's name, tier purchased, and a link to the admin page. Don't build this for the $47 script purchases, only the two session tiers.

### 6. Logo (not a code task, just a reminder)

I owe Alisa and Jenny the NLN logo file for the Thryv booking page; Alisa confirmed they can add a graphic to the appointment page whenever it's ready. This doesn't touch the codebase, just flagging it here so it doesn't get lost in the shuffle.

---

## Phase 2: Blocked on Jenny and Alisa's audit feedback (target: Oct 12-16)

I don't have this feedback yet; it's due Monday Oct 12 and we're meeting Oct 13 to align on it. Once I paste their notes in, come back to this phase. Likely shape of the work: copy tweaks across the four flows, maybe a few UX fixes they flag from actually clicking through as a user would. I'll scope the specifics once I have their notes rather than guessing now.

---

## Out of scope for this session

No changes to the analyzer prompts, the script generator prompts, or the four flows' underlying logic. No new Stripe products beyond the two session tiers above. No redesign of shared components beyond what Phase 0 needs. Don't touch the $47 script Stripe link, its redirect, or anything in `ScriptPage.jsx`.

---

## Testing

Use `session_id=test_skip_payment` to exercise the `/booking` page logic without a real Stripe charge, the same way the script flow is tested. Once the two Payment Links exist, do one real end-to-end click-through per tier in test mode (or a $0.50-discount live-mode run, per the coupon-floor rule in `CLAUDE.md`) confirming: the correct Thryv link loads after payment, the price charged matches the tier, and the admin page logs the purchase under the right tier. Deploy to a preview branch, not straight to `main`, so I can click through on my phone before anything in Phase 0 goes live for real clients.
