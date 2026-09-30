const { existsSync, readdirSync, readFileSync, writeFileSync } = require("fs");
const { join, basename } = require("path");
const { homedir } = require("os");

// WorkBuddy home: override with the WORKBUDDY_HOME env var, defaults to ~/.workbuddy
const WB_HOME = process.env.WORKBUDDY_HOME || join(homedir(), ".workbuddy");
const MANAGED_MODULES = join(WB_HOME, "binaries", "node", "workspace", "node_modules");

// Resolve deps from the cwd first, then fall back to WorkBuddy's managed node
// workspace, so the script runs from any directory:
//   node merge-pdf.cjs <slides-dir> [output.pdf]
// Deps: pdf-lib (npm i pdf-lib, or present in the managed workspace).
let PDFDocument;
try { ({ PDFDocument } = require("pdf-lib")); }
catch { ({ PDFDocument } = require(join(MANAGED_MODULES, "pdf-lib"))); }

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
  if (!dir) { console.error("Usage: node merge-pdf.cjs <slide-deck-dir> [output.pdf]"); process.exit(1); }
  const slides = findSlideImages(dir);
  const outputPath = process.argv[3] || join(dir, basename(dir) + ".pdf");

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setAuthor("slide-deck-pipeline");
  pdfDoc.setSubject(basename(dir));

  for (const slide of slides) {
    const imageData = readFileSync(slide.path);
    const ext = slide.filename.toLowerCase();
    const image = ext.endsWith(".png") ? await pdfDoc.embedPng(imageData) : await pdfDoc.embedJpg(imageData);
    const { width, height } = image;
    const page = pdfDoc.addPage([width, height]);
    page.drawImage(image, { x: 0, y: 0, width, height });
    console.log("Added: " + slide.filename);
  }

  const pdfBytes = await pdfDoc.save();
  writeFileSync(outputPath, pdfBytes);
  console.log("\nCreated: " + outputPath);
  console.log("Total pages: " + slides.length);
}

main().catch((e) => { console.error("Error:", e.message); process.exit(1); });
