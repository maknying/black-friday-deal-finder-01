// DealHound hand-in program (Node 22, standard library only).
//
// The entry is plain static files under app/ (index.html, style.css, data.js,
// app.js — no build step, no network requests at runtime). This program is
// what hands the entry in: it copies app/ and screenshots/ from beside this
// file into the output directory and writes dossier.json there using the
// vendored make.fun library, the way the kit's starter does.
//
// The output directory is a mount on the grader, so this program never
// deletes it. It only clears the three things it owns inside it — app,
// screenshots and dossier.json — before rewriting them, which keeps a second
// run byte-identical to the first.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Grader run:  node main.ts            (writes to /output)

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const ownedEntries = ["app", "screenshots", "dossier.json"];

if (!existsSync(join(repoRoot, "app", "index.html"))) {
  throw new Error("app/index.html is missing next to main.ts; nothing to hand in.");
}

// Fail fast if the screenshots do not meet the gate: 3 or 4 files, each a
// whole image of at most 256 KiB. Catching that here beats a rejected entry.
const shotsDir = join(repoRoot, "screenshots");
if (!existsSync(shotsDir)) {
  throw new Error("screenshots/ is missing next to main.ts; nothing to hand in.");
}
const shots = readdirSync(shotsDir).filter((f) => !f.startsWith("."));
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`expected 3 or 4 screenshots, found ${shots.length}.`);
}
for (const shot of shots) {
  if (!/^[A-Za-z0-9._-]+$/.test(shot) || shot.startsWith("-")) {
    throw new Error(`screenshot name ${JSON.stringify(shot)} is not allowed by the gate.`);
  }
  const size = statSync(join(shotsDir, shot)).size;
  if (size > 262144) {
    throw new Error(`screenshot ${shot} is ${size} bytes, over the 256 KiB cap.`);
  }
}

// Make sure the output directory exists; never remove it.
mkdirSync(outputDir, { recursive: true });

// Wipe only the entries this program owns, so stale files cannot survive
// from an earlier run.
for (const name of ownedEntries) {
  const target = join(outputDir, name);
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
}

cpSync(join(repoRoot, "app"), join(outputDir, "app"), { recursive: true });
mkdirSync(join(outputDir, "screenshots"), { recursive: true });
if (existsSync(join(repoRoot, "screenshots"))) {
  cpSync(join(repoRoot, "screenshots"), join(outputDir, "screenshots"), {
    recursive: true,
  });
}

// The caps the scorer enforces: at most 4 screenshots of 256 KiB, app/
// within 993 files and 16 MiB, and the dossier text capped at 160 KiB.
writeFileSync(
  join(outputDir, "dossier.json"),
  buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
