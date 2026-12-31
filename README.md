# Jorvik Watt website (preview)

Static website for **Jorvik Watt** (Subhash Sharma trading as Jorvik Watt), a sole-trader energy-planning service near York, North Yorkshire.

> **Status: PREVIEW ONLY.** The site is published on GitHub Pages at
> https://subhashsharma-glitch.github.io/jorvikwatt-site/ with no custom domain.
> Every page carries `<meta name="robots" content="noindex">` and `robots.txt` disallows all crawlers.
> Nothing goes live on jorvikwatt.co.uk until Subhash approves publishing in his own words.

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

## Pricing toggle (optional section)

The pricing section on the home page (and the pricing link on the farms & businesses page) is an **optional draft**.
Edit `assets/js/site-config.js`:

```js
showPricing: true,   // false hides every pricing section
```

The preview shows it, labelled "Draft option: pricing not confirmed". The figures come from the business plan: a 30-day pilot at £99, then £59 per site per month excluding VAT. Note: the sections are in the HTML and hidden by JavaScript, so visitors with JavaScript off would still see them.

## Enquiry form and Worker

The contact page has a native form on the site itself. It POSTs JSON to a small Cloudflare Worker in `worker/`, which emails the enquiry to **hello@jorvikwatt.co.uk**. Email Routing then forwards that to Subhash's Gmail. There is no database, nothing is stored, and no third-party form service is used.

- `worker/src/index.js`: the Worker. It builds a MIME message in the Worker and sends it with the `send_email` binding (`EmailMessage` from `cloudflare:email`). No npm dependencies.
- `worker/wrangler.toml`: configuration, including the `send_email` binding restricted to `destination_address = "hello@jorvikwatt.co.uk"`, the rate-limiting binding and allowed origins.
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

### Deploying the Worker (not done yet)

No Cloudflare credentials were used while building this, and the Worker has **not** been deployed. It was tested locally with `wrangler dev` and unit tests.

1. In Cloudflare, make sure Email Routing is enabled for jorvikwatt.co.uk and that **hello@jorvikwatt.co.uk** exists as a routing rule to the verified destination **subhashsharma@gmail.com**. The destination address must be verified, or sending fails.
2. From the `worker/` folder, log in and deploy:
   ```sh
   cd worker
   npx wrangler login
   npx wrangler deploy
   ```
   Alternatively, create a Worker named `jorvikwatt-enquiry` in the dashboard and paste in `worker/src/index.js`, then add the bindings below in Settings.
3. Check the bindings (wrangler creates them from `wrangler.toml`):
   - `EMAIL`: send_email, destination address `hello@jorvikwatt.co.uk`
   - `ENQUIRY_LIMIT`: rate limit, 5 per 60 seconds
   - `ALLOWED_ORIGINS`: the three origins above
4. URL: by default the Worker is at `https://jorvikwatt-enquiry.<your-subdomain>.workers.dev`. The form posts to that URL plus `/enquiry` (any path works for POST). A route such as `jorvikwatt.co.uk/api/enquiry` is only possible once jorvikwatt.co.uk is on Cloudflare **and** proxied to the Worker, which conflicts with GitHub Pages hosting unless the DNS record is proxied. The workers.dev URL is the simplest option.
5. Put the Worker URL in `enquiryEndpoint` in `assets/js/site-config.js` and commit.
6. Optional Turnstile: in the Cloudflare dashboard, go to Turnstile, add a widget for jorvikwatt.co.uk and subhashsharma-glitch.github.io, put the site key in `turnstileSiteKey`, and run `npx wrangler secret put TURNSTILE_SECRET`.
7. Optional extra rate limit: if the site is proxied through Cloudflare, add a WAF rate-limiting rule for the Worker path, for example 5 requests per 10 seconds per IP, action Block.
8. Send a test enquiry from the preview and check it arrives in Gmail.

## Go-live checklist

Only after Subhash approves publishing in his own words:

1. **Custom domain:** add a file named `CNAME` in the repository root containing `jorvikwatt.co.uk`, or set the custom domain in the repository's Pages settings.
2. **Cloudflare DNS** for jorvikwatt.co.uk (DNS only, grey cloud):
   - `A` `@` `185.199.108.153`
   - `A` `@` `185.199.109.153`
   - `A` `@` `185.199.110.153`
   - `A` `@` `185.199.111.153`
   - `CNAME` `www` `subhashsharma-glitch.github.io`
   - Redirect jorvikwatt.uk and jorvikwatt.com to https://jorvikwatt.co.uk (for example with Cloudflare redirect rules).
3. **Remove noindex:** delete the line `<meta name="robots" content="noindex">` from every HTML file (one line per page, marked with a PREVIEW comment).
4. **robots.txt:** copy `robots-golive.txt` over `robots.txt` (allows crawling and points to the sitemap).
5. **Enforce HTTPS:** in the repository's Pages settings, tick "Enforce HTTPS" once the certificate has been issued.
6. **Pricing:** choose whether to show pricing and set `showPricing` in `assets/js/site-config.js`.
7. **Form backend:** deploy the Worker as above and set `enquiryEndpoint`. Decide whether to enable Turnstile.
8. **Review** the draft privacy notice (including retention periods) and draft terms, and complete ICO registration.
9. Submit the sitemap in Google Search Console.

Steps 3 and 4 are the single switch to make the site indexable.
