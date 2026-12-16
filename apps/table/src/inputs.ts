import {
  abilityKeyFor,
  card,
  CLASSES,
  COLORS,
  type AbilityKey,
  type Action,
  type ActionSpec,
  type ClassId,
  type PlayerView,
  type TargetSpec,
} from "@tetrad/engine";

export type Play = Extract<Action, { type: "playCard" | "anytime" }>;
export type TableView = PlayerView & { protectedIds: string[]; locked: string[] };
export function eligible(v: TableView, spec: TargetSpec) {
  const me = v.players.find((p) => p.id === v.you)!;
  return v.players.filter((p) => {
    if (spec.who === "dead") return p.status === "dead";
    if (p.status !== "active" || v.protectedIds.includes(p.id)) return false;
    const enemy = p.id !== me.id && (v.mode === "ffa" || p.seat % 2 !== me.seat % 2);
    switch (spec.who) {
      case "enemy":
        return enemy;
      case "other":
        return p.id !== me.id;
      case "allyOrSelf":
        return !enemy;
      default:
        return true;
    }
  });
}
export const attack = { who: "enemy", count: 1 } as const;
export function ability(v: PlayerView, id: string) {
  const cls = CLASSES[v.players.find((p) => p.id === v.you)!.classId as ClassId];
  const key = abilityKeyFor(cls, card(id));
  return key ? cls.abilities[key] : undefined;
}
export function copies(v: PlayerView) {
  const classes = new Set(
    v.players.filter((p) => p.status === "active").map((p) => p.classId as ClassId),
  );
  return [...classes].flatMap((classId) =>
    Object.entries(CLASSES[classId].abilities)
      .filter(([key]) => classId !== "thief" || key !== "0")
      .map(([key, spec]) => ({ classId, key: key as AbilityKey, spec })),
  );
}
function only(value: unknown, keys: string[]): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).every((k) => keys.includes(k))
  );
}
const multiple = (
  value: unknown,
  pool: unknown[],
  min: number,
  max = min,
  repeats = false,
): value is string[] =>
  Array.isArray(value) &&
  value.length >= min &&
  value.length <= max &&
  (repeats || new Set(value).size === value.length) &&
  value.every((x) => pool.includes(x));

export function validChoice(v: PlayerView, c: unknown) {
  const d = v.decision!;
  const active = v.players.filter((p) => p.status === "active").map((p) => p.id);
  const me = v.players.find((p) => p.id === v.you)!;
  const opts = d.options ?? [];
  switch (d.kind) {
    case "chooseColor":
    case "guessColor":
    case "reflect":
    case "flameMove":
    case "giveCard":
    case "pickCard":
    case "pickIndex":
    case "dispelBranch":
    case "wishOption":
    case "fateAssign":
      return opts.includes(c);
    case "discard2":
    case "scoutReturn":
      return multiple(c, opts, Math.min(2, opts.length));
    case "arrange":
      return Array.isArray(d.default) && multiple(c, d.default, d.default.length);
    case "strikeTargets":
      return (
        Array.isArray(d.default) && multiple(c, active, d.default.length, d.default.length, true)
      );
    case "wishSwap":
      return multiple(c, active, 2);
    case "wishGuard":
    case "kn0Window":
      return (d.kind === "kn0Window" && c === false) || multiple(c, active, 1, active.length);
    case "wishHealDmg":
      return (
        only(c, ["mode", "targets"]) &&
        (c.mode === "heal" || c.mode === "damage") &&
        multiple(c.targets, active, 1, active.length)
      );
    case "fingerDiscount":
      return (
        only(c, ["giveCard", "takeIndex"]) &&
        opts.includes(c.takeIndex) &&
        me.hand!.includes(c.giveCard as string)
      );
    case "healSplit":
      return typeof c === "number" && Number.isInteger(c) && c >= 0 && c <= Number(d.default);
    case "deathAnytime":
      if (me.classId === "knight") return c === false || multiple(c, active, 1, active.length);
    case "pr0Window":
      return typeof c === "boolean";
    default:
      return false;
  }
}

