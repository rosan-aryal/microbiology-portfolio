/**
 * The rules of a streak plate, with no screen, clock or network.
 *
 * A loop picks up cells, sheds them as it is dragged, and is flamed between
 * streaks. Each new streak starts clean and picks up only what it crosses, so
 * the cells thin out until single ones grow into colonies that stand alone.
 *
 * The plate is a circle of radius 1 centred on 0,0. Cells are whole numbers and
 * none are ever made or lost: loop + burned + agar is always START_CELLS.
 */

export const START_CELLS = 2400;
export const PASSES = 4;
/** Drags are cut into steps this long, so speed does not change the result. */
export const STEP = 0.025;
/** The loop stays off the wall of the dish. */
export const AGAR_RADIUS = 0.93;

const SHED = 0.007;
const PICKUP = 0.7;
const TOUCH = 0.06;
const LOOP_WIDTH = 0.015;

export type Mark = { x: number; y: number; cells: number; pass: number };
export type Colony = { x: number; y: number; r: number; alone: boolean };

export type Plate = {
  phase: "streaking" | "grown";
  pass: number;
  /** Cells on the loop. */
  load: number;
  /** Cells killed in the flame. */
  burned: number;
  /** True once the loop has touched the agar in this pass. */
  touched: boolean;
  marks: Mark[];
  colonies: Colony[];
  seed: number;
};

export function newPlate(seed = 1, cells = START_CELLS): Plate {
  return {
    phase: "streaking",
    pass: 1,
    load: cells,
    burned: 0,
    touched: false,
    marks: [],
    colonies: [],
    seed: seed >>> 0,
  };
}

export const cellsOnAgar = (plate: Plate) =>
  plate.marks.reduce((sum, mark) => sum + mark.cells, 0);

export const canDrag = (plate: Plate, x: number, y: number) =>
  plate.phase === "streaking" && Math.hypot(x, y) <= AGAR_RADIUS;

export const canFlame = (plate: Plate) =>
  plate.phase === "streaking" && plate.touched && plate.pass < PASSES;

/** Any streaked plate can be incubated, even one whose cells all went into the flame. */
export const canIncubate = (plate: Plate) =>
  plate.phase === "streaking" && plate.marks.length > 0;

/** One step of the loop on the agar. A step off the agar changes nothing. */
export function drag(plate: Plate, x: number, y: number): Plate {
  if (!canDrag(plate, x, y)) return plate;
  const random = generator(plate.seed);

  let load = plate.load;
  const marks = plate.marks.map((mark) => {
    if (mark.pass === plate.pass || mark.cells === 0) return mark;
    if (Math.hypot(mark.x - x, mark.y - y) > TOUCH) return mark;
    const taken = share(mark.cells, PICKUP, random);
    load += taken;
    return taken ? { ...mark, cells: mark.cells - taken } : mark;
  });

  const shed = share(load, SHED, random);
  // An empty mark beside another of this streak says nothing new, so scribbling in one spot adds none.
  const beside = (mark: Mark) =>
    mark.pass === plate.pass && Math.hypot(mark.x - x, mark.y - y) < STEP / 2;
  if (shed > 0 || !marks.some(beside)) marks.push({ x, y, cells: shed, pass: plate.pass });

  return { ...plate, load: load - shed, touched: true, marks, seed: random.seed() };
}

/** Kill everything on the loop and turn the plate for the next streak. */
export function flame(plate: Plate): Plate {
  if (!canFlame(plate)) return plate;
  return {
    ...plate,
    burned: plate.burned + plate.load,
    load: 0,
    pass: plate.pass + 1,
    touched: false,
  };
}

