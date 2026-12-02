# kev-less – lessAdhd

Kevin Schaberls Portfolio „lessAdhd“: ein einziger Scroll-Ablauf mit Projekten, Über mich und Kontakt, in TypeScript ohne Frontend-Framework gebaut.

Live: https://kev-less.vercel.app/lessAdhd

| Route | Was |
|---|---|
| `/lessAdhd` | die Seite |
| `/lessAdhd#projects` | springt direkt zu den Projekten |
| `/lessAdhd#eng/…` | ausgeblendet: der alte Hash wird still entfernt, man landet auf der Seite |
| `/lessAdhd#impressum`, `#datenschutz` | Rechtliches als Overlay |
| `/lessLab` | Experimentier-Kopie der Seite, nirgends verlinkt |
| `/` | leitet auf `/lessAdhd` weiter |
| `/graph/yourbrand`, `/graph/tschobbo`, `/graph/kevdev` | alte Graph-Seiten, leiten dauerhaft auf `/lessAdhd#projects` weiter |
| `/api/contributions`, `/api/hours` | Vercel-Funktionen (siehe unten) |

## Die Idee

Aus der Seitenübersicht auf [kev-me.vercel.app/links](https://kev-me.vercel.app/links):

> Meine Hauptseite: ein einziger Scroll-Ablauf mit Projekten, Über mich und Kontakt, ohne Frontend-Framework in TypeScript gebaut.
>
> Die Seite soll selbst zeigen, was ich kann, statt es nur zu behaupten. Wer tiefer will, öffnet bei den großen Projekten Graph und Code.

Auf der Legacy-Seite steht sie als „die ruhigere Variante“ neben der lauten `adhdActivated`. Die Commit-Geschichte zeigt den Weg: angefangen im September 2026 als kev.dev-Portfolio mit Aufzugsfahrt und Projekt-Wand, später Startseite, dann auf `/lessAdhd` verschoben, als `adhdActivated` Startseite wurde. Die frühere eigenständige Engineering-Präsentation („jede Folie nennt ihre Quelle“) ist als Overlay in diese Seite gewandert.

## Die Technik dahinter

**Stack:** Vite 8 + TypeScript 6, kein Framework, kein virtuelles DOM. GSAP (ScrollTrigger) und Lenis für Scroll, Canvas 2D für Hero, Renderer und Partikel, MediaPipe Tasks Vision (WASM) für das Freistellen von Fotos. Gehostet auf Vercel.

**Aufbau ohne Framework.** `pages/lessAdhd/main.ts` baut die Seite aus einem großen Template-String in `#app` und ruft dann die `init*`/`mount*`-Funktionen der Feature-Ordner in `src/` auf (`hero/`, `about/`, `projects/`, `contact/`, `scroll/`, `theme/`, `i18n/`, `legal/`, `intro/`, `music/`). Jedes Modul verwaltet eigene DOM-Abfragen, Events und CSS.

**Ein Scroll-Loop.** Lenis wird aus `gsap.ticker` getaktet, ScrollTrigger hängt an Lenis' Scroll-Event. So laufen nie zwei konkurrierende `requestAnimationFrame`-Schleifen.

**Startup-Gate.** Die Seite wird erst scrollbar (`lenis.start()`), wenn `window.load` gefeuert hat *und* das Intro fertig ist (`maybeStart()` in `main.ts`). Vorher hat ScrollTrigger auf dem Handy gepinnte Sektionen vermessen, bevor das Layout stand.

**LITE-Modus** (`src/core/viewport.ts`). Einmal beim Laden per `matchMedia("(max-width: 900px), (max-height: 760px)")` entschieden. Schmale oder niedrige Fenster bekommen ein flaches Layout ohne 3D-Aufzug und ohne gepinntes Karussell (Swipe-Liste mit Sheet). Wer die Grenze live überschreitet, bekommt einen Reload.

**Viewport-Probe.** Alles, was zu einem ScrollTrigger-Pin passen muss, misst gegen ein unsichtbares `100vh`-Element (`viewportHeight()`), nicht gegen `window.innerHeight`, das beim Ein-/Ausblenden der mobilen Adressleiste springt.

**Hero-Stoff** (`src/hero/cloth.ts`). Verlet-Integration mit Distanz-Constraints. Name und Untertitel werden auf ein Offscreen-Canvas gerendert (Verlauf, Glow, Shine) und als Textur auf den Stoff gelegt; `name-typewriter.ts` tauscht den Namen, neu gerastert wird höchstens einmal pro Frame und nur, solange der Stoff sichtbar ist.

**Projekte, datengetrieben.** `src/projects/projects-data.ts` hält eine `ProjectCard` pro Projekt; `project-cards.ts` rendert den gemeinsamen Rahmen, `project-visuals.ts` das Visual je `layout`. Die drei großen Projekte teilen sich ein 3D-Handy (`scroll-phone.ts`), das `carousel.ts` durch eine gescrubbte Timeline fährt. Interaktive Widgets in `src/projects/widgets/` werden per dynamischem `import()` erst beim ersten Aufklappen geladen:
- `grundlagen.ts` + `java-runner.ts`: die originalen Java-Übungen aus `java/` laufen per CheerpJ im Browser (`public/java/grundlagen.jar`). Weil CheerpJ kein stdin-API hat, ersetzt `java-runner.ts` die interne `cheerpOSInitFds` und verbindet stdin/stdout mit einem eigenen Terminal.
- `renderer.ts`: eigener Wireframe-3D-Renderer auf Canvas 2D (Perspektive, Rotation, Tiefenschattierung).
- `face-tool.ts` + `packages/face-dots/`: Foto freistellen (MediaPipe, komplett im Browser) und als Punkt-/ASCII-Raster darstellen.

**Engineering-Overlay** (`src/engineering/`), ausgeblendet: Der Code bleibt, `ENGINEERING_ENABLED = false` in `src/engineering/index.ts` schaltet alle Einstiege ab (Graph-Kacheln, „Im Engineering-Graph öffnen“ auf den Handy-Karten) und entfernt alte `#eng/…`-Hashes. Die Daten unter `data/` lesen die YourBrand- und TschoBBo-Handy-Karten weiterhin. Hash-Routing `#eng/<projekt>[/<flow>[/<schritt>]]`; `index.ts` ist nur der Router, Overlay, Daten und CSS sind ein eigener Chunk, der beim ersten Öffnen lädt. Die Kanten des Modul-Graphen werden nicht gezeichnet, sondern aus aufeinanderfolgenden Schritten der Flows abgeleitet. Die Code-Auszüge in `data/*-code.ts` sind wörtlich aus den öffentlichen Repos an einem festen Commit geschnitten (das Schnitt-Skript liegt nicht im Repo).

**Einwilligung** (`src/core/consent.ts`). YouTube-Player, CheerpJ und das MediaPipe-Modell laden erst nach einem Hinweis direkt am Feature; widerrufbar über die Datenschutz-Seite.

**Sprachen** (`src/i18n/`). de, en, ru, ja (ru/ja KI-übersetzt und so gekennzeichnet). Die Sprache wird einmal beim Laden festgelegt, weil die Scroll-Szenen Text beim Start messen; Wechsel = verdeckter Reload.

**Build** (`vite.config.ts`). Eine `PAGES`-Tabelle (URL-Name → Ordner) speist die Rollup-Inputs. Das Plugin `page-urls` verschiebt die gebauten Seiten nach `dist/<name>.html`, `site-routes` bildet die Weiterleitungen aus `vercel.json` für `dev` und `preview` nach, `dev-api-contributions` liefert die beiden API-Routen lokal aus. `preserveEntrySignatures: "strict"`, weil `lessAdhd` und `lessLab` Module teilen. Schriften werden nie inline eingebettet.

**API** (`api/`). `contributions` liest den Beitragskalender von GitHubs öffentlichem Profil-HTML, `hours` die Commit-Uhrzeiten aus einem SVG im Profil-Repo. Kein Token, keine Umgebungsvariablen; der Browser spricht nur mit der eigenen Domain, Vercels CDN cacht eine Stunde (`stale-while-revalidate` einen Tag). Die Parser liegen in `_contributions.ts`/`_hours.ts` (Unterstrich = keine eigene Route) und werden von Vercel und Vite gemeinsam genutzt.

## Pros / Cons

**Pro**
- Vier Laufzeit-Abhängigkeiten (`gsap`, `lenis`, `@mediapipe/tasks-vision`, eine Schrift); der Einstiegs-Chunk der Seite ist 15 kB, der geteilte Seitencode 382 kB (138 kB gzip).
- Schweres lädt nur bei Bedarf: Widgets, 3D-Modelle (`car` 1,1 MB, `ducky` 394 kB), das (ausgeblendete) Engineering-Overlay (62 kB) und die MediaPipe-WASM (11,8 MB) sind eigene Chunks.
- Fremddienste nur nach Einwilligung; die API-Proxys halten GitHub aus dem Browser des Besuchers heraus und brauchen keine Secrets.
- Mobile-Probleme gezielt gelöst: Startup-Gate, `100vh`-Probe, ein gemeinsamer Ticker.
- Drittanbieter-Lizenzen sind in `NOTICE.md` vollständig aufgeführt, inklusive Modelle und Dienste.

**Contra**
- Kein Framework heißt viel Handarbeit: `main.ts` ist ein großer Template-String, DOM-Verdrahtung pro Modul.
- `FORCE_MOTION_EVERYWHERE = true` in `main.ts` ignoriert `prefers-reduced-motion` für alle Besucher.
- LITE und Sprache werden beim Laden entschieden; Breakpoint- oder Sprachwechsel bedeuten einen Reload.
- Keine Tests, kein CI, keine Security-Header oder CSP in `vercel.json`; die einzige Prüfung ist `npm run build` (`tsc` + Vite). Die API-`fetch`-Aufrufe haben kein Timeout, die Parser hängen am HTML/SVG-Markup von GitHub.
- `/api/hours` wird von dieser Seite derzeit nicht abgefragt. `lessLab` ist eine vollständige Kopie von `main.ts` und läuft auseinander.
- Die CheerpJ-stdin-Brücke greift in Interna der Laufzeit ein und muss bei jedem Versionssprung neu getestet werden; `grundlagen.jar` lässt sich aus diesem Repo nicht neu bauen.

## Lokal starten

```sh
npm install
npm run dev       # Vite-Dev-Server, inkl. /api/contributions und /api/hours
npm run build     # tsc (nur Typprüfung) + vite build nach dist/
npm run preview   # gebautes dist/ ausliefern
```

Im `preview` gibt es keine API-Routen (die laufen nur auf Vercel oder im Dev-Server). Die Seite blendet den Beitragsgraphen dann einfach aus.

## Herkunft

Am 2026-12-02 aus dem Monorepo [Saos-EBB/kev.dev](https://github.com/Saos-EBB/kev.dev) (archiviert) herausgelöst, die Git-History ist erhalten. Die alte Adresse kev-dev-gamma.vercel.app leitet auf die neuen Deploys weiter.

| Repo | Live | Was |
|---|---|---|
| [kev-me](https://github.com/Saos-EBB/kev-me) | https://kev-me.vercel.app | aktuelle Seite, Seitenübersicht `/links` |
| [kev-less](https://github.com/Saos-EBB/kev-less) | https://kev-less.vercel.app | dieses Repo |
| [kev-active](https://github.com/Saos-EBB/kev-active) | https://kev-active.vercel.app | `adhdActivated`, die laute Variante |
| [kev-ct](https://github.com/Saos-EBB/kev-ct) | https://kev-ct.vercel.app | Portfolio als Kopf-CT |
| [kev-adhdlab](https://github.com/Saos-EBB/kev-adhdlab) | https://kev-adhdlab-saos.vercel.app | Lab-Kopie von `adhdActivated` |
| [kev-legacy](https://github.com/Saos-EBB/kev-legacy) | https://kev-legacy-saos.vercel.app | frühere Fassungen |
| [YourBrand](https://github.com/Saos-EBB/YourBrand) (`concept-page`) | https://yourbrand-concept.vercel.app | YourBrand-Konzeptseite |

## Lizenz

Alle Rechte vorbehalten, siehe [`LICENSE`](LICENSE): Lesen und lokal Ausführen zur Beurteilung ist erlaubt, alles andere nur mit schriftlicher Erlaubnis. Fremde Bestandteile (Bibliotheken, Schriften, Modelle, Dienste) stehen unter ihren eigenen Lizenzen, siehe [`NOTICE.md`](NOTICE.md).
