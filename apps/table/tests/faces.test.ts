import { describe, expect, it } from "vitest";
import { abilityKeyFor, buildDeck, CLASSES } from "@tetrad/engine";
import { describeCard } from "../src/face";

describe("card labels", () => {
  it("matches the engine's class triggers on every physical card", () => {
    for (const def of buildDeck()) {
      for (const c of Object.values(CLASSES)) {
        const info = describeCard(def.id, c.id);
        expect(info.actor).toBe(abilityKeyFor(c, def) ? c.name : undefined);
        expect(info.text.length).toBeGreaterThan(0);
      }
    }
  });
  it("previews a printed ability before selection and respects any-color ultimates", () => {
    expect(describeCard("blue-1-a").name).toBe("Life Drain");
    expect(describeCard("blue-1-a", "scout").name).toBe("Standard attack");
    expect(describeCard("blue-0-a", "knight").name).toBe("Stand Behind Me");
  });
});
