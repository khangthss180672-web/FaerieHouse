// URL checks for values that come from the news/members API (an external trust boundary).
// React escapes text, but it does not vet URLs: every href/src built from API data goes through here.
// Plain ESM with JSDoc types, like campus-routing.js, so the node:test suites can load it directly.

const FACEBOOK_HOSTS = /^(?:(?:[a-z0-9-]+\.)*facebook\.com|fb\.com|fb\.me)$/;

/** @param {unknown} value @returns {URL | null} */
function parseAbsolute(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try { return new URL(value.trim()); } catch { return null; }
}

/** An https link to Facebook, or null. @param {unknown} value @returns {string | null} */
export function facebookUrl(value) {
  const url = parseAbsolute(value);
  return url && url.protocol === "https:" && !url.username && !url.password && FACEBOOK_HOSTS.test(url.hostname.toLowerCase()) ? url.href : null;
}

/** Any https link (certificates), or null. Rejects javascript:, data:, http: and credentials in the URL. @param {unknown} value @returns {string | null} */
export function httpsUrl(value) {
  const url = parseAbsolute(value);
  return url && url.protocol === "https:" && !url.username && !url.password ? url.href : null;
}

/**
 * An image source safe to put in src: an https URL, a root-relative path, or a relative path
 * inside the site (prefixed with ../ on the /quy-nhon/ page). Anything else returns "".
 * Rejects other schemes (javascript:, data:, http:), protocol-relative //host URLs and backslashes.
 * @param {unknown} src @param {boolean} [nested] true on pages one folder deep (/quy-nhon/)
 * @returns {string}
 */
export function assetUrl(src, nested = false) {
  if (typeof src !== "string") return "";
  const value = src.trim();
  if (!value || value.includes("\\") || value.startsWith("//")) return "";
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return httpsUrl(value) ?? "";
  if (value.startsWith("/")) return value;
  return nested && !value.startsWith("..") ? `../${value}` : value;
}
