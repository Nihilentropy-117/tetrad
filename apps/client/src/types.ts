// Type-only imports from the engine (erased at build time — the client ships
// zero rules code) plus a mirror of the server wire protocol and pure display
// helpers for card ids.

import { ABILITY_TEXT } from "@tetrad/engine/src/abilityText";
import type {
  Action,
  ActionSpec,
  DecisionRequest,
  GameEvent,
  PlayerView,
} from "@tetrad/engine";

export type { Action, ActionSpec, DecisionRequest, GameEvent, PlayerView };

// --- wire protocol (mirrors packages/server/src/protocol.ts) ---------------

export type ClientMsg =
  | { t: "create"; name: string; mode?: "ffa" | "teams" }
  | { t: "join"; code: string; name: string; bot?: boolean }
  | { t: "rejoin"; code: string; token: string }
  | { t: "start" }
  | { t: "recuse"; spectate: boolean }
  | { t: "listBotModels" }
  | { t: "addBot"; model: string; instructions?: string }
  | { t: "action"; action: Action }
  | { t: "ping" };

export interface LobbyPlayer {
  playerId: string;
  name: string;
  connected: boolean;
  bot?: boolean;
  spectating?: boolean;
}

export type ServerMsg =
  | { t: "joined"; code: string; token: string; playerId: string; seat: number }
  | { t: "lobby"; code: string; mode: "ffa" | "teams"; players: LobbyPlayer[]; host: string }
  | {
      t: "state";
      version: number;
      view: PlayerView;
      legal: ActionSpec[];
      events: GameEvent[];
      /** epoch ms when the pending decision auto-resolves to its default */
      deadline?: number;
    }
  | { t: "botModels"; models: string[] }
  | { t: "error"; code: string; message: string }
  | { t: "pong" };

export type StateMsg = Extract<ServerMsg, { t: "state" }>;

// --- display helpers (presentation only; the server decides legality) ------

export const COLOR_HEX: Record<string, string> = {
  red: "#e5484d",
  blue: "#3e7bfa",
  green: "#30a46c",
  yellow: "#d6a316",
};

export interface CardInfo {
  id: string;
  kind: "number" | "stun" | "counter" | "rally" | "advantage" | "inspiration";
  color: string | null;
  label: string;
}

const KIND_LABEL: Record<string, string> = {
  stun: "Stun",
  counter: "Counter",
  rally: "Rally",
  advantage: "Advantage",
  inspiration: "Inspiration",
};

export function cardInfo(id: string): CardInfo {
  const [a, b] = id.split("-");
  if (a === "wild") {
    return { id, kind: b as CardInfo["kind"], color: null, label: KIND_LABEL[b] ?? b };
  }
  if (/^\d+$/.test(b)) {
    return { id, kind: "number", color: a, label: b === "0" ? "0 ✦" : b };
  }
  return { id, kind: b as CardInfo["kind"], color: a, label: KIND_LABEL[b] ?? b };
}

/** Display-only class metadata (names/flavor/stats mirror of DESIGN.md §1.8;
 * rules stay on the server). */
export interface ClassMeta {
  name: string;
  color: string;
  blurb: string;
  hp: number;
  dice: string;
  bonus: string;
  passive?: string;
}

export const CLASS_META: Record<string, ClassMeta> = {
  zerker: {
    name: "Zerker", color: "red", blurb: "Rage, big dice, bigger risks",
    hp: 110, dice: "2d6", bonus: "+3",
    passive: "Rage: Battle Rage / War Rage power up every ability while active",
  },
  knight: {
    name: "Knight", color: "red", blurb: "Block, taunt, punish",
    hp: 100, dice: "2d6", bonus: "+2",
    passive: "Opportunity Maker: after your color-bonus damage, the next attack on that enemy deals +1d6",
  },
  warlock: {
    name: "Warlock", color: "blue", blurb: "Curses and control",
    hp: 100, dice: "2d6", bonus: "+1",
  },
  sorcerer: {
    name: "Sorcerer", color: "blue", blurb: "Chaos with a safety net",
    hp: 80, dice: "1d6", bonus: "+3 (always)",
    passive: "Arcane Flux: +2 HP whenever you draw; color bonus applies on every card",
  },
  thief: {
    name: "Thief", color: "green", blurb: "Steal, cheat, vanish",
    hp: 100, dice: "1d6", bonus: "+7",
  },
  scout: {
    name: "Scout", color: "green", blurb: "Shape your hand, shape the game",
    hp: 95, dice: "1d6", bonus: "+4",
    passive: "Calculated Risk: whenever you draw, draw 2 extra, keep what you need, stack 2 back on top",
  },
  priest: {
    name: "Priest", color: "yellow", blurb: "Heal, banish, defy death",
    hp: 100, dice: "1d6", bonus: "+3",
  },
  paladin: {
    name: "Paladin", color: "yellow", blurb: "Steady shield, holy smite",
    hp: 110, dice: "1d6", bonus: "+4",
    passive: "Holy Favor: +1 damage to non-Holy enemies; −1 damage taken from Holy enemies",
  },
};

