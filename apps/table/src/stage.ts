import { paint } from "./art";
import { face, title } from "./face";
import type { PlayerView } from "@tetrad/engine";
import type { Application, Sprite, Texture } from "pixi.js";

interface Slot {
  id: string;
  x: number;
  y: number;
  w: number;
  angle: number;
}
export async function stage(host: HTMLElement, inspect: (id: string) => void) {
  await Promise.all([document.fonts.load("600 32px Cinzel"), document.fonts.load("500 16px Inter")]);
  let app: Application | undefined;
  let pixi: typeof import("./gpu") | undefined;
  const canvas = document.createElement("canvas");
  if (document.createElement("canvas").getContext("webgl2")) {
    try {
      pixi = await import("./gpu");
      const gpu = new pixi.Application();
      await gpu.init({
        canvas,
        preference: "webgl",
        autoStart: false,
        backgroundAlpha: 0,
        resolution: Math.min(devicePixelRatio, 2),
        autoDensity: true,
        antialias: true,
      });
      app = gpu;
    } catch (error) {
      console.warn("Using Canvas 2D", error);
    }
  }
  const surface = app ? canvas : document.createElement("canvas");
  const ctx = app ? null : surface.getContext("2d")!;
  const textures = new Map<string, { art: HTMLCanvasElement; texture?: Texture }>();
  const sprites: Sprite[] = [];
  host.append(surface);
  const targets = document.createElement("div");
  host.append(targets);
  let slots: Slot[] = [];
  let view: PlayerView | undefined;
  let focus = -1,
    frame = 0,
    started = 0,
    fps = 0,
    frames = 0,
    last = 0;
  let width = 0,
    height = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function render(now: number) {
    const t = reduced.matches ? 1 : Math.min(1, Math.max(0, now - started) / 520);
    let layer = 0;
    ctx?.clearRect(0, 0, width, height);
    // Promote the hovered card above its neighbours without changing hit areas.
    for (let i = 0; i <= slots.length; i++) {
      if (i === focus || (i === slots.length && focus < 0)) continue;
      const index = i === slots.length ? focus : i;
      const s = slots[index];
      const picked = index === focus;
      const progress =
        index < 5 ? 1 : 1 - Math.pow(1 - Math.max(0, Math.min(1, t * 1.6 - (index - 5) * 0.1)), 3);
      const x = s.x * progress + slots[0].x * (1 - progress);
      const y = s.y * progress + slots[0].y * (1 - progress) - (picked ? s.w * 0.15 : 0);
      const w = s.w * (picked ? 1.1 : 1) * (0.65 + 0.35 * progress);
      const angle = s.angle * progress;
      const key = s.id === "back" ? "back" : face(s.id);
      let item = textures.get(key);
      if (!item) {
        const art = paint(s.id);
        item = { art, texture: app ? pixi!.Texture.from(art) : undefined };
        textures.set(key, item);
      }
      if (app) {
        let sprite = sprites[layer++];
        if (!sprite) {
          sprite = new pixi!.Sprite(item.texture!);
          sprite.anchor.set(0.5);
          app.stage.addChild(sprite);
          sprites.push(sprite);
        }
        sprite.texture = item.texture!;
        sprite.position.set(x, y);
        sprite.rotation = angle;
        sprite.width = w;
        sprite.height = w * 1.4;
      } else if (ctx) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.drawImage(item.art, -w / 2, -w * 0.7, w, w * 1.4);
        ctx.restore();
      }
    }
    app?.render();
    frames++;
    if (now - last >= 250 && frames > 1) {
      fps = Math.round((1000 * frames) / (now - last));
      last = now;
      frames = 0;
    }
    frame = t < 1 ? requestAnimationFrame(render) : 0;
  }
  function invalidate() {
    if (!frame) {
      last = performance.now();
      frames = 0;
      frame = requestAnimationFrame(render);
    }
  }
  function layout() {
    if (!view) return;
    width = host.clientWidth;
    height = host.clientHeight;
    if (app) app.renderer.resize(width, height);
    else {
      const scale = Math.min(devicePixelRatio, 2);
      surface.width = width * scale;
      surface.height = height * scale;
      ctx!.setTransform(scale, 0, 0, scale, 0, 0);
    }
    const cx = width / 2,
      cy = height * 0.288;
    const size = Math.min(height * 0.304, width * 0.31);
    const w = Math.min(height * 0.238, width * 0.185);
    const spacing = Math.min(w * 0.825, (width - w * 1.42) / 6);
    slots = [];
    for (let i = 3; i >= 0; i--)
      slots.push({ id: "back", x: cx - size * 0.68 - i * 1.4, y: cy + i * 2, w: size, angle: 0 });
    slots.push({ id: view.topCard!, x: cx + size * 0.68, y: cy, w: size, angle: 0 });
    const hand = view.players.find((p) => p.id === view!.you)!.hand!;
    hand.forEach((id, i) => {
      const offset = i - 3;
      slots.push({
        id,
        x: cx + offset * spacing,
        y: height * 0.748 + w * 0.021 * offset ** 2,
        w,
        angle: offset * 0.069,
      });
    });
    targets.replaceChildren();
    focus = -1;
    slots.forEach((s, i) => {
      if (i < 4) return;
      const button = document.createElement("button");
      button.className = "hit";
      button.setAttribute("aria-label", "Inspect " + title(s.id));
      button.style.cssText =
        "left:" +
        s.x +
        "px;top:" +
        s.y +
        "px;width:" +
        s.w +
        "px;height:" +
        s.w * 1.4 +
        "px;transform:translate(-50%,-50%) rotate(" +
        s.angle +
        "rad)";
      const highlight = () => {
        focus = i;
        invalidate();
      };
      const reset = () => {
        if (focus === i) {
          focus = -1;
          invalidate();
        }
      };
      button.onpointerenter = highlight;
      button.onfocus = highlight;
      button.onpointerleave = reset;
      button.onblur = reset;
      button.onclick = () => inspect(s.id);
      targets.append(button);
    });
    invalidate();
  }
  const observer = new ResizeObserver(layout);
  observer.observe(host);
  return {
    update(v: PlayerView, animate: boolean) {
      view = v;
      if (animate) fps = 0;
      started = animate ? performance.now() : -1000;
      layout();
    },
    metrics: () => ({ renderer: app ? "PixiJS · WebGL" : "Canvas 2D", fps, textures: textures.size }),
    destroy() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      app?.destroy(true, { children: true });
      textures.forEach((t) => t.texture?.destroy(true));
      host.replaceChildren();
    },
  };
}
