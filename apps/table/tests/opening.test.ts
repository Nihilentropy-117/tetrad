import { describe, expect, it } from "vitest";
import { buildDeck, type ClassId } from "@tetrad/engine";
import { face } from "../src/face";
import { deal, replay, parseOpening, session } from "../src/session";

describe("local opening", () => {
  it("maps 108 physical cards onto 54 faces", () => {
    const cards = buildDeck();
    expect(cards).toHaveLength(108);
    expect(new Set(cards.map((c) => face(c.id))).size).toBe(54);
  });
  it("locks a known deal and exactly restores the RNG and game state", () => {
    const opening = deal("SABLE");
    const picks: ClassId[] = ["scout", "thief", "scout", "priest"];
    opening.actions = picks.map((classId, i) => ({
      type: "chooseClass",
      player: "p" + (i + 1),
      classId,
    }));
    const state = replay(opening);
    expect(state.field.pile).toEqual(["red-4-b"]);
    expect(state.phase).toBe("playing");
    expect(state.players.map((p) => p.classId)).toEqual(picks);
    expect(replay(parseOpening(JSON.stringify(opening)))).toStrictEqual(state);
    expect(replay(deal("OTHER")).drawPile).not.toEqual(state.drawPile);
  });
  it("redacts other hands and picks between seats", () => {
    const send = session();
    send({ type: "choose", classId: "paladin" });
    const result = send({ type: "seat", index: 1 });
    if (result.type !== "view") throw Error();
    expect(result.view.players[0].hand).toBeUndefined();
    expect(result.view.players[0].classId).toBeNull();
    expect(result.view.players[1].hand).toHaveLength(7);
    expect(result.view.drawPileCount).toBe(79);
    expect(result.view).not.toHaveProperty("rng");
  });
  it("rejects invalid imports atomically", () => {
    const send = session();
    const before = send({ type: "save" });
    const pick = { type: "chooseClass", classId: "knight", player: "p1" };
    for (const patch of [
      { version: 2 },
      { seed: "" },
      { config: {} },
      { actions: [pick, pick] },
      { actions: [{ ...pick, classId: "constructor" }] },
      { actions: [{ type: "drawCard" }] },
    ]) {
      expect(() => send({ type: "load", json: JSON.stringify({ ...deal("BAD"), ...patch }) })).toThrow();
      expect(send({ type: "save" })).toEqual(before);
    }
  });
});
