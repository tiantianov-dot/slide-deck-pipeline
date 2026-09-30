// Driver template: render a deck with a slide-design-skill (SlideSpeak) style package.
// Copy into the deck workspace as driver.mts, fill the TODO markers, run:
//   npx tsx driver.mts
//
// Key facts this template already handles for you:
// - The host LLM (you) supplies the slide tree inline; the engine validates and renders it.
// - Images resolve locally as base64 data-URIs (durable, offline-safe HTML).
// - The shell head replacement at the bottom is MANDATORY for clean export slicing.
import { readFile, writeFile } from "node:fs/promises";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { homedir } from "node:os";

const __dirname = dirname(fileURLToPath(import.meta.url));

// WorkBuddy home: override with the WORKBUDDY_HOME env var, defaults to ~/.workbuddy
const WB_HOME = process.env.WORKBUDDY_HOME ?? join(homedir(), ".workbuddy");
const ENGINE = pathToFileURL(
  join(WB_HOME, "skills/slide-design-skill/engine/index.ts"),
).href;
const { generateDeck, loadSkill, renderDeckShell } = await import(ENGINE);

const skillsRoot = join(WB_HOME, "skills/slide-design-skill/skills");
const SKILL_NAME = "meander"; // TODO: style package name under skillsRoot

// ——— content facts allowed in slides (the fidelity gate reads THIS, keep every
//     number / name / date you use in the tree present here) ———
const userPrompt = `TODO: describe the deck topic and list every fact, figure and name the slides may use.`;

// ——— slide tree (host-LLM output) ———
// Rules that bite if ignored:
// - No em/en dashes anywhere in slot text (lint); restructure or use a colon/comma.
// - "eyebrow" pills: max 3 per deck, never numbered ("01 · Topic" is linted).
// - Composition families: max 2 slides per family in an 8-slide deck, never 3 of
//   the same family in a row, and use >= 6 distinct families across 8 slides.
// - Slide types and their required slots come from the package's layout-grammar.md.
const tree = {
  slides: [
    // TODO: one object per slide, e.g.
    // { type: "cover", slots: { ... }, images: [{ subject: "cover-photo", category: "..." }] },
  ],
};

// ——— image resolver: local photos -> base64 data-URI ———
// Drop JPGs in ./photos named <subject>.jpg. Compress to <= 1600 px wide, q80:
// images whose base64 exceeds ~4 MB are silently dropped by the engine.
const photoDir = resolve(__dirname, "photos");
const localResolver = {
  async resolve(req) {
    const file = resolve(photoDir, `${req.subject}.jpg`);
    const buf = await readFile(file);
    return {
      url: `data:image/jpeg;base64,${buf.toString("base64")}`,
      source: "local",
      attribution: "TODO: photo credit / license",
      width: 1600,
      height: 1067,
      cached: true,
    };
  },
};

const llm = { async generateSlideTree() { return tree; } };

const skill = await loadSkill(resolve(skillsRoot, SKILL_NAME));
const result = await generateDeck(
  {
    skillName: SKILL_NAME,
    userPrompt,
    slideCount: tree.slides.length,
    imageBudget: 10,
    language: "en", // TODO: deck language
  },
  { skillsRoot, llm, images: localResolver },
);

const shell = renderDeckShell(skill);
const html =
  shell.head.replace(
    // CRITICAL: replace BOTH shell rules together. body padding (40px) and the
    // per-slide margin-bottom (40px) both accumulate as slice drift when the
    // deck is later screenshotted as one tall page. Removing only one leaves
    // every exported PNG misaligned.
    "body { margin: 0; background: #1a1a1a; padding: 40px; }\n.slide { margin: 0 auto 40px; box-shadow: 0 8px 40px rgba(0,0,0,0.4); }",
    "body { margin: 0; background: #2a2a28; padding: 0; }\n.slide { margin: 0 auto; }",
  ) +
  result.slides.map((s) => s.html).join("\n\n") +
  "\n" +
  shell.foot;

const out = resolve(__dirname, "deck.html"); // TODO: output name
await writeFile(out, html);
console.log("slides:", result.slides.length, "| images:", result.imagesUsed);
console.log("warnings:", result.warnings.length);
for (const w of result.warnings) console.log("  -", w);
// Treat every warning as a must-fix before export; they are quality gates, not noise.
console.log("→", out);
