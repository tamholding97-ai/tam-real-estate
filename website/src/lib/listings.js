// Server side only. The properties on the website come from the Website API (edited in the dashboard: Website ->
// Properties). The pages keep a copy for a minute; the dashboard asks for a fresh one at once after
// a change (POST /api/revalidate with the "listings" tag).

export const LISTINGS_TAG = "listings";

// The server reaches the API directly (on the VPS it's on the same machine)
const API = (process.env.API_INTERNAL_URL || process.env.WEBSITE_API_URL || "http://127.0.0.1:4100").replace(/\/$/, "");

/**
 * All visible listings, in "Recommended" order: { id, name: { en, ar }, photos: [{ src, thumb }], … }.
 * While the site is being built the API may not be running yet: the pages then start without
 * properties and fill in within a minute. Later a failed fetch throws, so the last good copy stays.
 */
export async function getListings() {
  try {
    const res = await fetch(`${API}/api/v1/website/listings`, {
      next: { revalidate: 60, tags: [LISTINGS_TAG] },
    });
    const body = await res.json();
    if (!res.ok || !body.success) throw new Error(body.message || `status ${res.status}`);
    return body.data;
  } catch (error) {
    if (process.env.NEXT_PHASE === "phase-production-build") {
      console.warn(`[listings] the Website API wasn't reachable during the build (${error.message}); properties fill in once it is`);
      return [];
    }
    throw new Error(`Couldn't load the properties: ${error.message}`);
  }
}

export async function getListing(id) {
  return (await getListings()).find((l) => l.id === id) ?? null;
}
