import { abilityKeyFor, card, CLASSES, effectiveNumber, type ClassId } from "@tetrad/engine";
import { ABILITY_TEXT } from "@tetrad/engine/src/abilityText";

// Physical duplicates share a texture and reference image.
export function face(id: string) {
  return id.slice(0, id.lastIndexOf("-"));
}
export function title(id: string) {
  return face(id)
    .replace("-", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const basics = {
  number: ["Standard attack", "Attack the next player."],
  stun: ["Stun", "Attack the next player. They skip one turn."],
  counter: ["Counter", "Reverse play and hit the last player who hit you."],
  rally: ["Rally", "Attack the next player. They draw 2."],
  advantage: ["Advantage", "Choose the color and use your class ability."],
  inspiration: [
    "Inspiration",
    "Choose the color. Target draws 4 unless your ability replaces the draw.",
  ],
  ultimate: ["Tetrad", "Use your class ultimate with its color bonus."],
};

export function describeCard(id: string, selected?: string | null) {
  const def = card(id);
  const kind = def.number === 0 ? "ultimate" : def.kind;
  // Before class selection, preview the class printed on single-class cards.
  // Multi-class cards keep their common rule until a class is known.
  const eligible = Object.values(CLASSES).filter((c) => abilityKeyFor(c, def));
  const owner =
    selected === "inert"
      ? null
      : selected
        ? CLASSES[selected as ClassId]
        : eligible.length === 1
          ? eligible[0]
          : null;
  const key = owner && abilityKeyFor(owner, def);
  const ability = owner && key && ABILITY_TEXT[owner.id][key];
  const [name, text] = basics[kind];
  return {
    rank: effectiveNumber(def),
    // The frame identifies the printed class even when the holder uses a basic attack.
    frameClass: eligible.length === 1 ? eligible[0].name : ability ? owner?.name : undefined,
    special: def.kind === "number" ? undefined : name,
    color: def.color ?? "wild",
    label: title(id),
    name: ability ? ability.name : name,
    text: ability ? ability.text : text,
    actor: ability ? owner?.name : undefined,
  };
}
