<script lang="ts">
  import Card from "./Card.svelte";
  import { onMount } from "svelte";
  import { buildDeck, CLASSES, type PlayerView, type ClassId } from "@tetrad/engine";
  import { describeCard, face, title } from "./face";
  import { stage } from "./stage";
  import type { Command, Response } from "./session";

  const collection = [...new Map(buildDeck().map((c) => [face(c.id), c.id])).values()];
  let gallery = false;
  let host: HTMLDivElement;
  let hand: HTMLDivElement;
  let dealId = 0;
  let previous = false,
    next = false;
  $: if (view) requestAnimationFrame(scrollState);
  function scrollState() {
    if (!hand) return;
    previous = hand.scrollLeft > 1;
    next = hand.scrollWidth - hand.clientWidth - hand.scrollLeft > 1;
  }
  function step(direction: number) {
    const first = hand.querySelector("button");
    if (first) hand.scrollBy({ left: direction * (first.offsetWidth + 12) });
  }
  function inspect(id: string, browse = false) {
    gallery = browse;
    inspected = id;
    open("inspect");
  }
  let modal: HTMLDialogElement;
  let input: HTMLInputElement;
  let worker: Worker;
  let board: Awaited<ReturnType<typeof stage>>;
  let view: PlayerView | undefined;
  let seed = "SABLE",
    draft = "",
    error = "",
    inspected = "";
  function browseBy(delta: number) {
    const index = collection.indexOf(inspected);
    inspected = collection[(index + delta + collection.length) % collection.length];
  }
  let count = 0,
    elapsed = 0;
  let panel: "deal" | "inspect" | "class" | "session" | "stats" = "deal";
  let stats = { renderer: "", fps: 0 };
  $: me = view?.players.find((p) => p.id === view?.you);
  function send(cmd: Command) {
    error = "";
    worker.postMessage(cmd);
  }
  function open(which: typeof panel) {
    error = "";
    panel = which;
    draft = seed;
    if (board) stats = board.metrics();
    modal.showModal();
  }
  function handle({ data }: MessageEvent<Response>) {
    if (data.type === "error") {
      error = data.message;
      return;
    }
    if (data.type === "saved") {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([data.json], { type: "application/json" }));
      a.download = "tetrad-" + seed + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return;
    }
    const animate =
      data.count === 0 || seed !== data.seed || view?.you !== data.view.you || data.count < count;
    view = data.view;
    seed = data.seed;
    count = data.count;
    elapsed = data.elapsed;
    if (animate) {
      dealId++;
      board?.deal();
      hand.scrollLeft = 0;
    }
    modal.close();
  }
  async function load() {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    if (file.size > 16384) {
      error = "Opening files must be under 16 KiB";
      return;
    }
    try {
      send({ type: "load", json: await file.text() });
    } catch {
      error = "Cannot read opening";
    }
  }
  function choose(id: ClassId) {
    send({ type: "choose", classId: id });
  }
  onMount(() => {
    let gone = false;
    worker = new Worker(new URL("./engine.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = handle;
    worker.onerror = () => {
      error = "Engine worker failed to start";
    };
    const sizeObserver = new ResizeObserver(scrollState);
    sizeObserver.observe(hand);
    stage(host)
      .then((result) => {
        if (gone) {
          result.destroy();
          return;
        }
        board = result;
        send({ type: "deal", seed });
      })
      .catch((e) => {
        error = "Renderer failed to start: " + e.message;
      });
    return () => {
      gone = true;
      sizeObserver.disconnect();
      worker.terminate();
      board?.destroy();
    };
  });
</script>

<main>
  <header>
    <h1>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path
          d="M24 2 46 24 24 46 2 24Z M24 8 40 24 24 40 8 24Z"
          fill="none"
          stroke="currentColor"
        /><path fill="currentColor" d="M24 0 Q26 22 48 24 Q26 26 24 48 Q22 26 0 24 Q22 22 24 0" />
      </svg>Tetrad
    </h1>
    <nav>
      <a href="./" style="color:var(--gold)">Play locally</a>
      <button
        class="square"
        aria-label="Card gallery"
        title="Card gallery"
        onclick={() => inspect(collection[0], true)}
      >
        <svg viewBox="0 0 24 24"><path d="M3 4q5-2 9 1 4-3 9-1v16q-5-2-9 0-4-2-9 0zM12 5v15" /></svg>
      </button>
      <button class="square" aria-label="Performance" onclick={() => open("stats")}>
        <svg viewBox="0 0 24 24"><path d="M2 12h5l3-9 4 18 3-9h5" /></svg>
      </button>
      <button class="square" aria-label="Opening files" onclick={() => open("session")}>
        <svg viewBox="0 0 24 24"><path d="M3 5h7l2 3h9v12H3Z M3 11h18" /></svg>
      </button>
    </nav>
    <section class="caption">
      <div class="kicker">Opening inspector</div>
      <h2>{count === 4 ? "Classes revealed" : "Opening deal"}</h2>
    </section>
  </header>
  <div class="play">
    <svg class="seal" viewBox="-400 -400 800 800" aria-hidden="true">
      {#each [251, 263, 306, 312, 365, 374] as r}<circle {r} />{/each}
      {#each Array(24) as _, i}
        <g transform={"rotate(" + i * 15 + ")"}>
          <path d="M0 -374Q82 -301 0 -251Q-82 -301 0 -374ZM0 -365L35 -307L0 -263L-35 -307Z" />
          <path d="M0 -323L6 -308L0 -293L-6 -308Z" fill="currentColor" />
        </g>
      {/each}
      {#each Array(120) as _, i}<path transform={"rotate(" + i * 3 + ")"} d="M0 -247V-238" />{/each}
    </svg>
    <div class="field">
      <div class="stack">
        <div class="small">Deck · {view?.drawPileCount ?? "…"}</div>
        <div class="stage" bind:this={host}></div>
      </div>
      <div class="played">
        <div class="small">Field</div>
        {#if view?.topCard}
          <Card id={view.topCard} {inspect} />
        {/if}
      </div>
    </div>
    <div class="hand-title">
      <span class="small">{me?.name ?? "Dealing"} · {me?.hand?.length ?? 0} cards</span>
      {#if previous || next}
        <button aria-label="Previous card" disabled={!previous} onclick={() => step(-1)}>‹</button>
        <button aria-label="Next card" disabled={!next} onclick={() => step(1)}>›</button>
      {/if}
    </div>
    <div class="hand" bind:this={hand} onscroll={scrollState}>
      {#key dealId}
        {#each me?.hand ?? [] as id, i (id)}
          <div class="slot" style:animation-delay={i * 40 + "ms"}>
            <Card {id} selected={me?.classId} {inspect} />
          </div>
        {/each}
      {/key}
    </div>
  </div>
  <footer>
    <div class="seats">
      <span class="small">Seat</span>
      {#each view?.players ?? [] as p, i}
        <button
          aria-label={p.name}
          aria-pressed={view?.you === p.id}
          onclick={() => send({ type: "seat", index: i })}
        >
          {i + 1}
        </button>
      {/each}
    </div>
    <button class="primary" disabled={!view} onclick={() => open("class")}>
      {count === 4 ? "View classes" : me?.classId ? CLASSES[me.classId as ClassId].name : "Choose class"}
    </button>
    <div class="controls">
      <button
        class="square"
        aria-label="Replay opening"
        title="Reset class picks and replay this deal"
        onclick={() => send({ type: "restart" })}
      >
        <svg viewBox="0 0 24 24"><path d="M4 5v6h6 M4 11a8 8 0 1 1 1 6" /></svg>
      </button>
      <button class="secondary" onclick={() => open("deal")}>New deal</button>
    </div>
  </footer>
  {#if error && !modal?.open}<p role="alert">{error}</p>{/if}
</main>

<dialog bind:this={modal} aria-label="Table options">
  <button class="close" aria-label="Close" onclick={() => modal.close()}>×</button>
  {#if panel === "inspect"}
    {@const detail = describeCard(
      inspected,
      gallery || view?.topCard === inspected ? null : me?.classId,
    )}
    {#if gallery}
      <div class="gallery-nav">
        <button class="square" aria-label="Previous painting" onclick={() => browseBy(-1)}>‹</button>
        <select
          aria-label="Card gallery selection"
          value={inspected}
          onchange={(e) => (inspected = e.currentTarget.value)}
        >
          {#each collection as id}<option value={id}>{title(id)}</option>{/each}
        </select>
        <button class="square" aria-label="Next painting" onclick={() => browseBy(1)}>›</button>
      </div>
      <p>{collection.indexOf(inspected) + 1} of {collection.length}</p>
    {/if}
    <div aria-live="polite">
      <h2>{detail.label}</h2>
      <img
        class="painting"
        src={"./reference/" + face(inspected) + "-art.webp"}
        alt={detail.label + " illustration"}
      />
      <h3>{detail.name}</h3>
      {#if detail.actor}<span class="kicker">{detail.actor}</span>{/if}
      <p>{detail.text}</p>
    </div>
  {:else if panel === "class"}
    <div class="kicker">{me?.name} · {count} of 4 chosen</div>
    <h2>{count === 4 ? "Classes revealed" : me?.classId ? "Class chosen" : "Choose class"}</h2>
    {#if count === 4}
      {#each view?.players ?? [] as p}<p>
          {p.name} · {CLASSES[p.classId as ClassId].name} · {p.hp} HP
        </p>{/each}
      <p>Opening complete. Combat is outside this preview.</p>
    {:else if me?.classId}
      <p>
        {CLASSES[me.classId as ClassId].name} locked in. Switch seats to choose the remaining classes.
      </p>
    {:else}
      <div class="choices">
        {#each Object.values(CLASSES) as c}
          <button class={c.color} onclick={() => choose(c.id)}>
            {c.name}<small>{c.color} · {c.parity} · {c.maxHp} HP</small>
          </button>
        {/each}
      </div>
      <p>Choose once per seat. Classes reveal together.</p>
    {/if}
  {:else if panel === "stats"}
    <h2>Performance</h2>
    <p>{stats.renderer}</p>
    <p>{stats.fps || "—"} FPS during deal</p>
    <p>Last engine update · {elapsed.toFixed(2)} ms</p>
    <p>Rendering pauses when the table is still.</p>
  {:else if panel === "deal"}
    <h2>New deal</h2>
    <form
      onsubmit={(e) => {
        e.preventDefault();
        send({ type: "deal", seed: draft });
      }}
    >
      <label>
        Deal seed<input required pattern="[a-zA-Z0-9_\-]+" bind:value={draft} maxlength="48" />
      </label>
      <p>Use the same seed to reproduce a hand. Dealing clears all class choices.</p>
      <button
        class="secondary"
        type="button"
        onclick={() =>
          (draft = crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase())}
      >
        Randomize
      </button>
      <button class="primary">Deal cards</button>
    </form>
  {:else}
    <h2>Opening files</h2>
    <p>Seed {seed} · {count} of 4 classes chosen</p>
    <p>
      Save the seed and all class picks, or replace this opening with a saved file. Local files reveal
      all hands through replay.
    </p>
    <input hidden type="file" accept=".json" bind:this={input} onchange={load} />
    <button class="secondary" onclick={() => input.click()}>Load file</button>
    <button class="primary" onclick={() => send({ type: "save" })}>Save file</button>
  {/if}
  {#if error}<p role="alert">{error}</p>{/if}
</dialog>
