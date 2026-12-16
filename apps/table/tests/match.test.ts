import { expect, it } from "vitest";
import { type Action, type GameConfig, initialState } from "@tetrad/engine";
import { Room } from "../../../packages/server/src/room";
import { session, type Request, type Update } from "../src/match";

const config: GameConfig = {
  players: [0, 1].map((i) => ({ id: "p" + i, name: "P" + i })),
  mode: "ffa",
  dealerSeat: 1,
};
function harness() {
  const { dispatch, snapshot } = session();
  let id = 0,
    version = 0;
  function send(cmd: Request) {
    const reply = dispatch({ ...cmd, id: ++id, version });
    if (reply.type === "update") version = reply.version;
    return reply;
  }
  function update(cmd: Request) {
    const r = send(cmd);
    if (r.type !== "update") throw Error(JSON.stringify(r));
    return r;
  }
  function restore() {
    const saved = send({ type: "save", download: false });
    if (saved.type !== "saved") throw Error();
    const fresh = harness();
    const r = fresh.update({ type: "restore", json: saved.json });
    expect(fresh.snapshot()).toEqual(snapshot());
    return r;
  }
  return { update, dispatch, snapshot, send, restore };
}
for (const wild of [true, false])
  it("plays a full turn with Room parity, wild=" + wild, () => {
    let seed = "test";
    while (initialState(config, seed).field.pile[0].startsWith("wild") !== wild) seed += "x";
    const room = new Room({ code: "TEST", seed });
    const tokens = config.players.map((p) => room.join(p.name, { send() {} })!.token);
    room.start(tokens[0]);
    const h = harness();
    let r: Update = h.update({ type: "setup", config, seed });
    function ready() {
      expect(r.view).toBeUndefined();
      expect(r.history).toEqual([]);
      r = h.update({ type: "ready", player: r.owner! });
      expect(r.cues).toBeUndefined();
      expect(r.view!.players.filter((p) => p.hand)).toHaveLength(1);
    }
    function act(action: Action) {
      r = h.update({ type: "submit", action });
      room.handleAction(tokens[Number(action.player[1])], action);
      expect(h.snapshot()).toEqual(room.snapshot);
    }
    ready();
    act({ type: "chooseClass", player: "p0", classId: "zerker" });
    ready();
    expect(r.view!.players[0].classId).toBeNull();
    act({ type: "chooseClass", player: "p1", classId: "zerker" });
    if (wild) {
      expect(r.view!.decision?.kind).toBe("chooseColor");
      expect(h.restore().view).toBeUndefined();
      act({ type: "decide", player: "p1", decisionId: r.view!.decision!.id, choice: "red" });
    }
    ready();
    const before = h.snapshot();
    expect(h.send({ type: "submit", action: { type: "drawCard", player: "p1" } }).type).toBe(
      "error",
    );
    expect(
      h.dispatch({
        type: "submit",
        id: 1,
        version: r.version,
        action: { type: "drawCard", player: "p0" },
      }).type,
    ).toBe("error");
    expect(h.send({ type: "restore", json: "{" }).type).toBe("error");
    expect(h.snapshot()).toEqual(before);
    act({ type: "drawCard", player: "p0" });
    expect(r.cues).toEqual([{ type: "DrewCard", player: "p0" }]);
    expect(h.send({ type: "submit", action: { type: "drawCard", player: "p0" } }).type).toBe(
      "error",
    );
    act({ type: "endTurn", player: "p0" });
    expect(r.owner).toBe("p1");
    ready();
    expect(r.history.some((e) => e.type === "CardDrawn")).toBe(false);
    h.restore();
    act({ type: "concede", player: "p1" });
    expect(r.view!.winner).toBe("p0");
    h.restore();
    expect(h.update({ type: "rematch", seed: "fresh" }).view).toBeUndefined();
    expect(h.snapshot()).toEqual(initialState(config, "fresh"));
  });

it("keeps a forced Scout return private across seats, retries and replay", () => {
  const h = harness();
  h.update({ type: "setup", config, seed: "seed1" });
  for (const [player, classId] of [
    ["p0", "zerker"],
    ["p1", "scout"],
  ] as const) {
    h.update({ type: "ready", player });
    h.update({ type: "submit", action: { type: "chooseClass", player, classId } });
  }
  h.update({ type: "ready", player: "p0" });
  const handoff = h.update({
    type: "submit",
    action: { type: "playCard", player: "p0", card: "green-rally-b" },
  });
  expect(handoff.owner).toBe("p1");
  expect(handoff.view).toBeUndefined();
  expect(handoff.history).toEqual([]);
  expect(handoff.cues?.some((e) => e.type === "CardPlayed")).toBe(true);
  expect(handoff.cues?.some((e) => e.private)).toBe(false);
  const r = h.update({ type: "ready", player: "p1" });
  expect(r.view!.turn.activePlayer).toBe("p0");
  expect(r.view!.players[0].hand).toBeUndefined();
  const d = r.view!.decision!;
  expect(d.kind).toBe("scoutReturn");
  expect(d.options).toHaveLength(4);
  const before = h.snapshot();
  for (const [decisionId, choice] of [
    ["old", d.default],
    [d.id, [d.options![0], d.options![0]]],
  ] as const) {
    expect(
      h.send({ type: "submit", action: { type: "decide", player: "p1", decisionId, choice } }).type,
    ).toBe("error");
    expect(h.snapshot()).toEqual(before);
  }
  expect(h.restore().owner).toBe("p1");
  const next = h.update({
    type: "submit",
    action: { type: "decide", player: "p1", decisionId: d.id, choice: d.default },
  });
  expect(next.view!.decision).toBeNull();
  expect(next.view!.players[1].handCount).toBe(9);
  h.restore();
});
