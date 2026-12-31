/* Jorvik Watt site settings. */

window.JORVIK_CONFIG = {
  /* PRICING TOGGLE: set showPricing to false to hide every pricing section
     (home page and the pricing link on the farms & businesses page).
     Set it to true to show them. Pricing is shown in the preview, marked as a draft option. */
  showPricing: true,

  /* ENQUIRY FORM ENDPOINT: the URL of the deployed Cloudflare Worker (see worker/ and README).
     Leave empty until the Worker is deployed. While it is empty, the form shows a message
     asking visitors to email hello@jorvikwatt.co.uk instead.
     Example after deployment: "https://jorvikwatt-enquiry.<your-subdomain>.workers.dev/enquiry"
     or "https://jorvikwatt.co.uk/api/enquiry" if a route is used. */
  enquiryEndpoint: "",

  /* TURNSTILE (optional): the public Turnstile site key. Leave empty to disable.
     Turnstile is only enforced by the Worker when its TURNSTILE_SECRET is set.
     Note: loading Turnstile loads a script from Cloudflare (challenges.cloudflare.com). */
  turnstileSiteKey: ""
};