/** What each card type does, independent of class (DESIGN.md §1.6). */
export const CARD_KIND_TEXT: Record<CardInfo["kind"] | "zero", string> = {
  number: "Play on matching color or number. Grants a standard attack on the next player.",
  zero: "Tetrad (Ultimate) — matches the active color or any 0. Triggers YOUR class's 0 ability whatever its color; class bonus always applies to the attack.",
  stun: "Stuns the next player for 1 turn and attacks them. On your class color, the odd class's Stun ability fires instead (targeted & upgraded).",
  counter: "Reverses play order and hits whoever last hit you. On your class color, the even class's Counter ability fires.",
  rally: "Attack a player and make them draw 2. On your class color your Rally ability also fires.",
  advantage: "Wild — play on anything during your turn; choose the new color. Your class bonus and Advantage ability always apply.",
  inspiration: "Wild — choose the color; the target draws 4 (unless your class replaces the draw). Your class bonus and Inspiration ability always apply.",
};

export { ABILITY_TEXT };

/** Display help for a card in YOUR hand: generic rules text plus your class
 * ability if this card would trigger it. Presentation only — the server
 * remains the sole authority on what's actually legal. */
export function cardHelp(cardId: string, classId: string | null): { generic: string; ability: { name: string; text: string } | null } {
  const info = cardInfo(cardId);
  const isZero = info.kind === "number" && info.label.startsWith("0");
  const generic = CARD_KIND_TEXT[isZero ? "zero" : info.kind];
  let ability: { name: string; text: string } | null = null;
  if (classId) {
    const table = ABILITY_TEXT[classId];
    const classColor = CLASS_META[classId]?.color;
    const key = info.kind === "number" ? info.label.replace(" ✦", "") : info.kind;
    const colorGated = info.kind === "number" ? !isZero : info.kind === "stun" || info.kind === "counter" || info.kind === "rally";
    const fires = !colorGated || info.color === classColor;
    if (table && fires && table[key]) ability = table[key];
  }
  return { generic, ability };
}

export function playerName(view: PlayerView | null, id: string): string {
  if (!view) return id;
  const p = view.players.find((x) => x.id === id);
  if (!p) return id;
  const name = p.name || p.id;
  const meta = p.classId ? CLASS_META[p.classId]?.name : null;
  return meta ? `${name} (${meta})` : name;
}

/** Display name without class suffix. */
export function shortName(view: PlayerView | null, id: string): string {
  if (!view) return id;
  const p = view.players.find((x) => x.id === id);
  return p?.name || id;
}

