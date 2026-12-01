/* =========================================================
   AXIUM MEDIA PRESS: SITE SETTINGS
   ---------------------------------------------------------
   This is the one file you edit to change prices, packages,
   add-ons, your contact email, booking link and where order
   forms are sent. Every page reads from here.

   ⚠ PRICES BELOW ARE PLACEHOLDERS. Set your real prices
     before launch.
   ========================================================= */

window.AXIUM = {
  /* Where leads and orders go -------------------------------------- */
  email: "contact@axiummediapress.com",

  // Optional: a form service URL (Formspree, Basin, Getform, Make or
  // Zapier webhook). Paste the URL here and every form posts to it.
  // Leave empty and forms open the visitor's email app with the
  // details filled in, addressed to the email above.
  formEndpoint: "",

  // Optional: your Calendly / Cal.com / TidyCal link for "Book a call".
  // Leave empty to send people to the contact page instead.
  bookingUrl: "",

  // Optional: Stripe / PayPal payment links per package. When set,
  // the visitor goes straight to payment after submitting their brief.
  paymentLinks: {
    launch: "",
    authority: "",
    icon: ""
  },

  currency: "$",

  /* Packages -------------------------------------------------------- */
  packages: {
    launch: {
      name: "Launch",
      price: 497,
      priceLabel: "",            // e.g. "From" for custom quotes
      tagline: "Your first credible press feature.",
      turnaround: "Live in 7–10 days"
    },
    authority: {
      name: "Authority",
      price: 1497,
      priceLabel: "",
      tagline: "Multi-outlet coverage that builds real authority.",
      turnaround: "Live in 5–7 days"
    },
    icon: {
      name: "Icon",
      price: 4997,
      priceLabel: "From",
      tagline: "Tier-1 press, TV and covers, run by your own publicist.",
      turnaround: "Custom campaign timeline"
    }
  },

  /* Optional add-ons shown on the order page ----------------------- */
  addons: {
    extraFeature: { name: "Extra feature article", price: 297, note: "Another outlet, another backlink" },
    pressRelease: { name: "Press release + distribution", price: 197, note: "Written and sent to newsrooms" },
    podcast:      { name: "Podcast guest booking", price: 397, note: "1 show matched to your audience" },
    rush:         { name: "Rush turnaround", price: 149, note: "Your draft in 24 hours" }
  }
};
