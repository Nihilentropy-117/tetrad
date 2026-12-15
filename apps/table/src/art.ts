import { face } from "./face";

const colors: Record<string, [string, string, string]> = {
  red: ["#d65342", "#922036", "#330e1b"],
  blue: ["#388fc8", "#194b8d", "#091633"],
  green: ["#36aa87", "#116552", "#032927"],
  yellow: ["#efb037", "#ae6110", "#4e260b"],
  wild: ["#af7cde", "#6b3886", "#241734"],
  back: ["#256066", "#143c45", "#06151f"],
};
const ranks: Record<string, string> = {
  rally: "+2",
  stun: "⊘",
  counter: "⇄",
  advantage: "A",
  inspiration: "+4",
};

// Paint once per distinct face. Both renderers share the same artwork.
export function paint(id: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 560;
  const g = canvas.getContext("2d")!;
  g.translate(200, 280);
  const [color, key] = id === "back" ? ["back", ""] : face(id).split("-");
  const [light, mid, dark] = colors[color];
  const gold = g.createLinearGradient(-130, -260, 100, 280);
  ["#a66b30", "#ffeab2", "#bc843f", "#fff1b6", "#ca9a54"].forEach((v, i) => gold.addColorStop(i / 4, v));
  function box(inset: number, fill: CanvasGradient | string) {
    g.beginPath();
    g.roundRect(-200 + inset, -280 + inset, 400 - 2 * inset, 560 - 2 * inset, Math.max(3, 24 - inset));
    g.fillStyle = fill;
    g.fill();
  }
  const wash = g.createRadialGradient(-54, -95, 2, 0, 0, 344);
  wash.addColorStop(0, light);
  wash.addColorStop(0.56, mid);
  wash.addColorStop(1, dark);
  box(0, "#1c1510");
  box(3, gold);
  box(8, dark);
  box(14, gold);
  box(16, wash);
  g.clip();
  function path(d: string, ink: CanvasGradient | string, width = 0) {
    const p = new Path2D(d);
    if (width) {
      g.lineWidth = width;
      g.strokeStyle = ink;
      g.stroke(p);
    } else {
      g.fillStyle = ink;
      g.fill(p);
    }
  }
  function circle(r: number, width: number, ink: CanvasGradient | string) {
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.lineWidth = width;
    g.strokeStyle = ink;
    g.stroke();
  }
  const star = "M0 -20 Q3 -3 15 0 Q3 3 0 20 Q-3 3 -15 0 Q-3 -3 0 -20Z";
  // Guilloché and sunburst.
  for (let i = 0; i < 96; i++) {
    g.rotate(Math.PI / 48);
    path("M0 110 L0 350 L9 330Z", "#ffedac0b");
    path("M0 120 Q125 240 0 372 Q-125 240 0 120", "#ffefad22", 1.4);
  }
  for (let i = 0; i < 2; i++) {
    path(
      "M-180 -160 V-249 H-149 V-260 H119 Q123 -207 180 -202 V-135 M-95 -243 H105 Q110 -190 167 -188 V-124",
      gold,
      2,
    );
    g.save();
    g.translate(149, -231);
    path(star, gold);
    g.restore();
    g.save();
    g.translate(0, -207);
    g.scale(0.57, 0.62);
    path(star, gold);
    g.restore();
    g.rotate(Math.PI);
  }
  circle(149, 1.8, gold);
  circle(128, 1, gold);
  for (let i = 0; i < 80; i++) {
    g.rotate(Math.PI / 40);
    path(i % 5 === 0 ? "M0 148 L-4 138 L0 127 L4 138 Z" : "M0 146 V133", gold, i % 5 === 0 ? 0 : 1.6);
  }
  g.shadowColor = "#140e11";
  g.shadowBlur = 6;
  g.shadowOffsetY = 5;
  if (color === "back") {
    for (let i = 0; i < 8; i++) {
      g.rotate(Math.PI / 4);
      path("M0 -117 L30 -44 L0 -16 L-30 -44Z", gold, 2);
      path("M0 -110 L18 -49 L0 -23Z", gold);
    }
    g.save();
    g.scale(2, 2);
    path(star, "#fff0b7");
    g.restore();
  } else {
    const rank = ranks[key] ?? key;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#fff0c2";
    const font = (size: number) =>
      "600 " + size + "px " + (key === "counter" || key === "stun" ? "serif" : "Cinzel, serif");
    g.font = font(rank.length > 1 ? 135 : 186);
    g.fillText(rank, 0, 10, 213);
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
    for (let i = 0; i < 2; i++) {
      g.font = font(50);
      g.fillText(rank, -141, -219, 66);
      g.rotate(Math.PI);
    }
    g.font = "500 20px Inter";
    g.letterSpacing = "3px";
    g.fillText((ranks[key] ? key : key === "0" ? "Tetrad" : color).toUpperCase(), 0, 189, 210);
  }
  return canvas;
}
