import { expect, it } from "vitest";
import { redact, legalActions } from "@tetrad/engine";
import { setup } from "../../../packages/engine/tests/helpers";
import { validAction, validChoice } from "../src/inputs";

const [a, b] = ["red-1-a", "red-1-b"];
const s = setup(["knight", "priest", "scout"], { hands: { p0: [a, b] } });
const base = redact(s, "p0");
const prompts: [string, unknown, unknown, unknown[]?][] = [
  ["chooseColor", "blue", "gold", ["blue", "red"]],
  ["guessColor", "red", false, ["blue", "red"]],
  ["reflect", "p1", "p0", ["p1", "p2"]],
  ["flameMove", "p1", "p2", ["p0", "p1"]],
  ["fateAssign", "p2", "p3", ["p0", "p1", "p2"]],
  ["giveCard", a, "red-2-a", [a, b]],
  ["pickCard", b, 1, [a, b]],
  ["pickIndex", 0, "0", [0, 1, 2]],
  ["fingerDiscount", { takeIndex: 1, giveCard: b }, { takeIndex: 3, giveCard: a }, [0, 1]],
  ["arrange", [b, a], [a, a]],
  ["discard2", [a, b], [a, a], [a, b]],
  ["scoutReturn", [b, a], [b], [a, b]],
  ["healSplit", 7, 8],
  ["strikeTargets", ["p1", "p1", "p2", "p1"], ["p1"]],
  ["dispelBranch", "special", "blue", ["number", "special"]],
  ["wishOption", "guard", "damage", ["swap", "guard", "healOrDamage"]],
  ["wishSwap", ["p0", "p1"], ["p0", "p0"]],
  ["wishHealDmg", { mode: "damage", targets: ["p1", "p2"] }, { mode: "attack", targets: ["p1"] }],
  ["wishGuard", ["p0"], []],
  ["kn0Window", false, true],
  ["pr0Window", false, "false"],
  ["deathAnytime", false, ["p5"]],
];
it.each(prompts)("validates %s choices without coercion", (kind, choice, bad, options) => {
  const view = {
    ...base,
    decision: { kind, options, id: "d", player: "p0", default: choice, prompt: "" },
  };
  expect(validChoice(view, choice)).toBe(true);
  expect(validChoice(view, bad)).toBe(false);
});
it("refuses unknown prompts", () => {
  expect(
    validChoice(
      { ...base, decision: { kind: "future", id: "d", player: "p0", default: false, prompt: "" } },
      false,
    ),
  ).toBe(false);
});
it("rejects recursive copy and validates copied ability targets and allocation", () => {
  const id = "red-0-a";
  const state = setup(["thief", "priest"], { hands: { p0: [id] } });
  const v = { ...redact(state, "p0"), protectedIds: [], locked: [] };
  const check = (extra: Record<string, unknown>) =>
    validAction(v, legalActions(state, "p0"), { type: "playCard", player: "p0", card: id, extra });
  expect(check({ copy: { classId: "thief", key: "0" } })).toBe(false);
  const copy = { classId: "priest", key: "9", targets: ["p0", "p1"] };
  expect(check({ copy, allocation: [14, 16] })).toBe(true);
  expect(check({ copy, allocation: [15, 16] })).toBe(false);
  expect(check({ copy: { ...copy, targets: ["p2"] } })).toBe(false);
});
