const TRACKERS = new Set(["fbclid", "gclid", "dclid", "msclkid", "mc_cid", "mc_eid", "igshid"]);
const MAX_LENGTH = 2000;

/**
 * Turns a link into the one form used as its identity everywhere.
 * Same rules as the Android app's Urls.kt and extension/lib.js; shared/url-cases.json tests them.
 */
export function canonical(raw) {
  let parsed;
  try { parsed = new URL(raw.trim()); } catch { return null; }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  const [noFragment, ...rest] = parsed.href.split("#");
  const fragment = rest.join("#");
  const mark = noFragment.indexOf("?");
  const path = mark < 0 ? noFragment : noFragment.slice(0, mark);
  const query = (mark < 0 ? "" : noFragment.slice(mark + 1)).split("&").filter((part) => {
    const name = part.split("=")[0].toLowerCase();
    return part && !name.startsWith("utm_") && !TRACKERS.has(name);
  }).join("&");
  const result = path + (query && `?${query}`) + (/^[/!]/.test(fragment) ? `#${fragment}` : "");
  return result.length <= MAX_LENGTH ? result : null;
}

/** As canonical(), but also accepts a typed address without https://. */
export function fromInput(text) {
  const typed = text.trim();
  return canonical(typed) ?? (/^[^\s/:]+\.[^\s]+$/.test(typed) ? canonical(`https://${typed}`) : null);
}

export const site = (url) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } };

/** Ignores case and accents, so "arbol" finds "Árbol". Same as Search.fold in the Android app. */
export const fold = (text) => text.normalize("NFD").replace(/\p{Mn}+/gu, "").toLowerCase();
