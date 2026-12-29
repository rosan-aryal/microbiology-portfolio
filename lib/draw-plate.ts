import { GAP, STEP, type Plate } from "./streak";

/**
 * Draws a blood agar plate on a square canvas. Used live by the page, and by
 * scripts/make-images.ts for the pictures shown before anyone touches it.
 */

/** Half the canvas is 1 / AGAR of a plate radius: the rest is the glass. */
export const AGAR = 0.925;

export type Loop = { x: number; y: number; loaded: boolean; /** 0 is cool, 1 is glowing. */ heat: number };

type Scene = {
  plate: Plate | null;
  /** 0 is before incubation, 1 is fully grown. */
  growth?: number;
  /** How many of the colonies that stand alone are circled, 0 to 1. */
  circled?: number;
  loop?: Loop | null;
  /** Where the next streak could go. */
  guide?: { x: number; y: number }[];
};

export function drawPlate(ctx: CanvasRenderingContext2D, size: number, scene: Scene) {
  const { plate, growth = 1, circled = 0, loop, guide } = scene;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(emptyDish(size), 0, 0);

  const unit = (size / 2) * AGAR;
  ctx.setTransform(unit, 0, 0, unit, size / 2, size / 2);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (guide?.length) {
    ctx.strokeStyle = "rgba(255, 236, 214, 0.75)";
    ctx.lineWidth = 0.009;
    ctx.setLineDash([0.002, 0.03]);
    ctx.beginPath();
    for (const point of guide) ctx.lineTo(point.x, point.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (plate) {
    drawGrooves(ctx, plate);
    if (plate.phase === "grown") drawColonies(ctx, plate, growth, size);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(glare(size), 0, 0);
  if (plate && circled > 0) {
    ctx.setTransform(unit, 0, 0, unit, size / 2, size / 2);
    drawCircles(ctx, plate, circled);
  }
  if (loop) {
    ctx.setTransform(unit, 0, 0, unit, size / 2, size / 2);
    drawLoop(ctx, loop);
  }
}

/** The wet line a loop leaves behind. */
function drawGrooves(ctx: CanvasRenderingContext2D, plate: Plate) {
  ctx.beginPath();
  plate.marks.forEach((mark, i) => {
    const last = plate.marks[i - 1];
    const joined =
      last?.pass === mark.pass && Math.hypot(last.x - mark.x, last.y - mark.y) < STEP * 2.2;
    if (joined) ctx.lineTo(mark.x, mark.y);
    else ctx.moveTo(mark.x, mark.y);
  });
  ctx.strokeStyle = "rgba(255, 214, 190, 0.16)";
  ctx.lineWidth = 0.026;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 226, 206, 0.16)";
  ctx.lineWidth = 0.009;
  ctx.stroke();
}

function drawColonies(ctx: CanvasRenderingContext2D, plate: Plate, growth: number, size: number) {
  const scale = plate.colonies.map(({ r }, i) => {
    // The crowded streaks show first, and the big ones that stand alone last.
    const room = Math.min(1, r / 0.028);
    const late = room * 0.36 + ((i * 7919) % 100) / 1000;
    const t = Math.min(1, Math.max(0, (growth - late) / (1 - 0.46)));
    return 1 - (1 - t) ** 3;
  });

  // Halos go on their own layer, so where they overlap the agar is cleared once.
  const layer = once("halo layer", size, () => {});
  const halos = layer.getContext("2d")!;
  halos.setTransform(1, 0, 0, 1, 0, 0);
  halos.clearRect(0, 0, size, size);
  halos.setTransform(ctx.getTransform());
  const halo = haloSprite();
  plate.colonies.forEach(({ x, y, r }, i) => {
    const reach = (r * 1.95 + 0.006) * scale[i];
    if (reach > 0) halos.drawImage(halo, x - reach, y - reach, reach * 2, reach * 2);
  });
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 0.62;
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  const colony = colonySprite();
  plate.colonies.forEach(({ x, y, r }, i) => {
    const reach = r * 1.25 * scale[i];
    if (reach > 0) ctx.drawImage(colony, x - reach, y - reach, reach * 2, reach * 2);
  });
}

/** Marker on the glass around each colony worth picking, one after another. */
function drawCircles(ctx: CanvasRenderingContext2D, plate: Plate, circled: number) {
  const alone = plate.colonies.filter((colony) => colony.alone);
  ctx.strokeStyle = "#f4f8f8";
  ctx.lineWidth = 0.007;
  alone.forEach(({ x, y, r }, i) => {
    const drawn = Math.min(1, (circled - (i / alone.length) * 0.65) / 0.35);
    if (drawn <= 0) return;
    ctx.beginPath();
    // Just under half the gap, so two circles never touch.
    ctx.arc(x, y, r + GAP / 2 - 0.004, -2.2, -2.2 + Math.PI * 2 * drawn);
    ctx.stroke();
  });
}

function drawLoop(ctx: CanvasRenderingContext2D, { x, y, loaded, heat }: Loop) {
  const ring = 0.03;
  const lean = { x: 0.5, y: -0.866 };
  const at = (distance: number) => [x + lean.x * distance, y + lean.y * distance] as const;

  ctx.strokeStyle = "rgba(40, 4, 8, 0.35)";
  ctx.lineWidth = 0.016;
  ctx.beginPath();
  ctx.moveTo(x + 0.03 + lean.x * ring, y + 0.02 + lean.y * ring);
  ctx.lineTo(x + 0.06 + lean.x * 0.42, y + 0.05 + lean.y * 0.42);
  ctx.stroke();

  if (loaded) {
    ctx.fillStyle = "rgba(243, 228, 189, 0.75)";
    ctx.beginPath();
    ctx.arc(x, y, ring, 0, Math.PI * 2);
    ctx.fill();
  }
  const wire = () => {
    ctx.beginPath();
    ctx.arc(x, y, ring, 0, Math.PI * 2);
    ctx.moveTo(...at(ring));
    ctx.lineTo(...at(0.42));
    ctx.stroke();
  };
  ctx.strokeStyle = "#e8eef0";
  ctx.lineWidth = 0.011;
  wire();
  if (heat > 0) {
    // The tip glows brightest, and the light falls on the agar around it.
    const light = ctx.createRadialGradient(x, y, 0, x, y, 0.26);
    light.addColorStop(0, "rgba(255, 170, 70, 0.6)");
    light.addColorStop(1, "rgba(255, 110, 30, 0)");
    const glow = ctx.createLinearGradient(...at(-ring), ...at(0.42));
    glow.addColorStop(0, "#fff0c2");
    glow.addColorStop(0.3, "#ff9d3c");
    glow.addColorStop(1, "rgba(200, 50, 20, 0)");
    ctx.save();
    ctx.globalAlpha = heat;
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(x, y, 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = glow;
    ctx.lineWidth = 0.015;
    wire();
    ctx.restore();
  }
  ctx.strokeStyle = "#1c1315";
  ctx.lineWidth = 0.032;
  ctx.beginPath();
  ctx.moveTo(...at(0.42));
  ctx.lineTo(...at(1.1));
  ctx.stroke();
}

const saved = new Map<string, HTMLCanvasElement>();

function once(key: string, size: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const known = saved.get(key);
  if (known?.width === size) return known;
  const made = canvas(size);
  paint(made.getContext("2d")!);
  saved.set(key, made);
  return made;
}

export function canvas(size: number) {
  const made = document.createElement("canvas");
  made.width = made.height = size;
  return made;
}

/** The colours of the agar, from the lit centre to the wall. */
export type Agar = { glow: string; body: string; low: string; edge: string; wall: string; light: string };

const BLOOD: Agar = {
  glow: "#a8222d",
  body: "#8c1822",
  low: "#6d101a",
  edge: "#4e0a12",
  wall: "#3c070d",
  light: "rgba(255, 190, 175, 0.4)",
};

export function emptyDish(size: number, colours = BLOOD) {
  return once(`dish ${colours.body}`, size, (ctx) => {
    const half = size / 2;
    ctx.translate(half, half);
    ctx.scale(half, half);
    const disc = (radius: number, fill: string | CanvasGradient) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    const wall = ctx.createLinearGradient(-0.7, -0.7, 0.7, 0.7);
    wall.addColorStop(0, "#ffffff");
    wall.addColorStop(0.45, "#c5d0d3");
    wall.addColorStop(0.7, "#eef3f4");
    wall.addColorStop(1, "#98a8ad");
    disc(0.995, wall);
    disc(0.978, "#b9c5c9");
    const inner = ctx.createLinearGradient(-0.7, -0.7, 0.7, 0.7);
    inner.addColorStop(0, "#8f7d82");
    inner.addColorStop(1, "#f3f6f7");
    disc(0.965, inner);
    disc(0.948, colours.wall);

    const agar = ctx.createRadialGradient(-0.18, -0.22, 0.05, 0, 0, 0.94);
    agar.addColorStop(0, colours.glow);
    agar.addColorStop(0.55, colours.body);
    agar.addColorStop(0.9, colours.low);
    agar.addColorStop(1, colours.edge);
    disc(0.94, agar);

    // The agar climbs the glass a little and catches the light there.
    ctx.lineWidth = 0.008;
    ctx.strokeStyle = colours.light;
    ctx.beginPath();
    ctx.arc(0, 0, 0.93, 2.4, 5.2);
    ctx.stroke();
  });
}

/** Cold window light on the lid. */
export function glare(size: number) {
  return once("glare", size, (ctx) => {
    const half = size / 2;
    ctx.translate(half, half);
    ctx.scale(half, half);
    ctx.beginPath();
    ctx.arc(0, 0, 0.93, 0, Math.PI * 2);
    ctx.clip();
    ctx.rotate(-0.6);
    for (const [left, width] of [
      [-0.5, 0.42],
      [-0.03, 0.2],
    ]) {
      const light = ctx.createLinearGradient(0, -0.95, 0, 0.15);
      light.addColorStop(0, "rgba(232, 244, 248, 0.1)");
      light.addColorStop(1, "rgba(232, 244, 248, 0)");
      ctx.fillStyle = light;
      ctx.fillRect(left, -1, width, 1.2);
    }
  });
}

function haloSprite() {
  return once("halo", 96, (ctx) => {
    const clear = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    clear.addColorStop(0, "#e08a63");
    clear.addColorStop(0.78, "#d8795a");
    clear.addColorStop(1, "rgba(216, 121, 90, 0)");
    ctx.fillStyle = clear;
    ctx.fillRect(0, 0, 96, 96);
  });
}

export function colonySprite(shadow = "rgba(60, 5, 12, 0.35)") {
  return once(`colony ${shadow}`, 128, (ctx) => {
    ctx.translate(64, 64);
    const disc = (x: number, y: number, radius: number, fill: string | CanvasGradient) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    };
    disc(4, 6, 52, shadow);
    const dome = ctx.createRadialGradient(-16, -18, 4, 0, 0, 52);
    dome.addColorStop(0, "#fffaf0");
    dome.addColorStop(0.45, "#f3e4bd");
    dome.addColorStop(0.85, "#dcc48b");
    dome.addColorStop(1, "#b9985a");
    disc(0, 0, 51, dome);
    disc(-17, -20, 7, "rgba(255, 255, 255, 0.7)");
  });
}
