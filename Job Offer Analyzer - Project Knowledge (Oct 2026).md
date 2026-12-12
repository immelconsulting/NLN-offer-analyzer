# Job Offer Analyzer: Project Knowledge (as launched, October 21, 2026)

This document describes what the Job Offer Analyzer is, how it works, and the decisions behind it, as of its launch with JobJenny on the morning of October 21, 2026. Use it as background for any question about the product, its copy, pricing, operations or next steps.

---

## 1. What it is

The **Job Offer Analyzer** is Next Level Negotiation's (NLN) AI-powered salary negotiation tool. It's built and owned by **Alex Immel**, Founder & CEO of NLN.

- **Live site:** https://www.jobofferanalyzer.com (the older address, nln-offer-analyzer.vercel.app, still works and forwards to the same app)
- **NLN's main site:** https://www.nextlevelnegotiation.com (linked in the footer of every page)
- **Contact:** alex@nextlevelnegotiation.com

**What it does:** a visitor gives their email and picks where they are in their job search. They get a **free AI analysis** grounded in live market research, then they can buy:
1. **A $47 word-for-word script** for their next negotiation conversation, or
2. **A paid Negotiation Strategy Session with Jenny Foss** (JobJenny): $199 for 30 minutes or $319 for an hour.

**Who it's for at launch:** mostly **JobJenny coaching clients**, sent to the tool right after their resume and LinkedIn work, plus NLN's own audience.

---

## 2. The four paths (flows)

The landing page asks "Where are you in your job search right now?" Each answer leads to its own path. Every path has the same shape: **short form → free analysis → $47 script → optional session with Jenny.**

| Stage chosen | Free analysis gives them | The $47 script is |
|---|---|---|
| **Received an offer** | An offer score (out of 100), specific negotiation opportunities, three strategies (Conservative / Balanced / Aggressive), and one recommended next step | A **Counter-Offer Script** |
| **Applying** | A researched **target salary range** (low / target / stretch), the biggest risk on the recruiter call, and a note on where they are with the salary question | A **Recruiter Screening Call Script** |
| **Interviewing** | Same as Applying (shared design, wording adapted to the stage) | Same Recruiter Screening Call Script |
| **Expecting an offer soon** | A researched range, how to read the offer when it comes, their leverage, their biggest risk, and a fixed "don't accept, don't counter on the call" reminder | An **Offer Call Script** |

### How the free analysis works
- The AI does **live web research** before answering. It always uses the Bureau of Labor Statistics and Glassdoor, plus Levels.fyi and Built In for tech roles, or RepVue and Betts for sales and revenue roles. For "expecting an offer soon", one search goes to the named company's pay.
- It **never invents salary numbers.** If research finds nothing usable, the results say so plainly.
- It takes **about 70 to 90 seconds.** The loading screen cycles through what it's doing ("Pulling market rates from the Bureau of Labor Statistics…", "Checking Glassdoor salary reports for [role] in [city]…", "Preparing a cautious negotiation strategy…", and so on).
- **Past submissions help:** anonymized averages from earlier offer analyses can inform new ones. These are aggregates only, never anyone's details.
- **Optional uploads:** the forms accept a resume and a job description (PDF, Word or text, up to 2MB). Only the extracted text is kept, never the original file.

### Key rules by path
- **Offer path:** the recommended next step defaults to **emailing the recruiter** to thank them and ask for a time to talk the offer through. It never suggests calling just to schedule another call.
- **Applying / Interviewing:** the three strategies are deliberately **not shown** on the free results page, because they are effectively the script. The script only covers the salary question. Its scripted lines start at "What are your salary expectations?", so the candidate never raises money first.
- **Expecting an offer soon:** the core rule is **don't accept and don't counter on the offer call itself.** That call is for gathering information, appreciating the offer and asking for time. The counter happens later, through the offer path. The script only mentions competing offers or interviews if the person actually reported them.
- **Walk-away floors:** the scripts compute a walk-away floor from the researched range. If someone enters their current **total** compensation, it can only raise the *total* compensation floor, never the base salary floor. Their current pay is never named in the script as their current pay.

---

## 3. Products, prices and payment

| Product | Price | Where it's sold | After payment |
|---|---|---|---|
| Custom script (any of the three types) | **$47** | The "proof" page after the free results | The script appears on screen, is **saved** (reopening the link on any device shows the same script) and is **emailed** to the buyer with a reopen link. "Download PDF" builds a real PDF file and opens it in a new tab. |
| Negotiation Strategy Session, 30 minutes | **$199** | The session page (/session) | The booking page confirms payment, then shows Jenny's **30-minute** Thryv calendar |
| Negotiation Strategy Session, 60 minutes | **$319** (was $329 until Oct 20, 2026) | The session page (/session) | Same, with Jenny's **60-minute** calendar |

