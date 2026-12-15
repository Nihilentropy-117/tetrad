import {
  applyAction,
  CLASSES,
  initialState,
  redact,
  type Action,
  type ClassId,
  type GameConfig,
  type PlayerView,
} from "@tetrad/engine";

type PickClass = Extract<Action, { type: "chooseClass" }>;
export interface Opening {
  version: 1;
  seed: string;
  config: GameConfig;
  actions: PickClass[];
}

export function deal(seed: string): Opening {
  return {
    version: 1,
    seed,
    config: {
      mode: "ffa",
      dealerSeat: 3,
      players: [1, 2, 3, 4].map((n) => ({ id: "p" + n, name: "Seat " + n })),
    },
    actions: [],
  };
}

// The preview accepts only its own four-seat setup. Never deserialize an
// arbitrary GameState or trust a file to specify legal actions.
export function parseOpening(json: string): Opening {
  const file = JSON.parse(json);
  if (
    file?.version !== 1 ||
    typeof file.seed !== "string" ||
    !/^[\w-]{1,48}$/.test(file.seed) ||
    !Array.isArray(file.actions) ||
    file.actions.length > 4
  )
    throw Error("Invalid opening or unsupported version");
  const result = deal(file.seed);
  if (JSON.stringify(file.config) !== JSON.stringify(result.config))
    throw Error("Expected the four-seat opening configuration");
  for (const a of file.actions) {
    if (
      a?.type !== "chooseClass" ||
      !result.config.players.some((p) => p.id === a.player) ||
      typeof a.classId !== "string" ||
      !Object.hasOwn(CLASSES, a.classId)
    )
      throw Error("Invalid class selection");
    result.actions.push({ type: "chooseClass", player: a.player, classId: a.classId });
  }
  return result;
}

export function replay(opening: Opening) {
  let state = initialState(opening.config, opening.seed);
  for (const action of opening.actions) {
    const reply = applyAction(state, action);
    if (!reply.ok) throw Error(reply.error.message);
    state = reply.state;
  }
  return state;
}

export type Command =
  | { type: "deal"; seed: string }
  | { type: "load"; json: string }
  | { type: "seat"; index: number }
  | { type: "choose"; classId: ClassId }
  | { type: "restart" }
  | { type: "save" };

export type Response =
  | { type: "error"; message: string }
  | { type: "saved"; json: string }
  | { type: "view"; seed: string; view: PlayerView; count: number; elapsed: number };

export function session() {
  let current = deal("TETRAD");
  let seat = 0;
  return (cmd: Command): Response => {
    const start = performance.now();
    let next = current;
    let index = seat;
    switch (cmd.type) {
      case "deal":
        next = deal(cmd.seed);
        index = 0;
        break;
      case "load":
        next = parseOpening(cmd.json);
        index = 0;
        break;
      case "save":
        return { type: "saved", json: JSON.stringify(current, null, 2) };
      case "restart":
        next = { ...current, actions: [] };
        index = 0;
        break;
      case "seat":
        index = cmd.index;
        break;
      case "choose":
        next = {
          ...current,
          actions: [
            ...current.actions,
            {
              type: "chooseClass",
              player: current.config.players[seat].id,
              classId: cmd.classId,
            },
          ],
        };
    }
    const state = replay(next);
    const view = redact(state, next.config.players[index].id);
    current = next;
    seat = index;
    return {
      type: "view",
      seed: next.seed,
      view,
      count: next.actions.length,
      elapsed: performance.now() - start,
    };
  };
}