function validTargets(v: TableView, s: TargetSpec | undefined, ids: unknown) {
  return s
    ? multiple(
        ids,
        eligible(v, s).map((p) => p.id),
        s.upTo ? 1 : s.count,
        s.count,
      )
    : ids === undefined;
}
function validPlay(v: TableView, s: ActionSpec, a: Play) {
  const needs = s.needs;
  const extra = a.extra ?? {};
  let spec = ability(v, a.card);
  let targets = a.type === "playCard" ? a.targets : extra.targets;
  const keys: string[] = [];
  if (a.type === "playCard") {
    if (
      !only(a, [
        "type",
        "player",
        "card",
        "targets",
        "attackTarget",
        "chosenColor",
        "declaredColor",
        "extra",
      ])
    )
      return false;
    if (needs?.chosenColor ? !COLORS.includes(a.chosenColor!) : a.chosenColor !== undefined)
      return false;
    if (
      a.declaredColor !== undefined
        ? !needs?.declareColors?.includes(a.declaredColor)
        : needs?.extra === "declaredColor"
    )
      return false;
    if (
      a.attackTarget !== undefined &&
      (!needs?.attackTarget || !eligible(v, attack).some((p) => p.id === a.attackTarget))
    )
      return false;
    if (!validTargets(v, needs?.targets, targets)) return false;
  } else {
    if (!only(a, ["type", "player", "card", "extra"]) || !validTargets(v, spec?.targets, targets))
      return false;
    keys.push("targets");
  }
  if (spec?.effects.some((f) => f.do === "custom" && f.key === "copycat")) {
    keys.push("copy");
    const copy = extra.copy;
    if (!only(copy, ["classId", "key", "targets"])) return false;
    spec = copies(v).find((x) => x.classId === copy.classId && x.key === copy.key)?.spec;
    targets = copy.targets;
    if (!spec || !validTargets(v, spec.targets, targets)) return false;
  }
  for (const f of spec?.effects ?? []) {
    if (f.do !== "custom") continue;
    switch (f.key) {
      case "divineIntervention":
        keys.push("revive", "draw5");
        if (!extra.revive && !extra.draw5) return false;
        if (
          extra.revive !== undefined &&
          !v.players.some((p) => p.id === extra.revive && p.status === "dead")
        )
          return false;
        if (
          extra.draw5 !== undefined &&
          !v.players.some((p) => p.id === extra.draw5 && p.status === "active")
        )
          return false;
        break;
      case "preserveLife": {
        keys.push("allocation");
        const n = extra.allocation;
        if (
          n !== undefined &&
          (!Array.isArray(n) ||
            n.length !== (targets as string[]).length ||
            !n.every((i) => Number.isInteger(i) && i >= 0) ||
            n.reduce((a, b) => a + b, 0) !== 30)
        )
          return false;
        break;
      }
      case "sleightOfHand":
        keys.push("giveCard");
        if (
          extra.giveCard !== undefined &&
          (extra.giveCard === a.card ||
            !v.players.find((p) => p.id === v.you)?.hand?.includes(extra.giveCard as string))
        )
          return false;
        break;
      case "zoneOfTruth": {
        keys.push("reveal");
        const r = extra.reveal;
        if (
          !only(r, ["mode", "value"]) ||
          !(r.mode === "color"
            ? COLORS.some((c) => c === r.value)
            : r.mode === "number" &&
              typeof r.value === "number" &&
              Number.isInteger(r.value) &&
              r.value >= 0 &&
              r.value <= 9)
        )
          return false;
      }
    }
  }
  return only(extra, keys);
}
export function validAction(v: TableView, legal: ActionSpec[], a: Action) {
  if (!a || a.player !== v.you || !legal.some((s) => s.type === a.type)) return false;
  switch (a.type) {
    case "decide":
      return (
        only(a, ["type", "player", "decisionId", "choice"]) &&
        a.decisionId === v.decision?.id &&
        validChoice(v, a.choice)
      );
    case "chooseClass":
      return only(a, ["type", "player", "classId"]) && legal.some((s) => s.classId === a.classId);
    case "playCard":
    case "anytime":
      return legal.some((s) => s.type === a.type && s.card === a.card && validPlay(v, s, a));
    default:
      return only(a, ["type", "player"]);
  }
}
