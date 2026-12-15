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
    {info.label}{#if info.actor}<span>{info.actor}</span>{/if}
  </span>
  <span class="illustration">
    <img src={"./reference/" + face(id) + "-art.webp"} alt="" />{#if info.rank !== null}<span
        aria-hidden="true"
        class="rank"
      >
        {info.rank}
      </span>{/if}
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
    display: flex;
    flex-wrap: wrap;
    gap: 2px 4px;
    justify-content: space-between;
    align-items: center;
    color: var(--ink);
    font-size: 12px;
    padding: 5px 6px;
    line-height: 1.25;
  }
  .identity span {
    color: #fff0cc;
  }
  .rank {
    position: absolute;
    left: 5px;
    top: 5px;
    display: grid;
    place-items: center;
    min-width: 32px;
    height: 37px;
    padding: 0 4px;
    background: linear-gradient(var(--ground), #081215);
    border: 1px solid #ebcf98;
    border-radius: 4px 4px 14px 14px;
    box-shadow:
      0 2px 6px #0009,
      inset 0 0 0 2px #070c12aa;
    font:
      bold 26px/1 Georgia,
      serif;
    color: #fff0cc;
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
    grid-area: 1/1/3/2;
    border: 0;
    border-right: 1px solid #c8ab68aa;
    background: transparent;
  }
  :global(.played) img {
    position: absolute;
    inset: 0;
    height: 100%;
    object-fit: contain;
  }
  :global(.played) .identity {
    margin: 8px 10px 0;
    padding: 6px 3px;
    border-bottom: 1px solid #f0cc795c;
    font-size: 14px;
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
    :global(.played) .rank {
      font-size: 19px;
      height: 27px;
      min-width: 24px;
      left: 2px;
      top: 2px;
    }
    :global(.played) .hit {
      grid-template-columns: 37% 1fr;
      min-height: 153px;
    }
    :global(.played) .identity {
      margin: 0 5px;
      padding: 5px 1px;
      font-size: 12px;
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
