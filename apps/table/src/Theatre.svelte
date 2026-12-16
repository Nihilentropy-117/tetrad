<script lang="ts">
  import { onMount, tick } from "svelte";
  import type { PlayerView } from "@tetrad/engine";
  import type { Update } from "./match";
  import { score } from "./score";
  import { sparks } from "./sparks";
  import { face, title } from "./face";
  import { label } from "./history";
  let canvas: HTMLCanvasElement, settings: HTMLDialogElement, flight: HTMLDivElement;
  let audio: ReturnType<typeof score> | undefined, fire: ReturnType<typeof sparks> | undefined;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let volume = 60,
    ambience = 32,
    mute = false,
    motion = true,
    limited = reduced.matches,
    failed = false;
  let landing: DOMRect | undefined;
  let signature = "";
  let card = "",
    accent = "#ffc46b",
    caption = "",
    roll: number[] = [],
    summary = "",
    heal = false;
  let generation = 0,
    timers: number[] = [];
  const rotations = [
    "",
    "rotateY(90deg)",
    "rotateX(90deg)",
    "rotateX(-90deg)",
    "rotateY(-90deg)",
    "rotateY(180deg)",
  ];
  function update() {
    audio?.update(mute ? 0 : volume, mute ? 0 : ambience);
    document.querySelector(".match")?.classList.toggle("quiet", !motion || limited);
    fire?.enable(motion && !limited);
    try {
      localStorage.setItem(
        "tetrad.presentation",
        JSON.stringify({ volume, ambience, mute, motion }),
      );
    } catch {}
  }
  function wake() {
    if (mute || failed) return;
    try {
      if (!audio) {
        audio = score();
        audio.update(volume, ambience);
      }
      audio.wake();
    } catch {
      failed = true;
    }
  }
  function press(e: MouseEvent) {
    const button = (e.target as Element)?.closest("button");
    if (!button) return;
    const slot = button.closest(".slot");
    if (slot) landing = slot.getBoundingClientRect();
    wake();
    audio?.cue("tap");
  }
  function clear() {
    generation++;
    timers.forEach((t) => clearTimeout(t));
    timers = [];
    card = caption = summary = "";
    roll = [];
  }
  function later(fn: () => void, ms: number) {
    timers.push(window.setTimeout(fn, ms));
  }
  function visibility() {
    if (document.hidden) audio?.pause();
    else if (!mute) audio?.wake();
  }
  function prefer() {
    clear();
    limited = reduced.matches;
    update();
  }
  onMount(() => {
    try {
      const prefs = JSON.parse(localStorage.getItem("tetrad.presentation") || "{}");
      if (Number.isFinite(prefs.volume)) volume = prefs.volume;
      if (Number.isFinite(prefs.ambience)) ambience = prefs.ambience;
      mute = prefs.mute === true;
      motion = prefs.motion !== false;
    } catch {}
    fire = sparks(canvas);
    update();
    document.addEventListener("click", press, true);
    document.addEventListener("visibilitychange", visibility);
    reduced.addEventListener("change", prefer);
    return () => {
      clear();
      fire?.destroy();
      audio?.destroy();
      document.removeEventListener("click", press, true);
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", prefer);
    };
  });
  function toggle() {
    mute = !mute;
    wake();
    update();
  }
  export async function show(data: Update, previous?: PlayerView) {
    clear();
    const token = generation;
    const cues = data.cues ?? [],
      animated = motion && !limited;
    const origin = landing;
    landing = undefined;
    const won = cues.some((e) => e.type === "GameEnded");
    if (!previous && data.view?.you) {
      audio?.cue("deal");
      if (animated) {
        const deck = document.querySelector(".stack")?.getBoundingClientRect();
        document.querySelectorAll<HTMLElement>(".hand .slot").forEach((slot, i) => {
          const b = slot.getBoundingClientRect();
          if (!deck || b.left > innerWidth) return;
          slot.animate(
            [
              {
                transform: `perspective(900px) translate(${deck.x - b.x}px,${deck.y - b.y}px) rotateY(145deg) rotateZ(-22deg) scale(.52)`,
                opacity: 0,
              },
              { opacity: 1, offset: 0.28 },
              {
                transform: "perspective(900px) translate(0,0) rotateY(0deg) rotateZ(0deg) scale(1)",
                opacity: 1,
              },
            ],
            {
              duration: 580,
              delay: i * 52,
              easing: "cubic-bezier(.18,.72,.18,1)",
              fill: "backwards",
            },
          );
        });
      }
    }
    if (!cues.length || !previous) return;
    const played = cues.find((e) => e.type === "CardPlayed" || e.type === "AnytimeDiscard");
    const ability = cues.find((e) => e.type === "AbilityTriggered");
    signature = String(ability?.classId ?? "");
    const hits = cues.filter((e) => e.type === "DamageDealt" || e.type === "Healed");
    const dice = cues.filter((e) => e.type === "DiceRolled" && Array.isArray(e.faces));
    const drawn = cues.some((e) => e.type === "DrewCard");
    heal = hits.length > 0 && hits.every((e) => e.type === "Healed");
    if (played) audio?.cue("play");
    else if (drawn) audio?.cue("draw");
    if (ability || cues.some((e) => e.type === "ClassesRevealed")) audio?.cue("magic", signature);
    if (dice.length) audio?.cue("dice");
    if (hits.length) audio?.cue(heal ? "heal" : "hit");
    if (won) audio?.cue("win");
    if (!animated) return;
    card = played ? String(played.card) : "";
    const shades: Record<string, string> = {
      blue: "#77cfff",
      red: "#ff653d",
      green: "#5affbb",
      yellow: "#ffd353",
      wild: "#cd91ff",
    };
    accent = heal ? "#5affbb" : (shades[card.split("-")[0]] ?? "#ffc46b");
    caption = String(ability?.name ?? (card ? title(card) : ""));
    roll = ((dice[0]?.faces as number[]) ?? []).slice(0, 6);
    summary = hits
      .slice(0, 3)
      .map(
        (e) =>
          label(previous, e.tgt ?? e.target) +
          " " +
          (e.type === "Healed" ? "+" : "−") +
          e.amount +
          " HP",
      )
      .join("   ·   ");
    if (!summary && cues.some((e) => e.type === "DamagePrevented")) summary = "Damage prevented";
    if (!summary && cues.some((e) => e.type === "OrderReversed")) summary = "Order reversed";
    if (!summary && dice.length) summary = "Roll   " + dice[0].total;
    if (drawn && !card) {
      const last = document.querySelector<HTMLElement>(".hand .slot:last-child");
      const from = document.querySelector(".stack")?.getBoundingClientRect();
      if (last && from && data.view?.you === previous.you && !data.view.decision) {
        const b = last.getBoundingClientRect();
        last.animate(
          [
            {
              transform: `perspective(850px) translate(${from.x - b.x}px,${from.y - b.y}px) rotateY(-170deg) scale(.6)`,
            },
            { transform: "perspective(850px) rotateY(0deg) scale(1)" },
          ],
          { duration: 580, easing: "ease-out" },
        );
      }
    }
    await tick();
    if (token !== generation) return;
    if (card && flight) {
      const b = flight.getBoundingClientRect();
      const dx = (origin ? origin.x + origin.width / 2 : innerWidth / 2) - b.x - b.width / 2,
        dy = (origin?.y ?? innerHeight) - b.y;
      flight.animate(
        [
          { transform: `translate(${dx}px,${dy}px) rotateZ(-14deg) scale(.74)` },
          { transform: "translateZ(170px) rotateY(205deg) rotateZ(12deg)", offset: 0.52 },
          { transform: "rotateY(360deg)" },
        ],
        { duration: 490, easing: "cubic-bezier(.2,.64,.33,1)" },
      );
    }
    if (signature)
      for (let j = 0; j < 12; j++)
        later(
          () => {
            const angle = (j * Math.PI) / 6,
              r = Math.min(innerWidth * 0.29, innerHeight * 0.19);
            fire?.burst(
              innerWidth / 2 + r * Math.cos(angle),
              innerHeight * 0.26 + r * Math.sin(angle),
              accent,
              10,
            );
          },
          415 + j * 32,
        );
    if (card || hits.length || ability)
      later(() => fire?.burst(innerWidth / 2, innerHeight * 0.27, accent, ability ? 155 : 90), 420);
    if (won)
      for (const delay of [100, 570, 1050])
        later(() => {
          for (const x of [0.12, 0.88])
            fire?.burst(innerWidth * x, innerHeight, "#ffcd66", 92, true);
        }, delay);
    later(clear, 1900);
  }
