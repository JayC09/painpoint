import { getClient } from "./ratelimit";
import type { ReportEvent } from "./schema";

const TTL_SECONDS = 60 * 60 * 24 * 7; // public feedback doesn't change fast; a week-old report is still useful

function key(product: string, focus?: string) {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return `report:v1:${norm(product)}|${norm(focus ?? "")}`;
}

/** Only web-research reports are cached. Pasted feedback may be private and is never stored. */
export async function getCachedReport(product: string, focus?: string): Promise<ReportEvent | null> {
  try {
    const raw = await (await getClient()).get(key(product, focus));
    return raw ? { ...(JSON.parse(raw) as ReportEvent), cached: true } : null;
  } catch {
    return null;
  }
}

export async function cacheReport(product: string, focus: string | undefined, event: ReportEvent) {
  try {
    await (await getClient()).set(key(product, focus), JSON.stringify(event), { EX: TTL_SECONDS });
  } catch {
    // A failed cache write only means the next visitor pays for a fresh report.
  }
}
