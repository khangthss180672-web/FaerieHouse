// Validation for data loaded from the Faerie news/members API (NEXT_PUBLIC_FAERIE_API_URL).
// The API is a separate service, so its responses are untrusted input: each loader keeps only the
// fields the site renders, coerced to the expected types. A malformed record can then no longer
// crash rendering (React throws on an object rendered as text). URLs are vetted later, where they
// are used, by safe-url.js.
// Plain ESM with JSDoc types so node:test can import it directly.

const MEMBER_GROUPS = ["Mentor", "Supporter", "Leadership", "Member"];
const MAX_MEMBERS = 500;
const MAX_NEWS = 200;
const MAX_IMAGES = 60;
const MAX_BLOCKS = 100;
const MAX_RUNS = 200;

/** @param {unknown} value @returns {value is Record<string, unknown>} */
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
/** @param {unknown} value @returns {string | undefined} */
const optionalText = (value) => (typeof value === "string" ? value : undefined);
/**
 * Day and month only ("DD/MM"), and only when the API sends a `birthday` field, which it does for
 * members who agreed to show it. A full birth date (`birthDate`, with the year) is never kept (FH-12).
 * @param {unknown} value @returns {string | undefined}
 */
const birthdayText = (value) => {
  const match = typeof value === "string" ? /^(\d{2})[/-](\d{2})$/.exec(value.trim()) : null;
  if (!match) return undefined;
  const day = Number(match[1]), month = Number(match[2]);
  return day >= 1 && day <= 31 && month >= 1 && month <= 12 ? `${match[1]}/${match[2]}` : undefined;
};
/** @param {unknown} value @returns {string[]} */
const textList = (value, max = MAX_IMAGES) => (Array.isArray(value) ? value.filter((item) => typeof item === "string" && item.trim()).slice(0, max) : []);

/**
 * @typedef {{ title: string; url: string }} Certificate
 * @typedef {{
 *   name: string; fullName?: string; title: string; group: "Mentor" | "Supporter" | "Leadership" | "Member";
 *   photo?: string; facebookUrl?: string; introduction?: string; birthday?: string; interests?: string;
 *   message?: string; cohort?: string; certificates?: Certificate[];
 * }} ApiMember
 * @typedef {{ text: string; bold?: boolean; italic?: boolean; underline?: boolean; size?: number }} TextRun
 * @typedef {{
 *   id?: string; body?: string; bodyBlocks?: { runs: TextRun[] }[]; date: string; year: string; title: string;
 *   description: string; tag: string; location: string; tone: string; images: string[];
 * }} ApiNews
 * @typedef {{ enabled: boolean; title: string; description: string; image: string; facebookUrl: string }} ApiPopup
 */

/**
 * The members list, or null when the payload is not a usable roster (the bundled roster then stays).
 * All-or-nothing: one record without a name, title or known group rejects the whole response.
 * @param {unknown} payload @returns {ApiMember[] | null}
 */
export function parseMembers(payload) {
  const list = isRecord(payload) ? payload.members : undefined;
  if (!Array.isArray(list) || list.length > MAX_MEMBERS) return null;
  const members = [];
  for (const item of list) {
    if (!isRecord(item) || typeof item.name !== "string" || !item.name.trim() || typeof item.title !== "string" ||
        typeof item.group !== "string" || !MEMBER_GROUPS.includes(item.group)) return null;
    const certificates = Array.isArray(item.certificates)
      ? item.certificates.filter((cert) => isRecord(cert) && typeof cert.title === "string" && typeof cert.url === "string")
        .slice(0, 20).map((cert) => ({ title: String(cert.title), url: String(cert.url) }))
      : undefined;
    members.push({
      name: item.name, title: item.title, group: /** @type {ApiMember["group"]} */ (item.group),
      fullName: optionalText(item.fullName), photo: optionalText(item.photo), facebookUrl: optionalText(item.facebookUrl),
      introduction: optionalText(item.introduction), birthday: birthdayText(item.birthday), interests: optionalText(item.interests),
      message: optionalText(item.message), cohort: typeof item.cohort === "number" ? String(item.cohort) : optionalText(item.cohort),
      certificates,
    });
  }
  return members;
}

/** @param {unknown} blocks @returns {{ runs: TextRun[] }[] | undefined} */
function parseBlocks(blocks) {
  if (!Array.isArray(blocks)) return undefined;
  return blocks.slice(0, MAX_BLOCKS).filter(isRecord).map((block) => ({
    runs: (Array.isArray(block.runs) ? block.runs : []).slice(0, MAX_RUNS).filter((run) => isRecord(run) && typeof run.text === "string")
      .map((run) => ({
        text: String(run.text), bold: run.bold === true, italic: run.italic === true, underline: run.underline === true,
        size: Number.isInteger(run.size) && Number(run.size) >= 1 && Number(run.size) <= 7 ? Number(run.size) : undefined,
      })),
  })).filter((block) => block.runs.some((run) => run.text.trim()));
}

/**
 * The news list, or null when the payload is not usable (the bundled stories then stay).
 * Records need a date, a title, a description (strings) and an images array; anything else is coerced.
 * @param {unknown} payload @returns {ApiNews[] | null}
 */
export function parseNews(payload) {
  const list = isRecord(payload) ? payload.news : undefined;
  if (!Array.isArray(list)) return null;
  const news = [];
  for (const item of list.slice(0, MAX_NEWS)) {
    if (!isRecord(item) || typeof item.date !== "string" || typeof item.title !== "string" ||
        typeof item.description !== "string" || !Array.isArray(item.images)) return null;
    const year = typeof item.year === "number" ? String(item.year) : optionalText(item.year);
    news.push({
      id: optionalText(item.id), body: optionalText(item.body), bodyBlocks: parseBlocks(item.bodyBlocks),
      date: item.date, year: year && /^\d{4}$/.test(year) ? year : "2026", title: item.title, description: item.description,
      tag: optionalText(item.tag) ?? "", location: optionalText(item.location) ?? "", tone: optionalText(item.tone) ?? "mint",
      images: textList(item.images),
    });
  }
  return news;
}

/** The promotion popup settings, or null. @param {unknown} payload @returns {ApiPopup | null} */
export function parsePopup(payload) {
  const popup = isRecord(payload) ? payload.popup : undefined;
  if (!isRecord(popup) || typeof popup.enabled !== "boolean") return null;
  const { title, description, image, facebookUrl } = popup;
  if (![title, description, image, facebookUrl].every((value) => typeof value === "string")) return null;
  return { enabled: popup.enabled, title: String(title), description: String(description), image: String(image), facebookUrl: String(facebookUrl) };
}
