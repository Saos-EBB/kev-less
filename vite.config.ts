import { defineConfig, type Connect } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
import { execSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fetchContributions } from "./api/_contributions.ts";
import { fetchHours } from "./api/_hours.ts";
import { buildTree, listHtml, sanitize } from "./pages/me/journey-tree/data.ts";
import { fillHoloHtml } from "./pages/me/holo-markup.ts";

const root = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// Every page lives in its own folder under pages/ (index.html + its own code).
// URL name -> folder. The build writes each page back to <URL name>.html in
// dist/ (see "page-urls" below), so the live URLs never depend on the folders.
const PAGES: Record<string, string> = {
  me: "pages/me", // the new page, until it replaces the start page
  mockup: "pages/mockup", // /me with the living background, to compare
  legacy: "pages/legacy", // list of the old versions
  lessAdhd: "pages/lessAdhd",
  adhdActivated: "pages/adhdActivated",
  links: "pages/links",
  "ct-look": "pages/ct-look",
  saos: "pages/saos",
  notHosted: "pages/notHosted",
  impressum: "pages/legal/impressum",
  datenschutz: "pages/legal/datenschutz",
  // labs to experiment on, not linked from anywhere
  adhdLab: "pages/labs/adhdLab",
  lessLab: "pages/labs/lessLab",
  tryout: "pages/labs/tryout",
  // separate React app, served at /yourbrand/
  "yourbrand/index": "pages/yourbrand",
};

