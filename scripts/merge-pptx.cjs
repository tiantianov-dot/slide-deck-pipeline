const { existsSync, readdirSync, readFileSync } = require("fs");
const { join, basename } = require("path");
const { homedir } = require("os");

// WorkBuddy home: override with the WORKBUDDY_HOME env var, defaults to ~/.workbuddy
const WB_HOME = process.env.WORKBUDDY_HOME || join(homedir(), ".workbuddy");
const MANAGED_MODULES = join(WB_HOME, "binaries", "node", "workspace", "node_modules");

// Resolve deps from the cwd first, then fall back to WorkBuddy's managed node
// workspace, so the script runs from any directory:
//   node merge-pptx.cjs <slides-dir> [output.pptx]
// Deps: pptxgenjs (npm i pptxgenjs, or present in the managed workspace).
let PptxGenJS;
try { PptxGenJS = require("pptxgenjs"); }
catch { PptxGenJS = require(join(MANAGED_MODULES, "pptxgenjs")); }

// Optional speaker notes: drop a notes.json next to the slide images.
// Keys are slide numbers as strings: { "1": "Hi everyone. ...", "2": "..." }
function loadNotes(dir) {
  const p = join(dir, "notes.json");
  if (!existsSync(p)) return {};
  try { return JSON.parse(readFileSync(p, "utf8")); }
  catch (e) { console.warn("notes.json ignored:", e.message); return {}; }
}

function findSlideImages(dir) {
  if (!existsSync(dir)) { console.error("Directory not found: " + dir); process.exit(1); }
  const files = readdirSync(dir);
  const slidePattern = /^(\d+)-slide-.*\.(png|jpg|jpeg)$/i;
  const slides = files
    .filter((f) => slidePattern.test(f))
    .map((f) => ({ filename: f, path: join(dir, f), index: parseInt(f.match(slidePattern)[1], 10) }))
    .sort((a, b) => a.index - b.index);
  if (!slides.length) { console.error("No slide images found in: " + dir); process.exit(1); }
  return slides;
}

async function main() {
  const dir = process.argv[2];
  if (!dir) { console.error("Usage: node merge-pptx.cjs <slide-deck-dir> [output.pptx]"); process.exit(1); }
  const slides = findSlideImages(dir);
  const notes = loadNotes(dir);
  const outputPath = process.argv[3] || join(dir, basename(dir) + ".pptx");

  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9";
  pptx.author = "slide-deck-pipeline";
  pptx.subject = basename(dir);

  for (const slide of slides) {
    const s = pptx.addSlide();
    const base64 = readFileSync(slide.path).toString("base64");
    s.addImage({ data: "data:image/png;base64," + base64, x: 0, y: 0, w: "100%", h: "100%" });
    if (notes[slide.index]) s.addNotes(notes[slide.index]);
    console.log("Added: " + slide.filename + (notes[slide.index] ? " (with speaker notes)" : ""));
  }

  await pptx.writeFile({ fileName: outputPath });
  console.log("\nCreated: " + outputPath);
  console.log("Total slides: " + slides.length);
}

main().catch((e) => { console.error("Error:", e.message); process.exit(1); });
