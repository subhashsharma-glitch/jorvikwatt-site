# Jorvik Watt website (preview)

Static website for **Jorvik Watt** (Subhash Sharma trading as Jorvik Watt), a sole-trader energy-planning service in York, North Yorkshire.

> **Status: LIVE** on https://jorvikwatt.co.uk (custom domain set via the CNAME file).
> The site is indexable: robots.txt allows all crawlers and points to the sitemap.

## Pages

| Page | File |
| --- | --- |
| Home | `index.html` |
| How it works | `how-it-works.html` |
| For homes | `homes.html` |
| For farms & businesses | `farms-businesses.html` |
| Case study | `case-study.html` |
| About | `about.html` |
| Contact / enquiry | `contact.html` |
| Privacy notice (draft) | `privacy.html` |
| Terms (draft) | `terms.html` |
| Sample report | sample-report.html |
| FAQ | faq.html |
| How to get your smart meter data | meter-data.html |
| Not found | `404.html` |

All links and asset paths are relative, so the site works both under the `/jorvikwatt-site/` preview path and at the root of jorvikwatt.co.uk. Canonical URLs, the sitemap and Open Graph URLs point at `https://jorvikwatt.co.uk/`.

## Brand

- Deep navy `#16243F` (secondary navy `#22355C`)
- Energy amber `#F2B33D` (always with dark navy text, never white text)
- Fresh green `#2F7D5B` (deep green `#1F5C41` for text)
- Warm paper `#F7F5F0`, ink `#1C2433`
- Headings: Georgia (system serif). Body: system sans-serif. No web fonts, CDNs, trackers or analytics.
- Logo and wordmark: `assets/img/logo.svg`, `assets/img/wordmark.svg`, `assets/img/wordmark-light.svg`
- Favicon: `assets/img/favicon.svg` plus `favicon.ico` / `favicon-32.png` fallbacks and `apple-touch-icon.png`
- Social image: `assets/img/og-image.png` (1200×630)

## Pricing

There is no pricing on the site. Subhash chose "get in touch for a quote", so the home page has a "Get in touch for a quote" call to action linking to the Contact page. showPricing in assets/js/site-config.js is false and no pricing markup remains.

## Enquiry form and Worker

The contact page has a native form on the site itself. It POSTs JSON to a small Cloudflare Worker in `worker/`, which emails the enquiry directly from enquiries@jorvikwatt.co.uk to Subhash's verified inbox, the same inbox that receives mail sent to **hello@jorvikwatt.co.uk**. Cloudflare requires a verified destination address; a custom Email Routing address such as hello@ cannot be used as the destination. There is no database, nothing is stored, and no third-party form service is used.

- `worker/src/index.js`: the Worker. It builds a MIME message in the Worker and sends it with the `send_email` binding (`EmailMessage` from `cloudflare:email`). No npm dependencies.
- `worker/wrangler.toml`: configuration, including the `send_email` binding without a recipient restriction (the recipient is stored in the ENQUIRY_TO Worker secret), the rate-limiting binding and allowed origins.
- `worker/test/worker.test.mjs`: unit tests with a mocked email binding. Run `cd worker && node --test test/worker.test.mjs`.

Protections:

- **Honeypot**: a hidden `website` field. If it is filled in, the Worker replies "ok" but sends nothing.
- **Minimum fill time**: forms submitted less than 3 seconds after the page loaded (or more than 24 hours later) are rejected.
- **Rate limit**: Cloudflare's Workers Rate Limiting binding, 5 requests per 60 seconds per IP. It needs no storage of ours. The binding is available on the Workers Free plan; Cloudflare's rate-limiting docs don't list a separate charge, and a Cloudflare community answer says it works on Free. Counters are per Cloudflare location and approximate. As an optional extra layer, a WAF rate-limiting rule can be added on the route (see below).
- **Turnstile (optional)**: enforced only when the Worker secret `TURNSTILE_SECRET` is set. The public site key goes in `turnstileSiteKey` in `assets/js/site-config.js`. Loading Turnstile loads a script from Cloudflare.
- **CORS**: only `https://jorvikwatt.co.uk`, `https://www.jorvikwatt.co.uk` and `https://subhashsharma-glitch.github.io` (the preview origin). Other browser origins get 403.
- **Validation**: required name, valid email, message and privacy tick; length limits; header injection stripped.

**Endpoint config:** `enquiryEndpoint` in `assets/js/site-config.js`. It is empty until the Worker is deployed. While it is empty, submitting the form shows: "The online enquiry form isn't connected yet. Please email us at hello@jorvikwatt.co.uk." If a deployed Worker can't be reached, the form shows a similar message with the email address.

### Confirmation to the visitor

After a successful send, the page shows an on-page confirmation: "Thank you. Your enquiry has been sent. We'll reply by email."

The Worker does **not** send a confirmation email to the visitor. Cloudflare's Email Service pricing (checked 31 December 2026) says that on the Workers Free plan, Email Sending can send **only to verified destination addresses** in the account. Sending to any other recipient, such as an arbitrary visitor, needs the **Workers Paid plan** (3,000 emails a month included, then $0.35 per 1,000). So there is no free Cloudflare way to email arbitrary visitors, and no paid or third-party service has been added.

### Deployment status

The Worker is deployed as jorvikwatt-enquiry at https://jorvikwatt-enquiry.jorvikwatt.workers.dev (the account's workers.dev subdomain is jorvikwatt). Bindings: EMAIL (send_email, unrestricted; the Worker sends only to the recipient in ENQUIRY_TO), ENQUIRY_LIMIT (5 per 60 seconds), ALLOWED_ORIGINS, and the secrets ENQUIRY_TO and TURNSTILE_SECRET. Set the recipient with npx wrangler secret put ENQUIRY_TO; never commit it. A managed Turnstile widget covers jorvikwatt.co.uk, www.jorvikwatt.co.uk and subhashsharma-glitch.github.io, and its site key is in assets/js/site-config.js. enquiryEndpoint points at the Worker.

To redeploy after a change: cd worker && npx wrangler deploy.

## Go-live record

Subhash approved publishing on 31 December 2026. Done: CNAME file added, noindex removed, go-live robots.txt in place, pricing removed, Worker deployed, Turnstile enabled.

## Sample report

Subhash approved publishing the sample report on 31 December 2026. sample-report.html is indexable and is included in sitemap.xml. Keep the visible "Sample report – example data" label on both the page and the PDF. The "Prepared for" details are fictional sample details.

The PDF is printed from sample-report.html using headless Chromium and the print rules in assets/css/sample-report.css, with a running header showing "Sample Customer · Report JW-SAMPLE-001-20261231" and page numbers in the footer. If the report content changes, regenerate the PDF from the same page.

On this sample report page only, the footer omits the operator's personal name and village to keep the sample anonymised.

## FAQ and smart meter data guide
Subhash approved publishing faq.html and meter-data.html on 31 December 2026. Both pages are indexable. The visible FAQ answers and the FAQPage JSON-LD must always match.

## Festive banner

The home-page festive banner switches automatically on Europe/London dates, with inclusive start and end dates. The schedule is in assets/js/festive.js and currently runs through 2 January 2028; add later dates there after checking a reliable source. Styling is in assets/css/festive.css. Preview with ?date=YYYY-MM-DD or ?festive=<id>. The banner is not dismissible, as on the other sites. The static fallback in index.html is only for visitors without JavaScript.
