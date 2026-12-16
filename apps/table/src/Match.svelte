<script lang="ts">
  import { onMount, tick } from "svelte";
  import { CLASSES, type ClassId, type Action, type ActionSpec } from "@tetrad/engine";
  import { LIMIT, type Request, type Response, type Update } from "./match";
  import { describe, label, suit } from "./history";
  import { face, title, describeCard } from "./face";
  import { stage } from "./stage";
  import Theatre from "./Theatre.svelte";
  let theatre: Theatre;
  import Card from "./Card.svelte";
  import Play from "./Play.svelte";
  import Decision from "./Decision.svelte";

  const portraits = {
    zerker: "red-1",
    knight: "red-2",
    thief: "green-1",
    scout: "green-6",
    warlock: "blue-1",
    sorcerer: "blue-4",
    priest: "yellow-1",
    paladin: "yellow-2",
  };
  const portrait = (id: string) => "./reference/" + portraits[id as ClassId] + "-art.webp";
  const random = () => crypto.getRandomValues(new Uint32Array(2)).join("-");
  const key = (i: number) => "tetrad.match." + i;
  let slot = 1,
    saved: boolean[] = [],
    names = ["Seat 1", "Seat 2", "Seat 3", "Seat 4"],
    format = "teams",
    seed = random(),
    dealer = 3;
  $: seats = format === "teams" ? 4 : Number(format);
  let worker: Worker,
    sequence = 0,
    busy = false,
    error = "",
    warning = "";
  let state: Update | undefined;
  let modal: HTMLDialogElement,
    hand: HTMLDivElement,
    inspection = "",
    draft: ActionSpec | undefined;
  let panel:
    | "files"
    | "history"
    | "decision"
    | "play"
    | "inspect"
    | "concede"
    | "classes"
    | "new"
    | "rematch"
    | null = null;
  $: view = state?.view;
  $: me = view?.players.find((p) => p.id === view?.you);
  $: finished = view?.phase === "finished";
  $: choosing = view?.phase === "classSelect";
  $: events = state?.history ?? [];
  $: fieldClass = state?.field?.classId ?? "inert";
  $: specFor = (type: Action["type"], card?: string) =>
    state?.legal.find((a) => a.type === type && a.card === card);

  function refresh() {
    try {
      saved = [1, 2, 3].map((i) => !!localStorage.getItem(key(i)));
    } catch {
      warning = "Storage unavailable. Export a file before leaving.";
    }
  }
  function send(request: Request) {
    if (busy) return;
    busy = true;
    error = "";
    worker.postMessage({ ...request, id: ++sequence, version: state?.version ?? 0 });
  }
  function submit(action: Action) {
    send({ type: "submit", action });
  }
  function open(p: typeof panel) {
    error = "";
    panel = p;
    modal.showModal();
    modal.scrollTop = 0;
  }
  function inspect(id: string) {
    inspection = id;
    open("inspect");
  }
  function play(a: ActionSpec) {
    draft = a;
    open("play");
  }
  function start() {
    send({
      type: "setup",
      seed,
      config: {
        players: names.slice(0, seats).map((name, i) => ({ id: "p" + i, name })),
        dealerSeat: Math.min(dealer, seats - 1),
        mode: format === "teams" ? "teams" : "ffa",
      },
    });
  }
  async function handle({ data }: MessageEvent<Response>) {
    busy = false;
    if (data.type === "error") {
      error = data.message;
      return;
    }
    if (data.type === "saved") {
      if (data.download) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([data.json], { type: "application/json" }));
        a.download = "tetrad-match.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      } else
        try {
          localStorage.setItem(key(slot), data.json);
          warning = "";
          refresh();
        } catch {
          warning = "Autosave failed. Export a file before leaving.";
        }
      return;
    }
    const previous = state?.view;
    const changed = data.version !== state?.version;
    modal.close();
    panel = null;
    inspection = "";
    draft = undefined;
    state = data;
    if (changed) send({ type: "save", download: false });
    await tick();
    theatre.show(data, previous);
    if (data.view?.decision) open("decision");
    if (!data.view || data.view.phase === "finished") window.scrollTo(0, 0);
  }
  function storage(remove = false) {
    try {
      if (remove) {
        if (confirm("Delete autosave " + slot + "?")) localStorage.removeItem(key(slot));
        refresh();
      } else send({ type: "restore", json: localStorage.getItem(key(slot)) ?? "" });
    } catch {
      error = "Browser storage is unavailable.";
    }
  }
  async function load(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    if (file.size > LIMIT) {
      error = "Match file exceeds 4 MiB.";
      return;
    }
    try {
      send({ type: "restore", json: await file.text() });
    } catch {
      error = "Unable to read file.";
    }
  }
  // Only the public deck back survives handoff. Reuse one WebGL context.
  const surface = document.createElement("div");
  surface.className = "stage";
  let board: ReturnType<typeof stage> | undefined;
  function deck(host: HTMLElement) {
    host.append(surface);
    board ??= stage(surface);
    board
      .then((b) => b.deal())
      .catch(() => {
        surface.textContent = "Tetrad";
      });
  }
  function step(n: number) {
    hand.scrollBy({ left: n * ((hand.querySelector("button")?.offsetWidth ?? 160) + 12) });
  }
  onMount(() => {
    refresh();
    worker = new Worker(new URL("./match.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = handle;
    worker.onerror = () => {
      busy = false;
      error = "Match worker stopped. Reload and restore your last save.";
    };
    return () => {
      worker.terminate();
      board?.then((b) => b.destroy()).catch(() => {});
    };
  });
</script>

<main class="match" class:sanctum={!view} aria-busy={busy}>
  <header>
    <h1>✦ Tetrad</h1>
    <nav>
      <Theatre bind:this={theatre} />
      {#if state}<button onclick={() => open("new")}>New match</button>{/if}
      <button onclick={() => open("files")}>Saves · {slot}</button>
    </nav>
  </header>
  {#if warning}<div class="warning">{warning}</div>{/if}
  {#if error && !panel}<div role="alert">{error}</div>{/if}
  {#if !state}
    <section class="lobby">
      <div class="fan" aria-hidden="true">
        {#each ["blue-4", "red-1", "yellow-2", "green-1"] as art}<img
            src={"./reference/" + art + "-art.webp"}
            alt=""
          />{/each}
      </div>
      <div class="kicker">Local play · Shared screen</div>
      <h2>Gather the table</h2>
      <form
        onsubmit={(e) => {
          e.preventDefault();
          start();
        }}
      >
        <label>
          Match<select
            bind:value={format}
            onchange={(e) =>
              (dealer = e.currentTarget.value === "teams" ? 3 : Number(e.currentTarget.value) - 1)}
          >
            <option value="teams">Four players · Teams</option>
            {#each [2, 3, 4] as n}<option value={String(n)}>
                {n} players · Free for all
              </option>{/each}
          </select>
        </label>
        <div class="choices">
          {#each names.slice(0, seats) as _, i}
            <label>
              Seat {i + 1}{format === "teams" ? " · Team " + (i % 2 ? "B" : "A") : ""}<input
                required
                maxlength="28"
                bind:value={names[i]}
              />
            </label>
          {/each}
        </div>
        <label>
          Dealer<select bind:value={dealer}>
            {#each names.slice(0, seats) as name, i}<option value={i}>{name}</option>{/each}
          </select>
        </label>
        <details>
          <summary>Deal seed</summary><input
            aria-label="Deal seed"
            required
            maxlength="48"
            pattern="[a-zA-Z0-9_\-]+"
            bind:value={seed}
          />
        </details>
        <p>The seat after the dealer starts. Pass the device for each private choice.</p>
        {#if saved[slot - 1]}<button type="button" onclick={() => storage()}>
            Resume slot {slot}
          </button>{/if}
        <button class="primary" disabled={busy}>
          {saved[slot - 1] ? "Replace slot " + slot + " and deal" : "Deal cards"}
        </button>
      </form>
      <a href="?inspector">Opening inspector · Gallery &amp; v1 files</a>
    </section>
  {:else if !view}
    <section class="lobby passing">
      <div class="kicker">Hands hidden</div>
      <h2>Pass to {state.name}</h2>
      <p>Only {state.name} should see the next screen.</p>
      <button
        class="primary"
        disabled={busy}
        onclick={() => send({ type: "ready", player: state!.owner! })}
      >
        Reveal hand
      </button>
    </section>
  {:else}
    {#if finished}
      <section class="result">
        <div class="kicker">
          Match complete · {view.mode === "teams" ? "Teams" : "Free for all"}
        </div>
        <h2>{view.winner ? label(view, view.winner) + " wins" : "Draw"}</h2>
        <p>
          {view.players.some((p) => p.status === "won") ? "Empty hand" : "Last standing"} · {events.filter(
            (e) => e.type === "TurnStarted",
          ).length} turns
        </p>
        <button class="primary" onclick={() => open("rematch")}>Rematch</button>
      </section>
    {/if}
    {#if !choosing}
      <div class="roster">
        {#each view.players as p}
          {@const place = view.placements.indexOf(p.id)}
          {@const won =
            view.mode === "teams" ? view.winner === "team" + (p.seat % 2) : view.winner === p.id}
          <section
            class:current={!finished && p.id === view.turn.activePlayer}
            class:out={p.status !== "active" && !won}
          >
            <img src={portrait(p.classId!)} alt="" />
            <div>
              <strong>
                {view.mode === "teams" ? (p.seat % 2 ? "B" : "A") + " · " : ""}{p.name}
              </strong>
              <small>{CLASSES[p.classId as ClassId].name} · {p.handCount} cards</small>
              <meter min="0" max={p.maxHp} value={p.hp} aria-label={p.name + " health"}></meter>
              <small>{p.hp}/{p.maxHp} HP {place >= 0 ? "· #" + (place + 1) : ""}</small>
              {#if finished || p.status !== "active"}<b>
                  {won ? "Victory" : finished ? "Defeat" : ""}
                  {p.status !== "active" ? p.status : ""}
                </b>{/if}
              {#each p.statuses as s}<small>
                  {label(view, s.key)} · {label(view, s.source)}
                </small>{/each}
              {#if !finished && p.id !== view.you && p.hand}<small>
                  Revealed · {p.hand.map(title).join(", ")}
                </small>{/if}
            </div>
          </section>
        {/each}
      </div>
    {/if}
    <div class="center">
      <div class="stack">
        <div class="small">Deck · {view.drawPileCount}</div>
        <div use:deck></div>
      </div>
      <div class="played">
        <div class="small">
          {state.field
            ? label(view, state.field.actor) +
              (state.field.copied ? " · copied " + state.field.copied : "")
            : "Opening · inert"} · {suit(view.activeColor)}
          {view.activeNumber ?? ""} · {view.underPileCount} under
        </div>
        {#if view.topCard}<Card id={view.topCard} selected={fieldClass} {inspect} />{/if}
      </div>
      {#if !choosing}
        <section class="recent">
          <button onclick={() => open("history")}>Combat history ›</button>
          {#each events.filter((e) => e.type !== "TurnEnded").slice(-4) as e}<small>
              {describe(view, e)}
            </small>{/each}
        </section>
      {/if}
    </div>
    {#if !finished && me}
      <div class="bar">
        <div>
          <strong>{me.name} · {me.handCount} cards</strong>
          <small>
            {choosing
              ? "Choose after inspecting your hand"
              : (view.turn.direction === 1 ? "↻" : "↺") +
                " " +
                label(view, view.turn.activePlayer) +
                "’s turn · " +
                label(view, view.turn.actingPlayer) +
                " controls"}
          </small>
        </div>
        {#if view.decision}
          <button class="primary" onclick={() => open("decision")}>Resolve decision</button>
        {:else if choosing}
          <button class="primary" onclick={() => open("classes")}>Choose class</button>
        {:else}
          {#if specFor("drawCard")}<button
              class="primary"
              onclick={() => submit({ type: "drawCard", player: view!.you })}
            >
              Draw card
            </button>{/if}
          {#if specFor("endTurn")}<button
              class="primary"
              onclick={() => submit({ type: "endTurn", player: view!.you })}
            >
              End turn
            </button>{/if}
          {#if specFor("concede")}<button onclick={() => open("concede")}>Concede</button>{/if}
        {/if}
        <button aria-label="Previous card" onclick={() => step(-1)}>‹</button>
        <button aria-label="Next card" onclick={() => step(1)}>›</button>
      </div>
      <div class="hand" bind:this={hand}>
        {#each me.hand ?? [] as id (id)}
          {@const normal = specFor("playCard", id)}
          {@const anytime = specFor("anytime", id)}
          <div class="slot" data-card={id}>
            <Card {id} selected={me.classId} {inspect} />
            {#if !view.decision && !choosing}
              <div>
                {#if normal}<button
                    class="primary"
                    aria-label={"Play " + title(id)}
                    onclick={() => play(normal)}
                  >
                    Play
                  </button>
                {:else}<small>{view.locked.includes(id) ? "Curse locked" : "No match"}</small>{/if}
                {#if anytime}<button onclick={() => play(anytime)}>Discard</button>{/if}
              </div>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  {/if}
</main>

<dialog
  class="options"
  bind:this={modal}
  onclose={() => {
    if (!modal.open) panel = null;
  }}
  aria-label="Match options"
>
  <button class="close" aria-label="Close" onclick={() => modal.close()}>×</button>
  {#if panel === "files"}
    <h2>Local saves</h2>
    <p>
      Each action autosaves to the selected slot. Files and browser storage reveal all hands through
      replay.
    </p>
    <label>
      Slot<select bind:value={slot}>
        {#each [1, 2, 3] as n}<option value={n}>
            {n} · {saved[n - 1] ? "Saved" : "Empty"}
          </option>{/each}
      </select>
    </label>
    <button disabled={!saved[slot - 1]} onclick={() => storage()}>Restore</button>
    <button disabled={!saved[slot - 1]} onclick={() => storage(true)}>Delete</button>
    {#if state}
      <button onclick={() => send({ type: "save", download: false })}>Save now</button>
      <button onclick={() => send({ type: "save", download: true })}>Export match</button>
    {/if}
    <label>
      Import match or room log<input
        type="file"
        accept=".json,.jsonl"
        onchange={(e) => load(e.currentTarget)}
      />
    </label>
  {:else if panel === "new"}
    <h2>Leave this table?</h2>
    <p>Export first if you need a separate copy.</p>
    <button onclick={() => location.reload()}>Return to setup</button>
  {:else if panel === "rematch"}
    <h2>Deal again?</h2>
    <p>Same seats and dealer, fresh deck and classes. This replaces the selected autosave.</p>
    <button onclick={() => send({ type: "rematch", seed: random() })}>Deal rematch</button>
  {:else if view}
    {#if panel === "classes"}
      <h2>{me?.name} · Choose class</h2>
      <div class="choices">
        {#each Object.values(CLASSES) as c}
          <button
            class={c.color}
            onclick={() => submit({ type: "chooseClass", player: view!.you, classId: c.id })}
          >
            <img src={portrait(c.id)} alt="" />{c.name}<small>
              {c.color} · {c.parity} · {c.maxHp} HP
            </small>
          </button>
        {/each}
      </div>
      <p>Classes reveal together. Duplicates allowed.</p>
    {:else if panel === "inspect"}
      {@const detail = describeCard(
        inspection,
        inspection === view.topCard ? fieldClass : me?.classId,
      )}
      <h2>{detail.label}</h2>
      <img alt={detail.label} src={"./reference/" + face(inspection) + "-art.webp"} />
      <h3>{detail.name}</h3>
      <p>{detail.text}</p>
    {:else if panel === "play" && draft}
      <Play spec={draft} {view} {submit} />
    {:else if panel === "decision" && view.decision}
      {#key view.decision.id}
        <div class="kicker">{me?.name} · Decision</div>
        {#each events
          .filter( (e) => ["DiceRolled", "WishRolled", "Attack", "CardPlayed", "AbilityTriggered"].includes(e.type) )
          .slice(-3) as e}<p>{describe(view, e)}</p>{/each}
        <Decision {view} {submit} />
      {/key}
    {:else if panel === "history"}
      <h2>Combat history</h2>
      <ol>
        {#each events as e}<li>{e.private ? "Private · " : ""}{describe(view, e)}</li>{/each}
      </ol>
    {:else if panel === "concede"}
      <h2>{me?.name}, concede this match?</h2>
      <p>Your hand is discarded and you leave play.</p>
      <button onclick={() => submit({ type: "concede", player: view!.you })}>
        Confirm concession
      </button>
    {/if}
  {/if}
  {#if error}<p role="alert">{error}</p>{/if}
</dialog>
