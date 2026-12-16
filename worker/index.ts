/**
 * Worker entry used by the vinext build (vite.config.ts) and by `vinext dev`/`start`.
 * Production is a static export (dist/client), so this file is not deployed; it renders the app
 * at build time and for the server-render tests.
 *
 * The starter's /_vinext/image optimizer route was removed: the site does not use next/image and
 * no IMAGES binding is configured, so that endpoint could only fail.
 */
import handler from "vinext/server/app-router-entry";

interface Env {
  /** Static asset binding provided by the Cloudflare runtime. */
  ASSETS: { fetch(request: Request): Promise<Response> };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

const worker = {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return handler.fetch(request, env, ctx);
  },
};

export default worker;