// dev serves the sources (pages/<folder>/index.html), preview the build (dist/<name>.html)
const siteRoutes = (built: boolean): Connect.NextHandleFunction => (req, res, next) => {
  const [path, query = ""] = (req.url ?? "/").split(/(?=[?#])/);
  // the new page lives at /me until it replaces the start page (then: drop "/" here and in vercel.json)
  if (path === "/" || path === "/agressiveIntro") {
    res.statusCode = 302;
    res.setHeader("location", "/adhdActivated");
    res.end();
    return;
  }
  // same rewrites as vercel.json: sub-paths of these pages load the page itself
  let name = path.replace(/^\//, "").replace(/\.html$/, "").replace(/\/$/, "");
  const sub = /^(adhdActivated|adhdLab)\/.+/.exec(name);
  if (sub) name = sub[1];
  if (name === "yourbrand") name = "yourbrand/index";
  if (PAGES[name]) req.url = built ? `/${name}.html${query}` : `/${PAGES[name]}/index.html${query}`;
  next();
};

// No client-side router: every page is its own Rollup entry (full reload).
export default defineConfig({
  // Tailwind only matters for the YourBrand sub-app (yourbrand/), whose
  // stylesheet is the only one importing it.
  plugins: [
    tailwindcss(),
    // The same routes as vercel.json, for `npm run dev` and `npm run preview`.
    {
      name: "site-routes",
      configureServer: (server) => { server.middlewares.use(siteRoutes(false)); },
      configurePreviewServer: (server) => { server.middlewares.use(siteRoutes(true)); },
    },
    // /mockup runs /me's code over a different background, so it needs /me's
    // header, sections and footer too: its placeholder comment gets them from
    // pages/me/index.html (one copy of the markup and texts).
    {
      name: "mockup-markup",
      transformIndexHtml: {
        order: "pre",
        handler(html, ctx) {
          if (!ctx.filename.replace(/\\/g, "/").endsWith("pages/mockup/index.html")) return html;
          const me = readFileSync(root("pages/me/index.html"), "utf8").match(/<header class="me-bar me-bar--top">[\s\S]*?<\/footer>/)![0];
          return html.replace("<!-- me-markup -->", () => me);
        },
      },
    },
    // The journey tree of /me (pages/me/journey-tree/): data/journey/history.json,
    // sanitized (only what may be shown, see data.ts), as "virtual:journey";
    // and the same tree as a nested list where index.html says
    // <!-- journey-tree --> (levels 1 + 2, German), so it reads without JS.
    // Runs after "mockup-markup", so /mockup's copy of /me gets the list too.
    // [KEVIN: …] placeholders stay in dev only (marked there), the build drops them.
    (() => {
      const HISTORY = root("data/journey/history.json");
      let dev = true;
      const journey = (keepPlaceholders: boolean) => sanitize(JSON.parse(readFileSync(HISTORY, "utf8")), { keepPlaceholders });
      return {
        name: "journey-tree",
        configResolved(config: { command: string }) { dev = config.command === "serve"; },
        resolveId: (id: string) => (id === "virtual:journey" ? "\0virtual:journey" : null),
        load(this: { addWatchFile(f: string): void }, id: string) {
          if (id !== "\0virtual:journey") return null;
          this.addWatchFile(HISTORY);
          return `export default ${JSON.stringify(journey(dev))};`;
        },
        transformIndexHtml: {
          order: "pre" as const,
          handler(html: string) {
            if (!html.includes("<!-- journey-tree -->")) return html;
            const tree = buildTree(journey(false).knoten, { level: 2 });
            return html.replace("<!-- journey-tree -->", () => `<ul class="jtree-list">${listHtml(tree, "de")}</ul>`);
          },
        },
      };
    })(),
    // /me (and /mockup's copy of it): the kanji holograms written straight
    // into the HTML (pages/me/holo-markup.ts), so the hero's 我, the page's
    // largest paint, shows with the first paint and the hero doesn't jump
    // when the JS fills it in. In the build, the fonts of the first screen
    // get a preload: the body and headline fonts (Latin) and the Noto Sans JP
    // subset holding 我, so the text doesn't reflow when they swap in.
    {
      name: "holo-markup",
      transformIndexHtml: {
        order: "post",
        handler(html, ctx) {
          const file = ctx.filename.replace(/\\/g, "/");
          if (!/pages\/(me|mockup)\/index\.html$/.test(file)) return html;
          html = fillHoloHtml(html);
          if (!ctx.bundle) return html;
          const fonts = [/^assets\/jetbrains-mono-latin-wght-normal-[\w-]+\.woff2$/, /^assets\/dela-gothic-one-latin-400-normal-[\w-]+\.woff2$/, /^assets\/noto-sans-jp-101-700-normal-[\w-]+\.woff2$/];
          const names = Object.keys(ctx.bundle);
          const tags = fonts.map((re) => names.find((n) => re.test(n))).filter(Boolean)
            .map((n) => `<link rel="preload" href="/${n}" as="font" type="font/woff2" crossorigin>`);
          return html.replace("</title>", () => `</title>\n    ${tags.join("\n    ")}`);
        },
      },
    },
    // /me's stylesheet blocks the first paint, and fontsource declares ~120
    // unicode-range faces each for Dela Gothic One and Noto Sans JP (the CJK
    // subsets, ~200 KB of CSS). The page only ever shows the handful of
    // kanji in its own sources (markup, texts de/en, the journey data), so
    // the build keeps only the faces of those two fonts whose range holds a
    // character from there (Latin always). Nothing renders differently: a
    // face whose characters never appear is never downloaded anyway.
    {
      name: "me-font-faces",
      apply: "build",
      // on base.css itself (which @imports tokens.css), after Vite's CSS step inlined fontsource's
      // stylesheets: the file hash then covers the trimmed result
      transform(code, id) {
        if (!/pages\/me\/base\.css$/.test(id.replace(/\\/g, "/").split("?")[0])) return null;
        const files: string[] = [];
        const walk = (dir: string) => readdirSync(dir, { withFileTypes: true }).forEach((e) => {
          const f = join(dir, e.name);
          if (e.isDirectory()) walk(f);
          else if (/\.(ts|html|css|json|md)$/.test(e.name)) files.push(f);
        });
        ["pages/me", "pages/mockup"].forEach((d) => walk(root(d)));
        files.push(root("data/journey/history.json"));
        let text = files.map((f) => readFileSync(f, "utf8")).join("");
        try { text += execSync("git log -n 10 --no-merges --format=%s", { encoding: "utf8" }); } catch { /* no git */ }
        const used = new Set([...text].map((c) => c.codePointAt(0)!));
        for (let c = 0x20; c < 0x250; c++) used.add(c); // Latin, Latin-1, Latin Extended A/B
        const hit = (range: string) => range.split(",").some((r) => {
          const [a, b] = r.trim().replace(/^U\+/i, "").split("-");
          if (a.includes("?")) return true; // wildcard ranges: keep
          const lo = parseInt(a, 16), hi = b ? parseInt(b, 16) : lo;
          for (const c of used) if (c >= lo && c <= hi) return true;
          return false;
        });
        const out = code.replace(/@font-face\s*\{[^}]*\}/g, (face) => {
          if (!/font-family:\s*["']?(Dela Gothic One|Noto Sans JP)/.test(face)) return face;
          const range = /unicode-range:([^;}]+)/.exec(face);
          return !range || hit(range[1]) ? face : "";
        });
        return { code: out, map: null };
      },
    },
    // The contact section of the new page (pages/me/contact.ts) shows this repo's
    // real history: the last commits, read once per build. HTML in subjects is escaped.
    // Vercel builds from `git clone --depth=10`, so 10 is what's there; with
    // merges in those 10 levels the log simply shows a line or two less.
    // The time is formatted here, in Vienna time, whatever the build machine's zone.
    {
      name: "git-log",
      resolveId: (id) => (id === "virtual:git-log" ? "\0virtual:git-log" : null),
      load(id) {
        if (id !== "\0virtual:git-log") return null;
        let out = "";
        try { out = execSync("git log -n 10 --no-merges --format=%h%x09%cI%x09%s", { encoding: "utf8" }); } catch { /* no git: empty log */ }
        const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
        // dd.mm.yyyy HH:MM, put together from the parts so no locale punctuation sneaks in
        const fmt = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Europe/Vienna", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
        });
        const when = (iso: string) => {
          const p = Object.fromEntries(fmt.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
          return `${p.day}.${p.month}.${p.year} ${p.hour}:${p.minute}`;
        };
        const commits = out.trim().split("\n").filter(Boolean).map((l) => {
          const [hash, iso, ...rest] = l.split("\t");
          return { hash, when: when(iso), subject: esc(rest.join("\t")) };
        });
        return `export default ${JSON.stringify(commits)};`;
      },
    },
    // Vite writes dist/pages/<folder>/index.html; move each page to the URL
    // name it always had (dist/me.html, dist/yourbrand/index.html, …).
    {
      name: "page-urls",
      apply: "build",
      writeBundle(options) {
        const out = options.dir ?? root("dist");
        for (const [name, dir] of Object.entries(PAGES)) {
          const to = join(out, `${name}.html`);
          mkdirSync(dirname(to), { recursive: true });
          renameSync(join(out, dir, "index.html"), to);
        }
        rmSync(join(out, "pages"), { recursive: true, force: true });
      },
    },
    // `npm run dev` has no Vercel functions — serve /api/contributions
    // from the same code the Vercel route uses (api/contributions.ts).
    {
      name: "dev-api-contributions",
      configureServer(server) {
        server.middlewares.use("/api/contributions", async (_req, res) => {
          const data = await fetchContributions().catch(() => null);
          res.statusCode = data ? 200 : 502;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify(data));
        });
        server.middlewares.use("/api/hours", async (_req, res) => {
          const data = await fetchHours().catch(() => null);
          res.statusCode = data ? 200 : 502;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify(data));
        });
      },
    },
  ],
  resolve: {
    // b2b-cv's import paths ("@/lib/..."), pointing at the copied sources.
    alias: { "@": root("pages/yourbrand/src") },
  },
  oxc: {
    jsx: { runtime: "automatic" },
  },
  build: {
    // fonts always as files, never inlined into the CSS: fontsource's ~250
    // small unicode-range subsets would otherwise land in the render-blocking
    // stylesheet as base64 (~100 KB gzip on /me), although a page only ever
    // downloads the few subsets it uses
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
    rollupOptions: {
      // React's "use client" markers (b2b-cv sources, lucide-react) mean
      // nothing outside Next.js — dropping them is expected.
      onwarn(warning, warn) {
        if (warning.code === "MODULE_LEVEL_DIRECTIVE") return;
        warn(warning);
      },
      input: Object.fromEntries(
        Object.entries(PAGES).map(([name, dir]) => [name.replace("/index", ""), root(`${dir}/index.html`)]),
      ),
      // the saos page's skull variant imports the lessAdhd page's main.ts too, so main's
      // modules are shared between two entries. By default Rolldown then
      // parks its runtime helpers in the yourbrand entry chunk and main
      // imports them from there — which boots the YourBrand React app on
      // the main page (React error #299). "strict" keeps entry chunks to
      // their own exports, so shared helpers get a chunk of their own.
      preserveEntrySignatures: "strict",
    },
  },
});
