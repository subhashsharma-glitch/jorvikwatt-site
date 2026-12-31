/* Jorvik Watt site settings. */

window.JORVIK_CONFIG = {
  /* Pricing section was removed from the site (Subhash chose 'get in touch for a quote').
     showPricing is kept false; there is no pricing section left to show. */
  showPricing: false,

  /* ENQUIRY FORM ENDPOINT: the URL of the deployed Cloudflare Worker (see worker/ and README).
     Leave empty if the Worker is unavailable. While it is empty, the form shows a message
     asking visitors to email hello@jorvikwatt.co.uk instead.
     Example after deployment: "https://jorvikwatt-enquiry.<your-subdomain>.workers.dev/enquiry"
     or "https://jorvikwatt.co.uk/api/enquiry" if a route is used. */
  enquiryEndpoint: "https://jorvikwatt-enquiry.jorvikwatt.workers.dev/enquiry",

  /* TURNSTILE (optional): the public Turnstile site key. Leave empty to disable.
     Turnstile is only enforced by the Worker when its TURNSTILE_SECRET is set.
     Note: loading Turnstile loads a script from Cloudflare (challenges.cloudflare.com). */
  turnstileSiteKey: "0x4AAAAAAHKxc22Ic0ol6EDw"
};
