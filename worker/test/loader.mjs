// Test-only loader: stubs the Workers-only "cloudflare:email" module.
export async function resolve(specifier, context, next) {
  if (specifier === "cloudflare:email") return { url: "mock:cloudflare-email", shortCircuit: true };
  return next(specifier, context);
}
export async function load(url, context, next) {
  if (url === "mock:cloudflare-email") {
    return { format: "module", shortCircuit: true, source: "export class EmailMessage { constructor(from, to, raw) { this.from = from; this.to = to; this.raw = raw; } }" };
  }
  return next(url, context);
}
