// vinext 1.x Worker bundles import "cloudflare:workers" (for tracing). Node cannot load that scheme,
// so the rendered-HTML tests resolve it to a stub, as vinext's own build-time prerender does
// (vinext/dist/build/prerender-cloudflare-loader.js): no tracing, and no Worker bindings.
import { register } from "node:module";

const stub = `
  export const tracing = undefined;
  const unavailable = () => { throw new Error("Cloudflare bindings are unavailable in unit tests."); };
  const inaccessible = new Proxy({}, { get: unavailable, has: unavailable, ownKeys: unavailable, getOwnPropertyDescriptor: unavailable });
  export const env = inaccessible;
  export const exports = inaccessible;
  export const cache = inaccessible;
  export class WorkerEntrypoint { constructor() { unavailable(); } }
  export class DurableObject { constructor() { unavailable(); } }
  export class RpcTarget { constructor() { unavailable(); } }
  export function waitUntil() { unavailable(); }
`;

register(`data:text/javascript,${encodeURIComponent(`
  export async function resolve(specifier, context, nextResolve) {
    if (specifier === "cloudflare:workers") return { shortCircuit: true, url: ${JSON.stringify(`data:text/javascript,${encodeURIComponent(stub)}`)} };
    return nextResolve(specifier, context);
  }
`)}`);
