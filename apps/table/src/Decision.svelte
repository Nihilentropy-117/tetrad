<script lang="ts">
  import { type Action, type PlayerView } from "@tetrad/engine";
  import { validChoice } from "./inputs";
  import { label, suit } from "./history";
  export let view: PlayerView;
  export let submit: (action: Action) => void;
  const d = view.decision!;
  const me = view.players.find((p) => p.id === view.you)!;
  const active = view.players.filter((p) => p.status === "active");
  const kind = d.kind;
  const opts = d.options ?? [];
  const guard = kind === "kn0Window" || (kind === "deathAnytime" && me.classId === "knight");
  const order = kind === "arrange";
  const strikes = kind === "strikeTargets";
  const fromCards = ["discard2", "scoutReturn"].includes(kind);
  const pool = fromCards ? (opts as string[]) : active.map((p) => p.id);
  const max = strikes
    ? (d.default as string[]).length
    : fromCards
      ? Math.min(2, pool.length)
      : kind === "wishSwap"
        ? 2
        : pool.length;
  let picks: string[] = order ? [...(d.default as string[])] : [];
  let amount = Number(d.default),
    mode = "heal",
    giveCard = me.hand?.[0],
    takeIndex = 0;
  $: choice =
    kind === "healSplit"
      ? amount
      : kind === "wishHealDmg"
        ? { mode, targets: picks }
        : kind === "fingerDiscount"
          ? { giveCard, takeIndex }
          : picks;
  function answer(choice: unknown) {
    submit({ type: "decide", player: view.you, decisionId: d.id, choice });
  }
  function move(i: number, j: number) {
    [picks[i], picks[j]] = [picks[j], picks[i]];
  }
</script>

<h2>{d.prompt.replace(/\bp\d+\b/g, (id) => label(view, id))}</h2>
{#if kind === "pr0Window" || (kind === "deathAnytime" && !guard)}
  <button class="primary" onclick={() => answer(true)}>
    {kind === "deathAnytime" ? "Discard and revive" : "Force draw of five"}
  </button>
  <button onclick={() => answer(false)}>Decline</button>
{:else if kind === "healSplit" || kind === "fingerDiscount" || order || strikes || fromCards || guard || ["wishSwap", "wishHealDmg", "wishGuard"].includes(kind)}
  {#if kind === "healSplit"}
    <label>
      To target <input type="number" min="0" max={Number(d.default)} bind:value={amount} />
    </label>
    <p>{Number(d.default) - amount} to you</p>
  {:else if kind === "fingerDiscount"}
    <label>
      Take <select bind:value={takeIndex}>
        {#each opts as i}<option value={i}>Hidden card {Number(i) + 1}</option>{/each}
      </select>
    </label>
    <label>
      Give <select bind:value={giveCard}>
        {#each me.hand ?? [] as id, i}<option value={id}>{i + 1} · {label(view, id)}</option>{/each}
      </select>
    </label>
  {:else}
    {#if kind === "wishHealDmg"}<select aria-label="Wish effect" bind:value={mode}>
        <option value="heal">Heal</option><option value="damage">Damage</option>
      </select>{/if}
    {#if !order}
      <p>{picks.length} / {max} selected {strikes ? "· repeats allowed" : ""}</p>
      {#each pool as id, i}
        <button
          disabled={picks.length >= max || (!strikes && picks.includes(id))}
          onclick={() => (picks = [...picks, id])}
        >
          {fromCards ? i + 1 + " · " : ""}{label(view, id)}
        </button>
      {/each}
    {/if}
    {#if order || kind === "scoutReturn"}<p>First card is drawn next.</p>{/if}
    {#each picks as id, i}
      <div>
        {i + 1}. {label(view, id)}
        {#if order || strikes || kind === "scoutReturn"}
          <button disabled={!i} onclick={() => move(i, i - 1)}>Earlier</button>
          <button disabled={i === picks.length - 1} onclick={() => move(i, i + 1)}>Later</button>
        {/if}
        {#if !order}<button onclick={() => (picks = picks.filter((_, j) => i !== j))}>
            Remove
          </button>{/if}
      </div>
    {/each}
  {/if}
  <button class="primary" disabled={!validChoice(view, choice)} onclick={() => answer(choice)}>
    {guard ? "Discard and protect" : "Confirm choice"}
  </button>
  {#if guard}<button onclick={() => answer(false)}>Decline</button>{/if}
{:else if opts.length && validChoice(view, opts[0])}
  {#each opts as opt, i}
    <button onclick={() => answer(opt)}>
      {kind === "pickIndex"
        ? "Hidden card " + (i + 1)
        : kind.endsWith("Color")
          ? suit(String(opt))
          : (kind.endsWith("Card") ? i + 1 + " · " : "") + label(view, opt)}
    </button>
  {/each}
{:else}
  <p role="alert">Unsupported decision {kind}. Export this match to preserve it.</p>
{/if}
{#if validChoice(view, d.default)}
  <p>
    <button onclick={() => answer(d.default)}>
      Use default · {typeof d.default === "boolean"
        ? d.default
          ? "Use"
          : "Decline"
        : kind === "pickIndex"
          ? "First slot"
          : label(view, d.default)}
    </button>
  </p>
{/if}
