import { buildDeck, type CardDef } from "@tetrad/engine";
import { copyFile, mkdir, readdir, rm } from "node:fs/promises";
import sharp from "sharp";
import { face } from "../src/face.js";

const source = "../../Art/Card Art - Moves";
const dest = "public/reference";
const originals = (await readdir(source)).filter(
  (name) => name.endsWith(".png") && !name.includes(" - Copy"),
);

function original(c: CardDef) {
  const color = c.color && c.color[0].toUpperCase() + c.color.slice(1);
  switch (c.kind) {
    case "advantage":
      return "Advantage";
    case "inspiration":
      return "Exceed";
    case "rally":
      return "Rally " + color;
    case "counter":
      return "Counter " + color;
    case "stun":
      return "Stun " + color;
    case "number":
      return c.number ? c.number + " " + color : "Tetrad " + color;
  }
}

const cards = new Map(buildDeck().map((c) => [face(c.id), original(c)]));
await rm(dest, { recursive: true, force: true });
await mkdir(dest, { recursive: true });
for (const [id, prefix] of cards) {
  const matches = originals.filter((file) => file === prefix + ".png" || file.startsWith(prefix + " "));
  if (matches.length !== 1) throw Error("Missing or ambiguous art for " + id);
  await sharp(source + "/" + matches[0])
    .resize({ width: 660, withoutEnlargement: true })
    .webp({ quality: 90 })
    .toFile(dest + "/" + id + ".webp");
}
for (const family of ["cinzel", "inter"]) {
  const source = import.meta.resolve(
    "@fontsource/" + family + "/latin-" + (family === "cinzel" ? "600" : "500") + ".css",
  );
  await copyFile(new URL("LICENSE", source), dest + "/" + family + "-license.txt");
}
console.log("Prepared " + cards.size + " reference faces");
