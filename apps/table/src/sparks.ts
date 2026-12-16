type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  gravity: number;
};
export function sparks(canvas: HTMLCanvasElement) {
  const g = canvas.getContext("2d")!;
  const particles: Spark[] = [];
  let frame = 0,
    then = 0,
    enabled = false;
  function resize() {
    const ratio = Math.min(1.5, devicePixelRatio);
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);
  function draw(time: number) {
    frame = 0;
    if (!enabled || document.hidden) return;
    const dt = Math.min(0.067, (time - then) / 1000);
    if (dt >= 1 / 24 || particles.length) {
      then = time;
      g.clearRect(0, 0, innerWidth, innerHeight);
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < Math.min(68, innerWidth / 16); i++) {
        const x = ((i * 0.618034) % 1) * innerWidth + 22 * Math.sin(time * 0.00055 + i),
          y = innerHeight - ((time * (0.009 + (i % 5) * 0.004) + 97 * i) % innerHeight);
        g.globalAlpha = 0.3 + 0.26 * Math.sin(i + time * 0.0016);
        g.fillStyle = i % 4 ? "#ffc16c" : "#9bfcff";
        g.beginPath();
        g.arc(x, y, 0.6 + (i % 3) * 0.45, 0, 7);
        g.fill();
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if ((p.life -= dt) < 0) {
          particles.splice(i, 1);
          continue;
        }
        const x = p.x,
          y = p.y;
        p.vy += dt * p.gravity;
        p.x += dt * p.vx;
        p.y += dt * p.vy;
        g.strokeStyle = p.color;
        g.lineWidth = p.size;
        g.globalAlpha = p.life / p.max;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(p.x, p.y);
        g.stroke();
      }
    }
    frame = requestAnimationFrame(draw);
  }
  function reset() {
    cancelAnimationFrame(frame);
    particles.length = 0;
    g.clearRect(0, 0, innerWidth, innerHeight);
    if (enabled && !document.hidden) frame = requestAnimationFrame(draw);
  }
  document.addEventListener("visibilitychange", reset);
  return {
    enable(on: boolean) {
      enabled = on;
      reset();
    },
    burst(x: number, y: number, color: string, count = 75, up = false) {
      if (!enabled) return;
      for (let i = 0; i < count && particles.length < 420; i++) {
        const a = Math.random() * Math.PI * 2,
          v = 65 + Math.random() * (up ? 680 : 380),
          life = 0.25 + Math.random() * (up ? 1.8 : 0.75);
        particles.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - (up ? 580 : 75),
          gravity: up ? 810 : 440,
          max: life,
          life,
          color: i % 3 ? color : "#ffe7a0",
          size: Math.random() * 2.4 + 0.5,
        });
      }
    },
    destroy() {
      enabled = false;
      reset();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", reset);
    },
  };
}