</script>

<button
  class="mix"
  aria-label="Sound and effects"
  title="Sound and effects"
  onclick={() => settings.showModal()}
>
  {mute ? "♩ ×" : "♫"}
</button>
<dialog class="options mixer" bind:this={settings}>
  <button class="close" aria-label="Close settings" onclick={() => settings.close()}>×</button>
  <h2>Sound &amp; effects</h2>
  <button onclick={toggle}>{mute ? "Unmute" : "Mute all"}</button>
  <label>
    Effects<input
      type="range"
      min="0"
      max="100"
      bind:value={volume}
      oninput={() => tick().then(update)}
    />{volume}
  </label>
  <label>
    Ambience<input
      type="range"
      min="0"
      max="100"
      bind:value={ambience}
      oninput={() => tick().then(update)}
    />{ambience}
  </label>
  <button
    class:enabled={motion && !limited}
    disabled={limited}
    onclick={() => {
      motion = !motion;
      clear();
      update();
    }}
  >
    {limited ? "System reduced motion" : motion ? "Full motion" : "Reduced motion"}
  </button>
  {#if failed}<p>Audio unavailable in this browser.</p>{/if}
</dialog>
<canvas class="embers" bind:this={canvas} aria-hidden="true"></canvas>
{#if card || roll.length || summary}
  <div class="spectacle" class:heal style:--a={accent} aria-hidden="true">
    {#if card}
      <div class="nova"></div>
      {#if signature}
        <svg
          class={"invoke " + signature}
          viewBox="-160 -160 320 320"
          fill="none"
          stroke="currentColor"
        >
          <circle r="136" /><circle r="123" stroke-width="6" stroke-dasharray="2 9" />
          {#each Array(8) as _, i}
            <g transform={"rotate(" + i * 45 + ")"}>
              <path d="M0 -152L9 -129L0 -101L-9 -129Z M0 -116L0 -79" />
              <path d="M0 -108L76 76L-108 0L76 -76Z" opacity=".42" />
            </g>
          {/each}
          {#if signature === "zerker" || signature === "thief"}
            {#each [-25, 0, 25] as n}<path
                fill="currentColor"
                transform={"translate(" + n + " 0)"}
                d="M-131 120Q-26 -24 131 -120 Q-13 -5 -131 120"
              />{/each}
          {:else if signature === "sorcerer" || signature === "warlock"}
            {#each [0, 90, 180, 270] as n}<path
                stroke-width="3"
                transform={"rotate(" + n + ")"}
                d="M0 -159L-21 -117L-9 -122L-36 -74L-24 -82L0 0"
              />{/each}
          {:else if signature === "priest" || signature === "paladin"}
            <path stroke-width="12" d="M0 -126V126M-126 0H126" />
          {:else}
            {#each [0, 60, 120, 180, 240, 300] as n}<path
                transform={"rotate(" + n + ")"}
                d="M0 -144 Q104 -92 0 0 Q-41 -69 0 -144"
                stroke-width="3"
              />{/each}
          {/if}
        </svg>
      {/if}
      <div class="flight" bind:this={flight}>
        <img alt="" src={"./reference/" + face(card) + "-art.webp"} />
        <div class="reverse">✦</div>
      </div>
      <strong>{caption}</strong>
    {/if}
    <div class="dice">
      {#each roll as n, i}
        <div class="die" style:--rest={rotations[n]} style:animation-delay={i * 34 + "ms"}>
          {#each ["", "rotateY(-90deg)", "rotateX(-90deg)", "rotateX(90deg)", "rotateY(90deg)", "rotateY(180deg)"] as rot, j}
            <span style:transform={rot + " translateZ(15px)"}>{String.fromCharCode(9856 + j)}</span>
          {/each}
        </div>
      {/each}
    </div>
    {#if summary}<b>{summary}</b>{/if}
  </div>
{/if}
