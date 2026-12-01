# Axium Media Press: website

A fast, static, conversion-focused rebuild of axiummediapress.com. It's plain HTML, CSS and JavaScript, with no build step and no framework, so it runs on any host.

## Pages

| File | Purpose |
|---|---|
| `index.html` | Home: the main sales page (hero, outlet strip, before/after, method, objections, packages, services, guarantee, FAQ) |
| `services.html` | All 7 services, each with what's included, timeline and its own call to action |
| `packages.html` | Pricing cards, full comparison table, add-ons, guarantee and pricing FAQ |
| `how-it-works.html` | Step-by-step timeline, what you get, first 30 days, promises and FAQ |
| `about.html` | Story, mission and vision, values, the Axium Method |
| `insights.html` | Three articles, rewritten from the old blog |
| `contact.html` | Contact form and strategy-call request |
| `get-featured.html` | 4-step order form with a live order summary. This is where sales happen |

## Change prices, email, booking and payments

Edit **one file**: `assets/js/config.js`.

- `packages`: name, price and turnaround for Launch, Authority and Icon. Every page updates automatically.
- `addons`: add-on names and prices on the order page.
- `email`: where enquiries go.
- `formEndpoint`: paste a Formspree, Basin, Getform, Make or Zapier webhook URL so forms post straight to your inbox or CRM. If it's left empty, forms open the visitor's email app with everything filled in.
- `bookingUrl`: your Calendly or Cal.com link. Every "Book a call" button then opens it.
- `paymentLinks`: Stripe or PayPal payment links per package. When one is set, the buyer goes straight to payment after sending their brief.

## Before you launch: check these

These were written as sensible placeholders and need your confirmation:

1. **Prices and add-ons** in `config.js` (and the fallback numbers in the HTML).
2. **Publication guarantee** ("published, or your money back"): keep it only if you'll honor it.
3. **Turnaround times** (7–10 days, 5–7 days, 48-hour drafts, reply within 1 business day).
4. **Stats** (3,000+ outlets, 1,000+ articles, 1,000+ clients). These come from the old site's counters.
5. **Outlet names** in the "featured in" strip. Only list outlets where clients have actually appeared.
6. **Reviews**: the home page has one quote, taken from the old blog. There's a commented template in `index.html` for adding real client reviews.
7. **Logo**: the mark is a recreated geometric "A". Swap in the official logo file if you have one.
8. Add a privacy policy and terms page if you'll collect payments.

## Publish

Upload the whole `axium/` folder to any static host: Netlify (drag and drop), Vercel, Cloudflare Pages, GitHub Pages, or the `public_html` folder of your current hosting.
