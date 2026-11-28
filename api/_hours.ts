// Reads "when do I commit" off the chart Kevin's GitHub profile README shows
// (Saos-EBB/Saos-EBB, branch output, hours.svg — redrawn every hour by its
// own hours.py). Every bar carries its count as a <title> ("21:00 · 294
// commits"), so the 24 numbers come straight out of the SVG. No token. If the
// chart's markup changes this returns null and the page hides the block.
// Shared by the Vercel route (api/hours.ts) and the dev server middleware in
// vite.config.ts. The leading _ keeps Vercel from turning this into a route.

import { GITHUB_USER } from "./_contributions.js";

export type CommitHours = { hours: number[]; total: number; peak: number; span: string };

export async function fetchHours(user = GITHUB_USER): Promise<CommitHours | null> {
  const res = await fetch(`https://raw.githubusercontent.com/${user}/${user}/output/hours.svg`, {
    headers: { "user-agent": "kev.dev commit hours" },
  });
  if (!res.ok) return null;
  return parseHours(await res.text());
}

export function parseHours(svg: string): CommitHours | null {
  const hours = Array<number>(24).fill(0);
  let found = 0;
  for (const m of svg.matchAll(/<title>(\d{1,2}):00\s*·\s*([\d,.]+)\s+commits?<\/title>/g)) {
    hours[Number(m[1])] = Number(m[2].replace(/[,.]/g, ""));
    found++;
  }
  if (found < 20) return null;
  const total = hours.reduce((a, b) => a + b, 0);
  // "commits by hour · last 6 months · Europe/Vienna" → "last 6 months"
  const span = svg.match(/commits by hour · ([^·<]+) ·/)?.[1]?.trim() ?? "";
  return { hours, total, peak: hours.indexOf(Math.max(...hours)), span };
}
