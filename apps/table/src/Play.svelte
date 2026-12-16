<script lang="ts">
  import { COLORS, type Action, type ActionSpec, type Color } from "@tetrad/engine";
  import { ABILITY_TEXT } from "@tetrad/engine/src/abilityText";
  import {
    ability,
    attack,
    copies,
    eligible,
    validAction,
    type TableView,
    type Play,
  } from "./inputs";
  import { describeCard, title } from "./face";
  import { suit } from "./history";
  export let view: TableView;
  export let spec: ActionSpec;
  export let submit: (a: Action) => void;
  const id = spec.card!,
    needs = spec.needs,
    me = view.players.find((p) => p.id === view.you)!;
  const info = describeCard(id, me.classId);
  const base = ability(view, id);
  const anytime = spec.type === "anytime";
  const copying = base?.effects.some((f) => f.do === "custom" && f.key === "copycat");
  const options = copies(view);
  let index = 0,
    targets: string[] = [],
    chosenColor: Color | "" = "",
    declaredColor: Color | "" = "",
    attackTarget = "",
    revive = "",
    draw5 = "",
    giveCard = "",
    criterion = "red";
  let allocation: number[] = [];
  $: copy = copying ? options[index] : undefined;
  $: current = copy?.spec ?? base;
  $: inputs = current?.effects.flatMap((f) => (f.do === "custom" ? [f.key] : [])) ?? [];
  $: target = copy || anytime ? current?.targets : needs?.targets;
  $: candidates = target ? eligible(view, target) : [];
  $: draft = build(
    copy,
    inputs,
    targets,
    chosenColor,
    declaredColor,
    attackTarget,
    revive,
    draw5,
    giveCard,
    criterion,
    allocation,
  );
  function build(
    copy: (typeof options)[number] | undefined,
    inputs: string[],
    targets: string[],
    chosenColor: Color | "",
    declaredColor: Color | "",
    attackTarget: string,
    revive: string,
    draw5: string,
    giveCard: string,
    criterion: string,
    allocation: number[],
  ): Play {
    const extra: Record<string, unknown> = {};
    const selection = targets.length ? { targets } : {};
    if (copy) extra.copy = { classId: copy.classId, key: copy.key, ...selection };
    if (inputs.includes("preserveLife")) extra.allocation = allocation;
    if (inputs.includes("zoneOfTruth"))
      extra.reveal = isNaN(+criterion)
        ? { mode: "color", value: criterion }
        : { mode: "number", value: +criterion };
    if (inputs.includes("divineIntervention")) {
      if (revive) extra.revive = revive;
      if (draw5) extra.draw5 = draw5;
    }
    if (inputs.includes("sleightOfHand") && giveCard) extra.giveCard = giveCard;
    if (anytime)
      return { type: "anytime", player: view.you, card: id, extra: { ...extra, ...selection } };
    return {
      type: "playCard",
      player: view.you,
      card: id,
      extra,
      ...(!copy && selection),
      ...(chosenColor && { chosenColor }),
      ...(declaredColor && { declaredColor }),
      ...(attackTarget && { attackTarget }),
    };
  }
  function select(ids: string[]) {
    targets = ids;
    allocation = ids.map(() => 30 / ids.length);
  }
</script>

<div class="kicker">{info.label} · {me.name}</div>
<h2>{info.name}</h2>
<p>{info.text}</p>
{#if anytime}<p>Discard to the bottom of the deck. This does not use your normal play.</p>{/if}
{#if needs?.chosenColor}
  <label>
    New color<select bind:value={chosenColor}>
      <option value="">Choose…</option>{#each COLORS as c}<option value={c}>
          {suit(c)}
        </option>{/each}
    </select>
  </label>
{/if}
{#if needs?.declareColors}
  <label>
    Declare color<select bind:value={declaredColor}>
      <option value="">
        {needs.extra === "declaredColor" ? "Required" : "Keep printed color"}
      </option>{#each needs.declareColors as c}<option value={c}>{suit(c)}</option>{/each}
    </select>
  </label>
{/if}
{#if copy}
  <label>
    Copy ability<select bind:value={index} onchange={() => select([])}>
      {#each options as o, i}<option value={i}>{o.classId} · {o.spec.name}</option>{/each}
    </select>
  </label>
  <p>{ABILITY_TEXT[copy.classId][copy.key]?.text}</p>
{/if}
{#if target}
  <p>
    Choose {target.upTo ? "up to " : ""}{target.count}
    {target.who === "enemy" ? "enemy " : ""}target{target.count === 1 ? "" : "s"}
  </p>
  {#each candidates as p}
    {@const pos = targets.indexOf(p.id)}
    <button
      aria-pressed={pos >= 0}
      onclick={() =>
        select(
          pos >= 0
            ? targets.filter((t) => t !== p.id)
            : [...targets.slice(0, target!.count - 1), p.id],
        )}
    >
      {pos >= 0 ? pos + 1 + " · " : ""}{p.name} · {p.hp} HP
    </button>
  {/each}
  {#if candidates.length < (target.upTo ? 1 : target.count)}<p>
      Too few eligible targets. Close to choose a different play.
    </p>{/if}
{/if}
{#if needs?.attackTarget}
  <label>
    Attack<select bind:value={attackTarget}>
      <option value="">Next enemy</option>{#each eligible(view, attack) as p}<option value={p.id}>
          {p.name}
        </option>{/each}
    </select>
  </label>
{/if}
{#if inputs.includes("divineIntervention")}
  <label>
    Revive<select bind:value={revive}>
      <option value="">
        None
      </option>{#each view.players.filter((p) => p.status === "dead") as p}<option value={p.id}>
          {p.name}
        </option>{/each}
    </select>
  </label>
  <label>
    Force draw of five<select bind:value={draw5}>
      <option value="">
        None
      </option>{#each view.players.filter((p) => p.status === "active") as p}<option value={p.id}>
          {p.name}
        </option>{/each}
    </select>
  </label>
  <p>Choose at least one effect.</p>
{:else if inputs.includes("zoneOfTruth")}
  <label>
    Reveal<select bind:value={criterion}>
      {#each [...COLORS, ..."0123456789"] as c}<option value={c}>{c}</option>{/each}
    </select>
  </label>
{:else if inputs.includes("sleightOfHand")}
  <label>
    Gift<select bind:value={giveCard}>
      <option value="">None</option>{#each me.hand?.filter((c) => c !== id) ?? [] as c, i}<option
          value={c}
        >
          {i + 1} · {title(c)}
        </option>{/each}
    </select>
  </label>
{:else if inputs.includes("preserveLife")}
  <p>{30 - allocation.reduce((a, b) => a + b, 0)} of 30 HP left to assign</p>
  {#each targets as t, i}<label>
      {view.players.find((p) => p.id === t)?.name}<input
        type="number"
        min="0"
        max="30"
        bind:value={allocation[i]}
      />
    </label>{/each}
{/if}
<button class="primary" disabled={!validAction(view, [spec], draft)} onclick={() => submit(draft)}>
  {anytime ? "Confirm discard" : "Confirm play"}
</button>
