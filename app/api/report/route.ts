import Anthropic from "@anthropic-ai/sdk";
import { runPasteReport, runSearchReport, UserFacingError } from "@/lib/engine";
import { cacheReport, getCachedReport } from "@/lib/cache";
import { takeReport } from "@/lib/ratelimit";
import type { StreamEvent } from "@/lib/schema";

export const maxDuration = 300;

const MAX_FEEDBACK_CHARS = 60_000;

function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

function badRequest(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

export async function POST(req: Request) {
  let body: { mode?: string; product?: string; focus?: string; feedback?: string };
  try {
    body = await req.json();
  } catch {
    return badRequest("Invalid request.");
  }

  const mode = body.mode === "paste" ? "paste" : "search";
  const product = (body.product ?? "").trim().slice(0, 80);
  const focus = (body.focus ?? "").trim().slice(0, 80) || undefined;
  const feedback = (body.feedback ?? "").trim();

  if (!product) return badRequest("Enter a product name.");
  if (mode === "paste" && !feedback) return badRequest("Paste some feedback first.");
  if (feedback.length > MAX_FEEDBACK_CHARS) return badRequest("That's too much feedback at once. Paste up to about 60,000 characters.");

  const encoder = new TextEncoder();
  const line = (event: StreamEvent) => encoder.encode(JSON.stringify(event) + "\n");
  const headers = { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" };

  // A recent report on the same product is served free and doesn't use up the visitor's allowance.
  if (mode === "search") {
    const cached = await getCachedReport(product, focus);
    if (cached) {
      const body = new ReadableStream({
        start(controller) {
          controller.enqueue(line({ type: "status", message: `Found a report on ${cached.report.product} from ${cached.generatedAt}` }));
          controller.enqueue(line(cached));
          controller.close();
        },
      });
      return new Response(body, { headers });
    }
  }

  const limit = await takeReport(clientIp(req));
  if (!limit.ok) return badRequest(limit.reason, 429);

  const stream = new ReadableStream({
    async start(controller) {
      const emit = (event: StreamEvent) => controller.enqueue(line(event));
      try {
        if (mode === "paste") await runPasteReport(product, feedback, emit);
        else await cacheReport(product, focus, await runSearchReport(product, focus, emit));
      } catch (err) {
        let message = "Something went wrong while building the report. Please try again.";
        if (err instanceof UserFacingError) message = err.message;
        else if (err instanceof Anthropic.RateLimitError) message = "The AI service is busy right now. Try again in a minute.";
        else if (err instanceof Anthropic.APIError && err.status === 529) message = "The AI service is overloaded. Try again in a minute.";
        console.error("report failed", err);
        emit({ type: "error", message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers });
}
