import { cpSync, mkdirSync } from "node:fs";
const target = "public/pdfjs";
mkdirSync(target, { recursive: true });
for (const asset of [
  "build/pdf.worker.min.mjs",
  "cmaps",
  "standard_fonts",
  "wasm",
  "iccs",
  "LICENSE",
]) {
  cpSync("node_modules/pdfjs-dist/" + asset, target + "/" + asset, {
    recursive: true,
  });
}
