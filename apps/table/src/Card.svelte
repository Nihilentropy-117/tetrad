<script lang="ts">
  import { describeCard, face } from "./face";
  export let id: string;
  export let selected: string | null | undefined = undefined;
  export let inspect: (id: string) => void;
  $: info = describeCard(id, selected);
</script>

<button
  class={"hit " + info.color}
  aria-label={"Inspect " + info.label}
  aria-describedby={"rules-" + id}
  onclick={() => inspect(id)}
>
  <span class="identity">
    <span class="rank" class:double={Number(info.rank) > 9} aria-hidden="true">
      {info.rank ?? "✦"}
    </span>
    <span class="crest">{info.frameClass ?? (info.rank === null ? "Tetrad" : info.special ?? "Tetrad")}</span>
    <span class="orb" aria-hidden="true"></span>
  </span>
  <span class="illustration">
    <img src={"./reference/" + face(id) + "-art.webp"} alt="" />
    {#if info.special && info.frameClass}
      <span class="kind">{info.special}</span>
    {/if}
  </span>
  <span class="copy" id={"rules-" + id}>
    <strong>{info.name}</strong>
    <span>{info.text}</span>
  </span>
</button>

<style>
  .hit {
    --ink: #bba2dc;
    --ground: #321f44;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    border: 1px solid #e7c588;
    border-radius: 10px;
    background: linear-gradient(160deg, var(--ground), #081215 95%);
    box-shadow:
      inset 0 0 0 3px #040a0b,
      inset 0 0 0 4px #d9b46f88,
      0 6px 12px #0005;
    overflow: hidden;
    padding: 5px;
    color: #faf4e9;
    transition: transform 0.15s;
    text-align: left;
    scroll-snap-align: start;
  }
  .red {
    --ink: #ffaf98;
    --ground: #591f20;
  }
  .green {
    --ink: #98edac;
    --ground: #144733;
  }
  .yellow {
    --ink: #ffda81;
    --ground: #603906;
  }
  .blue {
    --ink: #9cd6ff;
    --ground: #143765;
  }
  .identity {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: 23% minmax(0, 1fr) 23%;
    align-items: center;
    height: 34px;
    flex: none;
    background: linear-gradient(180deg, #05061199, transparent 45%, #07060ee0);
    border-bottom: 1px solid #e6bf78;
    container-type: inline-size;
  }
  .crest {
    grid-column: 2;
    font: 600 clamp(10px, 8.4cqi, 17px)/1 Cinzel, Georgia, serif;
    text-align: center;
    color: #ffe5aa;
    text-shadow: 0 1px 2px black, 0 0 7px #ffcb6866;
    white-space: nowrap;
    justify-self: center;
  }
  .crest::after {
    content: "";
    display: block;
    height: 1px;
    margin: 3px auto -4px;
    background: linear-gradient(90deg, transparent, #fddca2, transparent);
  }
  .rank {
    position: absolute;
    left: 0;
    top: -2px;
    width: clamp(31px, 23cqi, 48px);
    height: 1.35em;
    display: grid;
    place-items: center;
    font: bold clamp(31px, 22cqi, 43px)/1 Georgia, serif;
    letter-spacing: -.05em;
    padding: 0 .05em .12em 0;
    color: #fff4ce;
    text-shadow: 0 2px 2px #000, 0 0 8px var(--ink);
    background: linear-gradient(125deg, #95642f, #ffedb3 35%, #a86b30 60%, #ffe5a5);
    clip-path: polygon(0 0,100% 0,100% 81%,50% 100%,0 81%);
  }
  .rank::before {
    content: "";
    position: absolute;
    inset: 2px;
    z-index: -1;
    background: radial-gradient(ellipse at top, var(--ground), #070815 90%);
    clip-path: inherit;
  }
  .rank.double {
    font-size: clamp(23px, 16cqi, 32px);
    height: 1.8em;
  }

  .orb {
    justify-self: center;
    width: clamp(23px, 17cqi, 29px);
    aspect-ratio: 1;
    border-radius: 50%;
    padding: 2px;
    background:
      radial-gradient(circle at 32% 23%, white 3%, #ffffff88 9%, transparent 23%),
      radial-gradient(circle at 56% 70%, transparent 25%, #0004 54%, #000c 72%),
      var(--gem, conic-gradient(#ff3239, #ffd43b, #22ed80, #267eff, #ff3239));
    box-shadow: 0 0 0 1px #1a0c03, 0 0 0 2px #f4ca7f, 0 0 9px var(--ink),
      inset 0 -2px 4px #fff6;
  }
  .red { --gem: #ff1a21; }
  .green { --gem: #03e86e; }
  .yellow { --gem: #ffdb00; }
  .blue { --gem: #1685ff; }
  .kind {
    position: absolute;
    bottom: 0;
    padding: 2px 6px;
    font: 600 10px Cinzel, serif;
    color: #ffebbf;
    background: #080914e6;
    border: 1px solid #c89b58;
    border-radius: 5px 5px 0 0;
  }
  .illustration {
    position: relative;
    display: grid;
    place-items: center;
    background: #050c0c66;
    border-block: 1px solid #e0ba7588;
  }
  img {
    width: 100%;
    height: var(--art-height);
    object-fit: cover;
    display: block;
  }
  .copy {
    display: grid;
    gap: 5px;
    padding: 8px 7px 10px;
    font-size: clamp(13px, 1vw, 15px);
    line-height: 1.34;
    overflow-wrap: anywhere;
  }
  strong {
    color: #ffe1a6;
    font:
      bold 17px/1.1 Georgia,
      serif;
    text-wrap: balance;
  }

  :global(.played) .hit {
    display: grid;
    grid-template-columns: 42% 1fr;
    grid-template-rows: auto 1fr;
    min-height: clamp(179px, 25.2dvh, 234px);
  }
  :global(.played) .illustration {
    grid-area: 2/1/3/2;
    border: 0;
    border-right: 1px solid #c8ab68aa;
    background: transparent;
  }
  :global(.played) img {
    position: absolute;
    inset: 0;
    height: 100%;
    object-fit: cover;
  }
  :global(.played) .orb {
    justify-self: end;
    margin-right: 7px;
  }
  :global(.played) .identity {
    grid-column: 1 / -1;
    height: 38px;
  }
  :global(.played) .crest {
    font-size: clamp(16px, 6cqi, 21px);
    letter-spacing: .07em;
  }
  :global(.played) .copy {
    padding: 12px 14px;
    align-content: center;
    font-size: clamp(13px, 1.16vw, 16px);
  }
  :global(.played) strong {
    font-size: 21px;
  }

  @media (max-width: 620px) {
    :global(.played) .hit {
      grid-template-columns: 37% 1fr;
      min-height: 153px;
    }
  :global(.played) .orb {
    justify-self: end;
    margin-right: 7px;
  }
    :global(.played) .identity {
      height: 33px;
    }
    :global(.played) .copy {
      padding: 7px;
      font-size: 13px;
    }
    :global(.played) strong {
      font-size: 17px;
    }
  }
  @media (hover: hover) {
    .hit:hover {
      transform: translateY(-3px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .hit {
      transition: none;
    }
  }
</style>
