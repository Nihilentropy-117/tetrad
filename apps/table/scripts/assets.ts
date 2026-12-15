import { buildDeck } from "@tetrad/engine";
import { copyFile, mkdir, readdir, rm } from "node:fs/promises";
import sharp from "sharp";
import { face } from "../src/face.js";

const source = "../../Art/Illustrations";
const dest = "public/reference";
const faces = new Set(buildDeck().map(({ id }) => face(id)));
const images = (await readdir(source)).filter((name) => name.endsWith(".webp"));
if (images.length !== faces.size) throw Error("Expected " + faces.size + " unique paintings");
for (const id of faces) {
  const path = source + "/" + id + ".webp";
  const { format, width, height } = await sharp(path).metadata();
  if (format !== "webp" || width !== height || width < 400)
    throw Error("Expected a square WebP at least 400px wide for " + id);
}
// Copy the text-free masters verbatim. The UI draws every label and rank.
await rm(dest, { recursive: true, force: true });
await mkdir(dest, { recursive: true });
for (const id of faces) await copyFile(source + "/" + id + ".webp", dest + "/" + id + "-art.webp");
for (const family of ["cinzel", "inter"]) {
  const source = import.meta.resolve(
    "@fontsource/" + family + "/latin-" + (family === "cinzel" ? "600" : "500") + ".css",
  );
  await copyFile(new URL("LICENSE", source), dest + "/" + family + "-license.txt");
}
console.log("Prepared " + faces.size + " text-free illustrations");