/** Render an engine event as one feed line. */
export function fmtEvent(e: GameEvent, you: string, view: PlayerView | null): string | null {
  const p = (id: unknown) => (id === you ? "You" : shortName(view, String(id)));
  // subject-aware verb: "You use" vs "Alice uses"
  const v = (id: unknown, third: string, first: string) => (id === you ? first : third);
  switch (e.type) {
    case "TurnStarted":
      return `— ${p(e.player)}${e.actingAs !== e.player ? ` (played by ${p(e.actingAs)})` : ""} — turn ${e.turn}`;
    case "CardPlayed":
      return `${p(e.player)} played ${cardInfo(String(e.card)).color ?? "wild"} ${cardInfo(String(e.card)).label}${e.viaWhims ? " (whims)" : ""}`;
    case "DiceRolled":
      return `${p(e.roller)} rolled ${Array.isArray(e.faces) ? (e.faces as number[]).join("+") : e.total} = ${e.total}${e.loaded ? " (loaded!)" : ""}`;
    case "DamageDealt":
      return `${p(e.src)} hit ${p(e.tgt)} for ${e.amount} (${e.hp} HP left)`;
    case "Healed":
      return `${p(e.target)} healed ${e.amount} (${e.hp} HP)`;
    case "SaveRolled":
      return `${p(e.roller)} save vs ${e.dc}: ${e.total} — ${e.passed ? "passed" : "failed"}`;
    case "ColorChanged":
      return `color is now ${String(e.color).toUpperCase()}`;
    case "ColorChosen":
      return `${p(e.by)} chose ${String(e.color).toUpperCase()}`;
    case "StatusApplied":
      return `${p(e.owner)} ${v(e.owner, "gains", "gain")} ${e.status}`;
    case "StatusExpired":
      return `${e.status} ends on ${p(e.owner)}`;
    case "Stunned":
      return `${p(e.target)} is stunned (${e.turns})`;
    case "TurnSkipped":
      return `${p(e.player)}'s turn is skipped`;
    case "OrderReversed":
      return `play order reversed`;
    case "DrewCard":
      return `${p(e.player)} drew a card`;
    case "CardDrawn":
      return `you drew ${cardInfo(String(e.card)).color ?? "wild"} ${cardInfo(String(e.card)).label}`;
    case "AbilityTriggered":
      return `${p(e.player)} ${v(e.player, "uses", "use")} ${e.name}`;
    case "AttackBlocked":
      return `${p(e.player)} blocked the attack (${e.by})`;
    case "DamagePrevented":
      return `${p(e.target)} ${v(e.target, "takes", "take")} no damage`;
    case "IllEffectPrevented":
      return `${p(e.target)} ${v(e.target, "shrugs", "shrug")} off the effect`;
    case "PlayerDied":
      return `☠ ${p(e.player)} has fallen`;
    case "PlayerRevived":
      return `✚ ${p(e.player)} returns at ${e.hp} HP`;
    case "PlayerWon":
      return `★ ${p(e.player)} cards out — place ${e.place}!`;
    case "PlayerConceded":
      return `${p(e.player)} ${v(e.player, "concedes", "concede")}`;
    case "GameEnded":
      return `game over — winner: ${p(e.winner)}`;
    case "TurnStolen":
      return `${p(e.by)} ${v(e.by, "steals", "steal")} ${p(e.victim)}'s turn!`;
    case "RageActivated":
      return `${p(e.player)} is RAGING (+${e.bonus})`;
    case "AnytimeDiscard":
      return `${p(e.player)} ${v(e.player, "discards", "discard")} ${cardInfo(String(e.card)).label} — any time!`;
    case "CardViewed":
      return `you see: ${cardInfo(String(e.card)).color ?? "wild"} ${cardInfo(String(e.card)).label}`;
    case "ClassesRevealed":
      return "⚔ classes revealed — fight!";
    case "DeckStacked":
      return `${p(e.by)} stacked ${e.count} cards on the deck`;
    case "DeckReshuffled":
      return `deck reshuffled (${e.size} cards)`;
    case "ScoutReturned":
      return `${p(e.player)} ${v(e.player, "returns", "return")} ${e.count} to the deck`;
    case "Dodged":
      return `${p(e.player)} ${v(e.player, "dodges", "dodge")}!`;
    case "CardGiven":
      return `${p(e.by)} ${v(e.by, "gives", "give")} ${p(e.to)} ${cardInfo(String(e.card)).color ?? "wild"} ${cardInfo(String(e.card)).label}`;
    case "CardTaken":
      return `${p(e.to)} ${v(e.to, "takes", "take")} a card from the ${e.from} pile`;
    case "CardsDiscarded":
      return `${p(e.player)} ${v(e.player, "discards", "discard")} ${e.count}`;
    case "CardsSwapped":
      return `${p(e.a)} and ${p(e.b)} swap a card`;
    case "HandsSwapped":
      return `${p(e.a)} and ${p(e.b)} swap hands!`;
    case "RollFailed":
      return `${p(e.roller)}'s roll auto-fails (${e.reason})`;
    case "ArcaneInfluence":
      return `✨ ${p(e.by)} ${v(e.by, "warps", "warp")} ${p(e.roller)}'s roll: ${e.from} → ${e.to} (Arcane Influence)`;
    case "CardsRevealed": {
      const list = (e.cards as string[])
        .map((c) => `${cardInfo(c).color ?? "wild"} ${cardInfo(c).label}`)
        .join(", ");
      return `${p(e.from)} ${v(e.from, "reveals", "reveal")} to ${p(e.to)}: ${list || "no matching cards"}`;
    }
    case "WishRolled":
      return `${p(e.player)} ${v(e.player, "wishes", "wish")}… rolled ${e.roll}`;
    case "RageContinued":
      return `${p(e.owner)}'s rage continues`;
    case "DecisionRequested":
    case "TurnEnded":
    case "ClassChosen":
    case "Attack":
      return null; // rendered elsewhere / too noisy
    default:
      // any unmapped event: humanize the type name instead of leaking CamelCase
      return e.type.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  }
}
