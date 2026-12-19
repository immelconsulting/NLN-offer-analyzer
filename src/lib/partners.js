// Partners whose clients get scripts through the partner, not through our
// checkout. Each one is a row here: its landing page (/<slug>), its admin page
// (/partner/<slug>), how long access lasts and what the monthly split report
// counts. Adding another partner (a recruiting firm, say) means adding a row,
// plus its admin allowlist variable in Vercel. Read by both the browser and
// the server, so nothing secret goes in here.

export const PARTNERS = {
  jobjenny: {
    slug: "jobjenny",
    displayName: "JobJenny.com",
    productName: "Negotiation Toolkit",
    // Drop a logo into src/assets and import it in PartnerLanding.jsx when
    // JobJenny sends one; until then the name is shown as text.
    logo: null,
    accessDays: 183, // about 6 months, counted from the client's first sign-in
    valueCents: 9900, // what each client's Toolkit is worth
    nlnShareCents: 4950, // NLN's half of the split
    packages: {
      el_presidente: "El Presidente",
      toolkit_addon: "Toolkit add-on",
    },
    // Comma-separated emails allowed into /partner/jobjenny (Vercel setting).
    adminsEnv: "PARTNER_ADMINS_JOBJENNY",
    // Which calendar month a client counts in for the split. JobJenny is in
    // Portland, so a client added on the evening of the 31st counts in that month.
    reportTimeZone: "America/Los_Angeles",
  },
};

export const getPartner = (slug) =>
  (typeof slug === "string" && Object.prototype.hasOwnProperty.call(PARTNERS, slug) ? PARTNERS[slug] : null);

export const dollars = (cents) => `$${(cents / 100).toFixed(2)}`;
