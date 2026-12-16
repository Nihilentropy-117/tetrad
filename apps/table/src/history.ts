import { allCardIds, type GameEvent, type PlayerView } from "@tetrad/engine";
import { title } from "./face";
const cards = new Set(allCardIds());
export function label(v: PlayerView, x: unknown): string {
  if (Array.isArray(x)) return x.map((i) => label(v, i)).join(", ") || "none";
  if (typeof x === "object" && x)
    return Object.values(x)
      .map((i) => label(v, i))
      .join(" · ");
  const s = String(x);
  return (
    v.players.find((p) => p.id === s)?.name ??
    (cards.has(s)
      ? title(s)
      : s === "team0"
        ? "Team A"
        : s === "team1"
          ? "Team B"
          : s.replace(/([a-z])([A-Z])/g, "$1 $2"))
  );
}
export function describe(v: PlayerView, e: GameEvent) {
  const name = (x: unknown) => label(v, x);
  switch (e.type) {
    case "DiceRolled":
      return (
        name(e.roller) +
        " · " +
        e.kind +
        " roll " +
        (Array.isArray(e.faces) ? e.faces.join(" + ") + " = " : "") +
        e.total +
        (e.loaded ? " (loaded)" : "")
      );
    case "SaveRolled":
      return (
        name(e.roller) + " · " + e.total + " vs " + e.dc + (e.passed ? " · saved" : " · failed")
      );
    case "DamageDealt": {
      const mods = [
        ...(e.multipliers as number[]).map((n) => "×" + n),
        ...(e.adjustments as number[]).map((n) => (n >= 0 ? "+" + n : String(n))),
      ];
      return (
        name(e.src) +
        " → " +
        name(e.tgt) +
        " · " +
        e.amount +
        " damage" +
        (mods.length ? " (base " + e.base + ", " + mods.join(", ") + ")" : "") +
        " · " +
        e.hp +
        " HP left"
      );
    }
    case "Healed":
      return name(e.target) + " · healed " + e.amount + " · " + e.hp + " HP";
    case "CardPlayed":
      return name(e.player) + " played " + name(e.card);
    case "TurnStarted":
      return "Turn " + e.turn + " · " + name(e.player);
    case "DrewCard":
      return name(e.player) + " drew a card";
    case "Attack":
      return name(e.attacker) + " attacks " + name(e.target);
    case "AbilityTriggered":
      return name(e.player) + " used " + e.name;
    default:
      return [
        name(e.type),
        ...Object.entries(e)
          .filter(([k, x]) => !["type", "private", "id"].includes(k) && x !== false)
          .map(([, x]) => name(x)),
      ].join(" · ");
  }
}
export const suit = (s: string) =>
  (({ red: "◆", green: "♣", blue: "♠", yellow: "☀" })[s] ?? "") + " " + s;
