import { paintBack } from "./art";
import type { Application } from "pixi.js";

export async function stage(host: HTMLElement) {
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

  host.append(surface);
  const back = paintBack();
  const texture = app ? pixi!.Texture.from(back) : undefined;
  if (texture) texture.source.autoGenerateMipmaps = true;
  const stack = app
    ? Array.from({ length: 4 }, () => app!.stage.addChild(new pixi!.Sprite(texture!)))
    : [];
  let frame = 0,
    started = -1000,
    frames = 0,
    fps = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function render(now: number) {
    const w = host.clientWidth,
      h = host.clientHeight;
    const progress = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - started) / 520));
    ctx?.clearRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const x = 2 * i - (i === 3 ? Math.sin(progress * Math.PI * 4) ** 2 * 5 : 0);
      const y = 2 * (3 - i);
      if (app) {
        const sprite = stack[i];
        sprite.position.set(x, y);
        sprite.width = w - 6;
        sprite.height = h - 6;
      } else ctx!.drawImage(back, x, y, w - 6, h - 6);
    }
    app?.render();
    frame = 0;
    if (progress < 1) {
      frames++;
      frame = requestAnimationFrame(render);
    } else if (frames) {
      fps = Math.round((1000 * frames) / (now - started));
      frames = 0;
    }
  }
  function invalidate() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  const observer = new ResizeObserver(() => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    if (app) app.renderer.resize(w, h);
    else {
      const scale = Math.min(devicePixelRatio, 2);
      surface.width = w * scale;
      surface.height = h * scale;
      ctx!.setTransform(scale, 0, 0, scale, 0, 0);
    }
    invalidate();
  });
  observer.observe(host);
  return {
    deal() {
      started = performance.now();
      fps = frames = 0;
      invalidate();
    },
    metrics: () => ({ renderer: app ? "PixiJS · WebGL" : "Canvas 2D", fps }),
    destroy() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      app?.destroy(true, { children: true });
      texture?.destroy(true);
      host.replaceChildren();
    },
  };
}
