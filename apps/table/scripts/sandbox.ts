// Standalone developer REPL. Never imported by the table or by a room.
import { createInterface } from "node:readline";
import {
  applyAction,
  CLASSES,
  initialState,
  legalActions,
  player,
  scriptedRng,
  type ClassId,
  type GameState,
} from "@tetrad/engine";

const config = {
  mode: "ffa" as const,
  dealerSeat: 3,
  players: [0, 1, 2, 3].map((i) => ({ id: "p" + i, name: "Seat " + (i + 1) })),
};
const seed = process.argv[2] ?? "SABLE";
const history = [initialState(config, seed)];
const commands: string[] = [];
const input = createInterface({ input: process.stdin, output: process.stdout });
console.log("SANDBOX • all hands visible • seed", seed);
console.log(
  "state | legal p0 | dice 1 6 | give p0 red-1-a | hp p0 50 | class p0 knight | turn p0 | step ACTION_JSON | rewind | fixture | quit",
);
function edit(s: GameState, line: string) {
  const [command, id, value] = line.split(/\s+/);
  if (command === "step") {
    const reply = applyAction(s, JSON.parse(line.slice(5)));
    if (!reply.ok) throw Error(reply.error.message);
    console.log(reply.events);
    return reply.state;
  }
  if (command === "dice") {
    const faces = line.split(/\s+/).slice(1).map(Number);
    if (!faces.length || faces.some((n) => !Number.isInteger(n) || n < 1 || n > 6))
      throw Error("Expected d6 faces");
    s.rng = scriptedRng(faces);
    return s;
  }
  const p = player(s, id);
  switch (command) {
    case "class": {
      if (!Object.hasOwn(CLASSES, value)) throw Error("Unknown class");
      if (s.phase === "classSelect")
        return edit(
          s,
          "step " + JSON.stringify({ type: "chooseClass", player: id, classId: value }),
        );
      p.classId = value as ClassId;
      p.hp = CLASSES[p.classId].maxHp;
      break;
    }
    case "give": {
      const source = [s.drawPile, ...s.players.map((x) => x.hand)].find((cards) =>
        cards.includes(value),
      );
      if (!source) throw Error("Choose a card in the deck or a hand");
      p.hand.push(...source.splice(source.indexOf(value), 1));
      break;
    }
    case "hp":
      if (!Number.isSafeInteger(+value) || +value <= 0) throw Error("Expected positive HP");
      p.hp = +value;
      break;
    case "turn":
      if (s.phase !== "playing" || s.pending || p.status !== "active")
        throw Error("Expected an active player between decisions");
      s.turn = {
        ...s.turn,
        activePlayer: id,
        hasDrawn: false,
        attacksUsed: 0,
        skipAttack: false,
        stolenBy: null,
        homefieldGiven: 0,
      };
      break;
    default:
      throw Error("Unknown command");
  }
  return s;
}
for await (const raw of input) {
  const line = raw.trim();
  if (!line) continue;
  if (line === "quit") break;
  const s = history.at(-1)!;
  try {
    if (line === "state") console.dir(s, { depth: null });
    else if (line === "fixture")
      console.log(JSON.stringify({ sandbox: true, seed, commands }, null, 2));
    else if (line.startsWith("legal "))
      console.dir(legalActions(s, line.slice(6)), { depth: null });
    else if (line === "rewind") {
      if (commands.length) {
        history.pop();
        commands.pop();
      }
    } else {
      history.push(edit(structuredClone(s), line));
      commands.push(line);
    }
    const current = history.at(-1)!;
    console.log(commands.length, current.phase, current.pending?.decision ?? current.turn);
  } catch (error) {
    console.error(String(error));
  }
}
