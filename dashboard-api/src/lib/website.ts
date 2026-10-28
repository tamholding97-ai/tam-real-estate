import { env } from "@/config/env";

// The public website (tam.com.qa): it shows what the dashboard edits (listings for now).

/** A photo's address as the dashboard can open it: the website's own photos (/img/...) are on its address. */
export function websiteAsset(src: string) {
  return src.startsWith("/") ? `${env().WEBSITE_URL.replace(/\/$/, "")}${src}` : src;
}

/** The address of a page on the website, e.g. /property/vb26. */
export const websitePage = (path: string) => `${env().WEBSITE_URL.replace(/\/$/, "")}${path}`;

/**
 * Tells the website that `tags` changed (e.g. "listings"), so its next visitor gets the new version.
 * Never throws: without REVALIDATE_SECRET, or if the website can't be reached, it refreshes on its own
 * within a minute.
 */
export async function refreshWebsite(tags: string[]) {
  const secret = env().REVALIDATE_SECRET;
  if (!secret) return;
  try {
    const res = await fetch(websitePage("/api/revalidate"), {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Revalidate-Secret": secret },
      body: JSON.stringify({ tags }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error(`[website] refresh answered ${res.status}`);
  } catch (error) {
    console.error("[website] refresh failed:", (error as Error).message);
  }
}