/** Every cell left on the agar becomes one colony. Crowded ones stay small. */
export function incubate(plate: Plate): Plate {
  if (!canIncubate(plate)) return plate;
  const random = generator(plate.seed);
  const spots: { x: number; y: number }[] = [];
  for (const mark of plate.marks) {
    for (let i = 0; i < mark.cells; i++) {
      const angle = random.next() * Math.PI * 2;
      const reach = Math.sqrt(random.next()) * LOOP_WIDTH;
      spots.push({
        x: mark.x + Math.cos(angle) * reach,
        y: mark.y + Math.sin(angle) * reach,
      });
    }
  }
  return {
    ...plate,
    phase: "grown",
    colonies: grow(spots, random.next),
    seed: random.seed(),
  };
}

export function countAlone(plate: Plate) {
  return plate.colonies.filter((colony) => colony.alone).length;
}

/** Colonies this near compete for food, so they stay small. */
const CROWD = 0.075;
/** Clear agar a colony needs on every side before you could pick it cleanly. */
export const GAP = 0.045;
const BIGGEST = 0.028;
/** No colony further away than this can matter to another one. */
const REACH = Math.max(CROWD, BIGGEST * 2 + GAP);

function grow(spots: { x: number; y: number }[], next: () => number): Colony[] {
  // Only neighbours within REACH matter, so look them up by square, not one by one.
  const squares = new Map<string, number[]>();
  const square = (n: number) => Math.floor(n / REACH);
  spots.forEach((spot, i) => {
    const key = `${square(spot.x)},${square(spot.y)}`;
    const here = squares.get(key);
    if (here) here.push(i);
    else squares.set(key, [i]);
  });
  /** True when `test` holds for every neighbour. Keeps no list: a dense streak has millions of pairs. */
  const everyNear = (i: number, test: (j: number, distance: number) => boolean) => {
    const { x, y } = spots[i];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (const j of squares.get(`${square(x) + dx},${square(y) + dy}`) ?? []) {
          if (j === i) continue;
          const squared = (spots[j].x - x) ** 2 + (spots[j].y - y) ** 2;
          if (squared < REACH ** 2 && !test(j, Math.sqrt(squared))) return false;
        }
      }
    }
    return true;
  };
  const sizes = spots.map((_, i) => {
    let crowd = 0;
    everyNear(i, (_, distance) => {
      if (distance < CROWD) crowd++;
      return true;
    });
    return (BIGGEST - next() * 0.007) / (1 + crowd * 0.16) ** 0.62;
  });
  return spots.map((spot, i) => ({
    ...spot,
    r: sizes[i],
    alone: everyNear(i, (j, distance) => distance > sizes[i] + sizes[j] + GAP),
  }));
}

/** The points between two places on the plate, one STEP apart. */
export function stepsBetween(
  from: { x: number; y: number },
  to: { x: number; y: number },
): { x: number; y: number }[] {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const count = Math.floor(length / STEP);
  return Array.from({ length: count }, (_, i) => {
    const t = ((i + 1) * STEP) / length;
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
  });
}

/**
 * The textbook four-streak pattern. Each pass is the same zigzag turned a
 * little under a quarter, whose first strokes cross the end of the last one. It
 * stays clear of every earlier streak, or it would pick up the crowd again.
 */
export function textbookPath(pass: number): { x: number; y: number }[] {
  const { turn, strokes, depth, inward, back, ahead, crossing } = PATTERN[pass - 1];
  const corners: { x: number; y: number }[] = [];
  for (let i = 0; i < strokes; i++) {
    const down = depth - i * inward;
    const half = Math.sqrt(Math.max(0, 0.88 ** 2 - down ** 2));
    const from = -half * (i < crossing ? 1 : back);
    const to = half * ahead;
    for (const along of i % 2 ? [to, from] : [from, to]) {
      corners.push({
        x: down * Math.cos(turn) - along * Math.sin(turn),
        y: down * Math.sin(turn) + along * Math.cos(turn),
      });
    }
  }
  return corners.flatMap((corner, i) =>
    i === 0 ? [corner] : stepsBetween(corners[i - 1], corner),
  );
}