**Stripe:**
- All payments go through Stripe Payment Links on the **Next Level Negotiation** Stripe account.
- Receipts are on.
- Payment is always verified on the server before anything is released. A script or a calendar link is never handed out without a confirmed payment.
- Each tier only ever shows its own calendar, and a $47 script purchase never unlocks Jenny's calendar.
- **Testing on the live site:** use a 99%-off promo code. 100%-off codes don't work on these links, and Stripe won't charge less than $0.50.

**Price copy on the script page:** "Limited-time price" / "This rate may go up soon. Lock it in before your next negotiation call." This replaced "Founding member / early access price", which read as too new.

---

## 4. The JobJenny partnership

- **Sessions are run by Jenny Foss**, not Alex. She's named, with a "Meet Jenny" link to her bio, everywhere someone decides whether to book. (The bio link currently points to JobJenny's team page, pending a direct link.)
- **Alisa** runs JobJenny's operations.
- **The session page copy is Jenny's own,** word for word, from her "Sales Page for Jenny Consulting" document:
  - Headline: "Let's get you paid what you're worth."
  - Subhead: "Get Jenny Foss in your corner."
  - Four checkmark points: built around your situation / no offer yet, no problem / no more getting caught off guard / a proven method behind it (NLN's approach).
  - Call to action: "Ready? Choose your session with Jenny."
  - Change it only with Jenny's or Alex's say-so.
- **When someone buys a session:**
  - An **alert email** goes to **info@jobjenny.com**, with Alex copied. It includes the buyer's name, email, phone (if given), the tier and the amount, so Alisa can send a welcome and a client-portal invite quickly.
  - If the buyer used the analyzer with the same email, the alert includes **their most recent analysis**: their answers (including current pay), the analysis highlights, and their resume, job description and $47 script as text attachments.
- **How sessions are described:** Jenny helps people **prepare before** their negotiation calls. She is never described as being on the call with them.

---

## 5. Voice, copy and compliance rules

**Alex's voice in scripts:**
- Short spoken lines of one or two sentences, because long scripts sound rehearsed.
- Collaborative and never defensive. The "accusations audit" names the awkward thing and stops, without self-justification.
- Alex is introduced as founder & CEO.
- The anchor is shown as a comp table, with equity annualized (assume 4-year vesting if not stated).
- A "trust your gut, don't act from fear" note.

**NLN's favorite questions:**
- Early: "What was the feedback from the hiring team?"
- Before the counter: "How did you come to this offer?"
- On objections: "What's the best you can do without putting yourself in a bad position?"

**Site-wide copy rules:**
- **No em dashes anywhere customers can see.** They read as AI-written. This applies to site copy and to every AI-written analysis and script; an automatic cleanup catches any that slip through. Use commas, periods, colons or parentheses.
- **No fake urgency:** no countdown timers, no crossed-out prices.
- **Sessions are always paid** "Negotiation Strategy Sessions". Never call one a "free consult", a "consultation" or a "quickie".
- **The session page never frames a session as better than the script.** Most visitors there aren't weighing the two.
- **No timing advice tied to a specific day** ("wait until Monday") unless the person's deadline makes it safe.

**Compliance copy (never remove):**
- **AI disclosure lines** on the landing page, offer form and results pages ("uses AI, guided by NLN's negotiation methodology"). Never claim the AI was "trained on" NLN material.
- **An AI disclosure and not-professional-advice disclaimer** on the script page, the PDF and the script email.

---

## 6. Admin dashboard (private)

Alex's private dashboard is at **/admin** and is password protected. It shows:
- **Filters** for date range, flow (Offer / Apply / Interview / Offer soon) and search (any email, or a buyer's name).
- **Headline numbers:** visitors, emails captured, analyses started, scripts sold, sessions sold and revenue.
- **A script funnel** drawn like a marketing funnel: Visited → Gave email → Started an analysis → Saw results → Opened the $47 offer → Started checkout → Bought a script, grouped as Attract / Inform / Convert. Plus a **session funnel**: viewed the session page → started checkout → bought.
- **Clickable funnel layers:** click one to see who reached that step, and who stopped right before it. Click a person to see their full journey.
- **A by-flow breakdown** of people, analyses and scripts sold.
- **A submissions table** with every analysis. Click a row for the full record, or an email for that person's journey. CSV exports cover everything, plus a salary-only export of real offers.
- **"Hidden people":** add an email or a whole domain (for example @nextlevelnegotiation.com) to leave test traffic out of every number. Anything Alex does while logged in is hidden automatically.

**How tracking works:**
- Each visitor gets a random ID in their browser, linked to their email once they give it.
- Counts are **people, not clicks.**
- Detailed tracking started on Oct 18, 2026.
- The privacy policy discloses all of this.

---

## 7. Privacy commitments (what the policy says we do)

- Email is required only to deliver results; marketing email needs an explicit, unchecked-by-default opt-in.
- Form answers, the extracted text of uploads, analyses and scripts are stored.
- Usage data (pages visited, steps taken) is linked to the email once given.
- Anthropic's API processes the analysis, Stripe handles payments, and Resend sends emails.
- Session buyers' name, email, phone, tier and most recent analyzer submission are shared with JobJenny so Jenny can prepare.
- Anonymized aggregates may inform other users' analyses.
- People can ask to have their information deleted by emailing Alex.

---

## 8. Operations and safeguards

- **Daily limit:** 10 analyses per visitor per day across all paths, because each analysis costs real money in AI and web searches. Alex is exempt while logged in to the admin page. There's no "are you human?" check, by design.
- **Spending cap:** set on the Anthropic account as a backstop.
- **Database backups:** the database (Upstash) is on the free plan, which has **no automatic backups.** Alex exports a backup by hand every couple of weeks. The first was Oct 18, so the next is due around Nov 1. The free plan also has a monthly activity limit to watch if traffic grows.
- **Free test mode is off** on the live site. Free testing only works on private preview copies of the site.
- **Automatic checks:** every code change runs a code checker, more than 130 automated tests and a full build on GitHub before or as it goes live. The tests cover payments, the floor math, voice rules and the no-em-dash rule.
- **Instruction files:** if an instruction file for the AI were ever missing, the site shows a "please try again" error rather than quietly producing a generic script or analysis.

---

## 9. Behind the scenes (accounts and services)

| Service | Role |
|---|---|
| **Vercel** | Hosts the site and runs its server code |
| **GitHub** (immelconsulting/NLN-offer-analyzer) | The code, with automatic checks |
| **Anthropic (Claude)** | Writes the analyses and scripts, with live web search |
| **Stripe** (Next Level Negotiation account) | Payments, receipts, purchase notifications |
| **Upstash** | The database: leads, analyses, saved scripts, dashboard data |
| **Resend** | Sends script emails to buyers and session alerts to JobJenny, from @nextlevelnegotiation.com |
| **GoDaddy** | DNS for jobofferanalyzer.com |
| **Wix** | DNS for nextlevelnegotiation.com (where the email-sending records live) |
| **Thryv** | JobJenny's booking calendars |

---

## 10. Key decisions and why

- **Free analysis, paid script:** the free results show enough to prove value. For the pre-offer paths, the three strategies stay hidden because they are effectively the script.
- **One payment, one script:** a script is written once per purchase and saved. That means no repeat AI cost and the same script on every device.
- **The payment carries the analysis ID,** so buying on a different device or browser still produces the right script.
- **Payment is checked on the server** before releasing scripts or calendars, so nobody can skip paying by guessing a web address.
- **Web search is capped at three searches per analysis,** the lowest number that still reaches the specialist sources. Fewer made results worse without saving much time.
- **Deferred until there's a real need:** moving the database to Postgres, converting the code to TypeScript, running analyses in the background, and a CAPTCHA. These were recommended in an outside engineering review on Oct 16 and 17, 2026, and prioritized for after launch.

---

## 11. Open items after launch

- **Jenny's bio link:** replace the temporary team-page link when Jenny or Alisa sends the direct one.
- **Database backup:** export around Nov 1, then every couple of weeks.
- **GitHub rule:** decide whether to turn on "nothing goes live unless the checks pass". It's deliberately off until after launch.
- **First two weeks:** error alerts and an uptime check, moving the leads export into the admin page, and only unlocking a script with a $47 purchase.
- **First one to two months:** a data retention policy and a "delete this person" tool, the database move to Postgres, end-to-end "robot customer" tests, and gradual TypeScript.
- **Watch the dashboard** for where people drop off, especially during the 70 to 90 second analysis wait.

---

*For the complete technical detail, see CLAUDE.md in the code repository, which is kept up to date with every change.*
