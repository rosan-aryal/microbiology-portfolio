import { AGAR, canvas, colonySprite, emptyDish, glare, type Agar } from "./draw-plate";

/**
 * The three drawings beside the sections, in the same glass and light as the
 * streak plate. Only scripts/make-images.mts runs this: the page shows stills.
 */

const STRAW: Agar = {
  glow: "#e6cb86",
  body: "#d8b866",
  low: "#c39f4c",
  edge: "#94732d",
  wall: "#6d521c",
  light: "rgba(255, 246, 214, 0.65)",
};

type Paint = (ctx: CanvasRenderingContext2D, size: number) => void;

function onDish(size: number, paint: Paint) {
  const made = canvas(size);
  const ctx = made.getContext("2d")!;
  ctx.drawImage(emptyDish(size, STRAW), 0, 0);
  place(ctx, size);
  paint(ctx, size);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(glare(size), 0, 0);
  return made;
}

/** From here on, 0,0 is the middle and 1 is the edge of the agar. */
function place(ctx: CanvasRenderingContext2D, size: number) {
  const unit = (size / 2) * AGAR;
  ctx.setTransform(unit, 0, 0, unit, size / 2, size / 2);
}

/** The same "random" numbers on every run. */
function numbers(seed: number) {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

function somewhere(next: () => number, reach: number) {
  const angle = next() * Math.PI * 2;
  const distance = Math.sqrt(next()) * reach;
  return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance };
}

/** A closed, slightly uneven ring, as a growing front really is. */
function front(ctx: CanvasRenderingContext2D, radius: number, wobble: number, next: () => number) {
  const waves = [3, 5, 9, 14].map((n) => ({ n, size: (next() * wobble) / Math.sqrt(n), shift: next() * 6.283 }));
  ctx.beginPath();
  for (let i = 0; i < 360; i++) {
    const angle = (i / 360) * Math.PI * 2;
    const r = radius + waves.reduce((sum, w) => sum + w.size * Math.sin(w.n * angle + w.shift), 0);
    ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  ctx.closePath();
}

/** Proteus mirabilis: thin where each round of spreading set off, thick where it stopped. */
export const swarm = (size: number) =>
  onDish(size, (ctx) => {
    const next = numbers(11);
    const rings = [0.83, 0.695, 0.56, 0.425, 0.29, 0.155];
    for (const radius of rings) {
      front(ctx, radius, 0.02, next);
      const film = ctx.createRadialGradient(0, 0, Math.max(0, radius - 0.135), 0, 0, radius + 0.01);
      film.addColorStop(0, "rgba(240, 224, 176, 0.75)");
      film.addColorStop(0.5, "rgba(248, 237, 203, 0.85)");
      film.addColorStop(0.9, "rgba(255, 250, 236, 0.98)");
      film.addColorStop(1, "rgba(255, 252, 243, 1)");
      ctx.save();
      ctx.shadowColor = "rgba(84, 58, 12, 0.55)";
      ctx.shadowBlur = size * 0.008;
      ctx.shadowOffsetX = size * 0.002;
      ctx.shadowOffsetY = size * 0.004;
      ctx.fillStyle = film;
      ctx.fill();
      ctx.restore();
    }
    // Swarming cells line up and run outwards, which leaves a fine grain.
    ctx.lineWidth = 0.0022;
    for (let i = 0; i < 5200; i++) {
      const { x, y } = somewhere(next, 0.81);
      const from = Math.hypot(x, y);
      if (from < 0.05) continue;
      const long = 1 + (0.012 + next() * 0.03) / from;
      ctx.strokeStyle = next() > 0.5 ? "rgba(255, 255, 250, 0.32)" : "rgba(150, 112, 40, 0.13)";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x * long, y * long);
      ctx.stroke();
    }
    const middle = colonySprite("rgba(84, 58, 12, 0.4)");
    ctx.drawImage(middle, -0.05, -0.05, 0.1, 0.1);
  });

/** One plate of a dilution series, with exactly this many colonies. */
export const dilution = (size: number, colonies: number, radius: number, seed: number) =>
  onDish(size, (ctx) => {
    const next = numbers(seed);
    const sprite = colonySprite("rgba(84, 58, 12, 0.5)");
    // On a plate you can count, each colony stands clear, so the picture matches its number.
    const countable = colonies <= 300;
    const placed: { x: number; y: number }[] = [];
    while (placed.length < colonies) {
      const spot = somewhere(next, 0.88);
      if (countable && placed.some(({ x, y }) => Math.hypot(x - spot.x, y - spot.y) < radius * 2)) continue;
      placed.push(spot);
      const { x, y } = spot;
      const r = radius * (0.8 + next() * 0.4);
      ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
    }
  });

const discs = [
  { x: -0.02, y: -0.58, zone: 0.27 },
  { x: 0.53, y: -0.25, zone: 0.18 },
  { x: 0.5, y: 0.37, zone: 0.31 },
  { x: -0.08, y: 0.6, zone: 0 },
  { x: -0.57, y: 0.28, zone: 0.22 },
  { x: -0.52, y: -0.3, zone: 0.13 },
];

/** Disc diffusion: a lawn of growth, cleared around each disc that works. */
export const discDiffusion = (size: number) =>
  onDish(size, (ctx) => {
    const next = numbers(29);
    const lawn = canvas(size);
    const growth = lawn.getContext("2d")!;
    place(growth, size);
    growth.fillStyle = "rgba(247, 235, 200, 0.74)";
    growth.beginPath();
    growth.arc(0, 0, 0.935, 0, Math.PI * 2);
    growth.fill();
    for (let i = 0; i < 26000; i++) {
      const { x, y } = somewhere(next, 0.93);
      growth.fillStyle = next() > 0.45 ? "rgba(255, 252, 240, 0.5)" : "rgba(170, 134, 62, 0.2)";
      growth.beginPath();
      growth.arc(x, y, 0.003 + next() * 0.005, 0, Math.PI * 2);
      growth.fill();
    }
    growth.globalCompositeOperation = "destination-out";
    for (const { x, y, zone } of discs) {
      if (!zone) continue;
      const clear = growth.createRadialGradient(x, y, zone * 0.9, x, y, zone * 1.04);
      clear.addColorStop(0, "rgba(0, 0, 0, 1)");
      clear.addColorStop(1, "rgba(0, 0, 0, 0)");
      growth.fillStyle = clear;
      growth.beginPath();
      growth.arc(x, y, zone * 1.04, 0, Math.PI * 2);
      growth.fill();
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(lawn, 0, 0);
    ctx.restore();

    for (const { x, y } of discs) {
      ctx.save();
      ctx.shadowColor = "rgba(70, 46, 6, 0.6)";
      ctx.shadowBlur = size * 0.008;
      ctx.shadowOffsetX = size * 0.003;
      ctx.shadowOffsetY = size * 0.005;
      const paper = ctx.createRadialGradient(x - 0.02, y - 0.02, 0.01, x, y, 0.068);
      paper.addColorStop(0, "#fbfbf8");
      paper.addColorStop(1, "#f3f3ee");
      ctx.fillStyle = paper;
      ctx.beginPath();
      ctx.arc(x, y, 0.066, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
