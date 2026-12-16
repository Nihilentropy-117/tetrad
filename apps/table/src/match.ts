import {
  actingPlayer,
  applyAction,
  eventsFor,
  initialState,
  isCardLocked,
  legalActions,
  modsFor,
  redact,
  type Action,
  type ActionSpec,
  type GameConfig,
  type GameEvent,
  type GameState,
} from "@tetrad/engine";
import { validAction, type TableView } from "./inputs";

export const LIMIT = 4 * 1024 * 1024;
const rules = "local-2.1";
export type Request =
  | { type: "setup"; config: GameConfig; seed: string }
  | { type: "restore"; json: string }
  | { type: "rematch"; seed: string }
  | { type: "ready"; player: string }
  | { type: "submit"; action: Action }
  | { type: "save"; download: boolean };
export type Command = Request & { id: number; version: number };
export type Update = {
  type: "update";
  version: number;
  owner: string | null;
  name: string;
  view?: TableView;
  legal: ActionSpec[];
  history: GameEvent[];
  cues?: GameEvent[];
  field?: { actor: string; classId?: string; copied?: string };
};
export type Response =
  | Update
  | { type: "error"; code: string; message: string }
  | { type: "saved"; json: string; download: boolean };

function owner(s: GameState) {
  if (s.phase === "finished") return null;
  if (s.pending) return s.pending.decision.player;
  if (s.phase === "classSelect") return s.players.find((p) => !p.pendingClass)!.id;
  return actingPlayer(s);
}
function visible(state: GameState, id: string): TableView {
  const view = redact(state, id);
  return {
    ...view,
    protectedIds: state.players
      .filter((p) => p.classId && modsFor(state, p.id).untargetable)
      .map((p) => p.id),
    locked:
      view.players.find((p) => p.id === id)?.hand?.filter((c) => isCardLocked(state, id, c)) ?? [],
  };
}
function start(config: GameConfig, seed: string) {
  const seats = config?.players;
  if (
    typeof seed !== "string" ||
    !/^[\w-]{1,48}$/.test(seed) ||
    !Array.isArray(seats) ||
    seats.length < 2 ||
    seats.length > 4 ||
    !(config.mode === "ffa" || (config.mode === "teams" && seats.length === 4)) ||
    !Number.isInteger(config.dealerSeat) ||
    !seats[config.dealerSeat] ||
    seats.some(
      (p, i) =>
        p?.id !== "p" + i || typeof p.name !== "string" || !p.name.trim() || p.name.length > 28,
    ) ||
    new Set(seats.map((p) => p.name.trim().toLowerCase())).size !== seats.length
  )
    throw Error("Check the dealer, mode, seed and unique player names.");
  const clean = {
    mode: config.mode,
    dealerSeat: config.dealerSeat,
    players: seats.map(({ id, name }) => ({ id, name: name.trim() })),
  };
  return {
    state: initialState(clean, seed),
    seed,
    config: clean,
    actions: [] as Action[],
    events: [] as GameEvent[],
    field: undefined as Update["field"],
  };
}
type Match = ReturnType<typeof start>;
function commit(m: Match, a: Action) {
  const id = owner(m.state);
  if (!id || a?.player !== id) throw Error("Wrong player for this action.");
  if (!validAction(visible(m.state, id), legalActions(m.state, id), a))
    throw Error("Unavailable action. Check the current card, targets and decision.");
  const result = applyAction(m.state, a);
  if (!result.ok) throw Object.assign(Error(result.error.message), { code: result.error.code });
  m.state = result.state;
  m.actions.push(a);
  for (const e of result.events) {
    if (e.type === "CardPlayed") m.field = { actor: String(e.player) };
    if (e.type === "AbilityTriggered" && m.field) m.field.classId = String(e.classId);
    if (e.type === "AbilityCopied" && m.field) m.field.copied = e.classId + " " + e.key;
    if (e.type !== "DecisionRequested") m.events.push(e);
  }
}
// Integrity check for accidental edits/truncation. Files are not authenticated.
function checksum(data: unknown) {
  let h = 2166136261;
  for (const c of JSON.stringify(data)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
function save({ seed, config, actions }: Match) {
  const record = { version: 2, rules, seed, config, actions };
  return JSON.stringify({ ...record, checksum: checksum(record) });
}
function restore(json: string) {
  if (typeof json !== "string" || new TextEncoder().encode(json).length > LIMIT)
    throw Error("Match file exceeds 4 MiB.");
  const lines = json.trim().split(/\r?\n/);
  let record;
  if (lines.length > 1 && lines[0].startsWith('{"header":true,')) {
    const header = JSON.parse(lines[0]);
    record = { ...header, actions: lines.slice(1).map((line) => JSON.parse(line)) };
  } else {
    const { checksum: hash, ...data } = JSON.parse(json);
    if (data.version !== 2 || data.rules !== rules || hash !== checksum(data))
      throw Error("Corrupt or incompatible match. Open v1 files in the opening inspector.");
    record = data;
  }
  if (!Array.isArray(record.actions) || record.actions.length > 25000)
    throw Error("Invalid action log.");
  const candidate = start(record.config, record.seed);
  for (const a of record.actions) commit(candidate, a);
  return candidate;
}
export function session() {
  let match: Match | undefined,
    version = 0,
    last = 0,
    viewer: string | null = null;
  function dispatch(cmd: Command): Response {
    try {
      if (!Number.isSafeInteger(cmd.id) || cmd.id <= last || cmd.version !== version)
        return { type: "error", code: "stale", message: "Duplicate or outdated command." };
      last = cmd.id;
      const cursor = match?.events.length ?? 0;
      if (cmd.type === "setup" || cmd.type === "restore" || cmd.type === "rematch") {
        match =
          cmd.type === "restore"
            ? restore(cmd.json)
            : start(cmd.type === "setup" ? cmd.config : match!.config, cmd.seed);
        viewer = null;
        version++;
      } else {
        if (!match) throw Error("Start a match first.");
        switch (cmd.type) {
          case "save":
            return { type: "saved", json: save(match), download: cmd.download };
          case "ready":
            if (!cmd.player || cmd.player !== owner(match.state)) throw Error("Wrong seat.");
            viewer = cmd.player;
            break;
          case "submit":
            if (!viewer || viewer !== cmd.action.player)
              throw Error("Reveal the correct seat first.");
            commit(match, cmd.action);
            version++;
            break;
          default:
            throw Error("Unknown command.");
        }
      }
      const s = match.state,
        id = owner(s);
      if (id !== viewer) viewer = null;
      const update: Update = {
        type: "update",
        version,
        owner: id,
        name: match.config.players.find((p) => p.id === id)?.name ?? "",
        legal: [],
        history: [],
      };
      // On handoff, only newly resolved public outcomes may cross the curtain.
      if (cmd.type === "submit") {
        update.cues = match.events
          .slice(cursor)
          .filter(
            (e) =>
              !e.private &&
              [
                "CardPlayed",
                "AnytimeDiscard",
                "DiceRolled",
                "Healed",
                "DamageDealt",
                "DrewCard",
                "AbilityTriggered",
                "ClassesRevealed",
                "GameEnded",
                "PlayerDied",
                "DamagePrevented",
                "OrderReversed",
              ].includes(e.type),
          );
      }
      if (viewer || !id) {
        update.view = visible(s, viewer ?? "");
        update.field = match.field;
        update.legal = viewer ? legalActions(s, viewer) : [];
        update.history = eventsFor(match.events, viewer ?? "");
      }
      return update;
    } catch (e) {
      return {
        type: "error",
        code: (e as { code?: string }).code ?? "invalid",
        message: e instanceof Error ? e.message : "Invalid command",
      };
    }
  }
  return { dispatch, snapshot: () => structuredClone(match?.state) };
}
