import { cache } from "react";
import { texts } from "./text";

// Server side only. What the website shows besides the properties (sections, list items, articles,
// drop-down lists, documents) comes from the Website API, edited in the dashboard. The pages keep a copy
// for a minute; the dashboard asks for a fresh one at once after a change (POST /api/revalidate).

export const CONTENT_TAGS = ["site", "articles", "lists", "documents"];

const API = (process.env.API_INTERNAL_URL || process.env.WEBSITE_API_URL || "http://127.0.0.1:4100").replace(/\/$/, "");

/**
 * { sections, items, articles, lists, documents }, or null while the site is being built without the API
 * (the pages then show the built-in copy and fill in within a minute). Later a failed fetch throws, so
 * the last good copy stays.
 */
export const getContent = cache(async () => {
  try {
    const res = await fetch(`${API}/api/v1/website/content`, { next: { revalidate: 60, tags: CONTENT_TAGS } });
    const body = await res.json();
    if (!res.ok || !body.success) throw new Error(body.message || `status ${res.status}`);
    return body.data;
  } catch (error) {
    if (process.env.NEXT_PHASE === "phase-production-build") {
      console.warn(`[content] the Website API wasn't reachable during the build (${error.message}); the built-in copy shows until it is`);
      return null;
    }
    throw new Error(`Couldn't load the website content: ${error.message}`);
  }
});

/** The texts for a language with the dashboard's content (server components) */
export async function getTexts(locale) {
  return texts(locale, await getContent());
}