/**
 * turn: where on the rim the pass sits, in radians. depth, inward: how far from
 * the centre the first stroke is, and how much closer each next one comes.
 * back, ahead: how much of the chord a stroke uses on each side.
 */
const PATTERN = [
  { turn: -2.5, strokes: 8, depth: 0.82, inward: 0.05, back: 1, ahead: 1, crossing: 0 },
  { turn: -1.2, strokes: 7, depth: 0.76, inward: 0.052, back: 0.3, ahead: 0.94, crossing: 5 },
  { turn: 0.1, strokes: 7, depth: 0.76, inward: 0.054, back: 0.3, ahead: 0.94, crossing: 5 },
  { turn: 1.45, strokes: 8, depth: 0.76, inward: 0.12, back: 0.3, ahead: 0.4, crossing: 4 },
];

/** False while a later streak has crossed nothing, so nothing will grow in it. */
export const hasPickedUp = (plate: Plate) =>
  plate.pass === 1 ||
  plate.load > 0 ||
  plate.marks.some((mark) => mark.pass === plate.pass && mark.cells > 0);

/** Ways to turn the textbook streak, nearest first. */
const TURNS = Array.from({ length: 24 }, (_, i) => (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI) / 12);

/**
 * The textbook streak for this pass, turned or mirrored to fit what is already on
 * the plate: it crosses the last streak and keeps clear of the ones before. After
 * textbook streaks that is the textbook streak itself. Null when every way misses the
 * last streak or drags cells out of an older one.
 */
export function pathFor(plate: Plate): { x: number; y: number }[] | null {
  const book = textbookPath(plate.pass);
  if (plate.pass === 1) return book;
  const earlier = plate.marks.filter((mark) => mark.cells > 0 && mark.pass < plate.pass);
  const total = earlier.reduce((sum, mark) => sum + (mark.pass === plate.pass - 1 ? mark.cells : 0), 0);

  let best: { path: typeof book; score: number } | null = null;
  for (const flip of [1, -1]) {
    for (const turn of TURNS) {
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      const path = book.map(({ x, y }) => ({ x: x * flip * cos - y * sin, y: x * flip * sin + y * cos }));
      let last = 0;
      let older = 0;
      for (const mark of earlier) {
        // Every third point is enough, with a wider berth for the streaks to keep clear of.
        const reach = mark.pass === plate.pass - 1 ? TOUCH : TOUCH * 1.3;
        let hit = false;
        for (let i = 0; i < path.length && !hit; i += 3) {
          hit = (path[i].x - mark.x) ** 2 + (path[i].y - mark.y) ** 2 <= reach ** 2;
        }
        if (hit && mark.pass === plate.pass - 1) last += mark.cells;
        else if (hit) older += mark.cells;
      }
      // A textbook streak crosses about a quarter of the cells in the last one.
      if (turn === 0 && flip === 1 && !older && last > total * 0.1) return book;
      const score = older * 3 + Math.abs(last - total / 4);
      if (last > older * 4 && (!best || score < best.score)) best = { path, score };
    }
  }
  return best && best.path;
}

/** The whole job done by the book. Same seed, same plate. */
export function textbookPlate(seed: number): Plate {
  let plate = newPlate(seed);
  for (let pass = 1; pass <= PASSES; pass++) {
    for (const { x, y } of textbookPath(pass)) plate = drag(plate, x, y);
    plate = flame(plate);
  }
  return incubate(plate);
}

/** A share of whole cells. The leftover fraction is a chance of one more. */
function share(cells: number, rate: number, random: { next: () => number }) {
  const exact = cells * rate;
  const whole = Math.floor(exact);
  return whole + (random.next() < exact - whole ? 1 : 0);
}

/** Mulberry32: small, seeded, and the same in every browser. */
function generator(seed: number) {
  let state = seed >>> 0;
  return {
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    seed: () => state,
  };
}
