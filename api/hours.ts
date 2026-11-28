// GET /api/hours — Kevin's commits per hour of day as JSON (api/_hours.ts),
// for the "when I commit" chart. Server-side for the same reason as
// api/contributions.ts: the visitor's browser only ever talks to kev.dev.

import { fetchHours } from "./_hours.js";

export async function GET(): Promise<Response> {
  const data = await fetchHours().catch(() => null);
  if (!data) return new Response("Hours unavailable", { status: 502 });
  return Response.json(data, {
    headers: { "cache-control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
