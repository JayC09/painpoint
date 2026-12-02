import { createClient } from "redis";

export const PER_VISITOR_DAILY = 3;
export const SITE_DAILY = 40; // hard cap across all visitors, protects the API bill

const makeClient = () => createClient({ url: process.env.REDIS_URL });
type RedisClient = ReturnType<typeof makeClient>;
let clientPromise: Promise<RedisClient> | null = null;

export function getClient(): Promise<RedisClient> {
  if (!process.env.REDIS_URL) throw new Error("REDIS_URL is not set");
  if (!clientPromise) {
    const client = makeClient();
    client.on("error", () => {
      clientPromise = null;
    });
    clientPromise = client.connect().then(() => client);
  }
  return clientPromise;
}

export type LimitResult = { ok: true; remaining: number } | { ok: false; reason: string };

/**
 * Counts one report against the visitor's and the site's daily allowance.
 * Fails closed: if Redis can't be reached, no report runs (so no surprise bill).
 */
export async function takeReport(ip: string): Promise<LimitResult> {
  const day = new Date().toISOString().slice(0, 10);
  const visitorKey = `rl:ip:${ip}:${day}`;
  const siteKey = `rl:site:${day}`;
  try {
    const redis = await getClient();
    const results = await redis
      .multi()
      .incr(visitorKey)
      .expire(visitorKey, 60 * 60 * 26)
      .incr(siteKey)
      .expire(siteKey, 60 * 60 * 26)
      .exec();
    const visitor = Number(results[0]);
    const site = Number(results[2]);

    if (site > SITE_DAILY) {
      return { ok: false, reason: "PainPoint has hit its daily report limit. Try again tomorrow, or browse the sample report." };
    }
    if (visitor > PER_VISITOR_DAILY) {
      return { ok: false, reason: `You've used your ${PER_VISITOR_DAILY} free reports for today. Come back tomorrow.` };
    }
    return { ok: true, remaining: PER_VISITOR_DAILY - visitor };
  } catch {
    return { ok: false, reason: "Reports are temporarily unavailable. Please try again in a few minutes." };
  }
}
