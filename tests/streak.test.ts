import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import {
  START_CELLS,
  cellsOnAgar,
  countAlone,
  drag,
  flame,
  hasPickedUp,
  incubate,
  newPlate,
  pathFor,
  stepsBetween,
  textbookPath,
  textbookPlate,
} from "../lib/streak.ts";

const seeds = Array.from({ length: 40 }, (_, i) => i * 7919 + 1);
/** Forty finished plates, made once and shared. */
const plates = new Map(seeds.map((seed) => [seed, textbookPlate(seed)]));
const inPass = (plate: ReturnType<typeof newPlate>, pass: number) =>
  plate.marks.filter((mark) => mark.pass === pass).reduce((sum, mark) => sum + mark.cells, 0);

test("a new plate, in full", () => {
  assert.deepEqual(newPlate(5), {
    phase: "streaking", pass: 1, load: 2400, burned: 0, touched: false, marks: [], colonies: [], seed: 5,
  });
});

test("the textbook way thins the cells in every pass, for 40 plates", () => {
  for (const [seed, plate] of plates) {
    const [one, two, three, four] = [1, 2, 3, 4].map((pass) => inPass(plate, pass));
    assert.ok(one > two * 4 && two > three * 2 && three > four, `seed ${seed}: ${one} ${two} ${three} ${four}`);
    assert.equal(plate.load + plate.burned + cellsOnAgar(plate), START_CELLS);
    assert.equal(plate.colonies.length, cellsOnAgar(plate));
    assert.ok(countAlone(plate) >= 5, `seed ${seed}: only ${countAlone(plate)} alone`);
  }
});

test("each textbook streak crosses the one before it and stays clear of the rest", () => {
  const nearest = (a: number, b: number) =>
    Math.min(...textbookPath(a).flatMap((p) => textbookPath(b).map((q) => Math.hypot(p.x - q.x, p.y - q.y))));
  for (const [pass, before] of [[2, 1], [3, 2], [4, 3]]) assert.ok(nearest(pass, before) < 0.03);
  for (const [pass, earlier] of [[3, 1], [4, 1], [4, 2]]) assert.ok(nearest(pass, earlier) > 0.15);
});

test("a short first streak with no flaming leaves almost nothing alone", () => {
  for (const [seed, careful] of plates) {
    let plate = newPlate(seed);
    for (const { x, y } of textbookPath(1)) plate = drag(plate, x, y);
    const lazy = countAlone(incubate(plate));
    assert.ok(lazy < countAlone(careful) / 2, `seed ${seed}: ${lazy}`);
  }
});

test("a flamed loop on clear agar leaves no cells", () => {
  let plate = flame(drag(newPlate(3), -0.8, 0));
  for (let i = 0; i < 40; i++) plate = drag(plate, 0.5, i / 100);
  assert.equal(inPass(plate, 2), 0);
});

test("the same seed gives the same plate", () => {
  assert.deepEqual(textbookPlate(9), textbookPlate(9));
});

test("a drag is cut into even steps, however fast the hand", () => {
  assert.deepEqual(stepsBetween({ x: 0, y: 0 }, { x: 0.01, y: 0 }), []);
  const steps = stepsBetween({ x: 0, y: 0 }, { x: 0.06, y: 0 });
  assert.deepEqual(steps.map(({ x }) => Number(x.toFixed(4))), [0.025, 0.05]);
});

test("when every cell was burned the plate still incubates, and stays empty", () => {
  const plate = drag(newPlate(1), 0, 0);
  const emptied = { ...plate, load: 0, marks: plate.marks.map((mark) => ({ ...mark, cells: 0 })) };
  const grown = incubate(emptied);
  assert.equal(grown.phase, "grown");
  assert.deepEqual(grown.colonies, []);
});

test("a clean loop picks up from an earlier streak it touches, and not from its own or one out of reach", () => {
  let first = newPlate(2);
  for (let i = 0; i < 60; i++) first = drag(first, i / 100 - 0.3, 0);
  const clean = flame(first);
  const crossed = drag(clean, 0, 0.05);
  const taken = cellsOnAgar(first) - inPass(crossed, 1);
  assert.ok(taken > 20, `only ${taken} picked up`);
  assert.equal(crossed.load + inPass(crossed, 2), taken);

  assert.equal(drag(clean, 0, 0.07).load, 0);
  assert.equal(drag(clean, 0, -0.07).load, 0);

  const again = drag(first, 0, 0);
  assert.deepEqual(again.marks.slice(0, -1), first.marks);
});

test("crowded colonies stay smaller than ones with room, and alone means clear agar around", () => {
  const { colonies } = textbookPlate(6);
  const mean = (list: typeof colonies) => list.reduce((sum, c) => sum + c.r, 0) / list.length;
  const alone = colonies.filter((colony) => colony.alone);
  assert.ok(mean(alone) > mean(colonies) * 1.8);
  for (const one of alone) {
    for (const other of colonies) {
      const gap = Math.hypot(one.x - other.x, one.y - other.y) - one.r - other.r;
      assert.ok(other === one || gap > 0.045);
    }
  }
});

test("the still pictures show the plate these rules make", () => {
  // The pictures in public and assets are drawn from this plate. When a rule changes on
  // purpose, run `npm run images`, look at them, and put the new fingerprint here.
  const plate = textbookPlate(1);
  const short = (n: number) => Math.round(n * 1000);
  const seen = JSON.stringify([
    [1, 2, 3, 4].map((pass) => textbookPath(pass).map(({ x, y }) => [short(x), short(y)])),
    plate.marks.map((mark) => mark.cells),
    plate.colonies.map(({ x, y, r, alone }) => [short(x), short(y), short(r), alone]),
  ]);
  assert.equal(createHash("sha256").update(seen).digest("hex").slice(0, 16), "4bbe45f6775c6dff");
});

/** What a hand might draw first, from side to side at some angle, by no book. */
const zigzag = (strokes: number, half: number, from: number, inward: number, turn: number) => {
  let plate = newPlate(7);
  let last: { x: number; y: number } | null = null;
  for (let i = 0; i < strokes; i++) {
    for (const along of i % 2 ? [half, -half] : [-half, half]) {
      const across = from - i * inward;
      const corner = {
        x: along * Math.cos(turn) - across * Math.sin(turn),
        y: along * Math.sin(turn) + across * Math.cos(turn),
      };
      const steps: { x: number; y: number }[] = last ? stepsBetween(last, corner) : [corner];
      for (const { x, y } of steps) plate = drag(plate, x, y);
      last = steps.at(-1) ?? last;
    }
  }
  return plate;
};

test("help after a hand-drawn first streak crosses it and ends in colonies that stand alone", () => {
  for (const [strokes, half] of [[8, 0.45], [6, 0.5], [12, 0.4]]) {
    for (let turn = 0; turn < 6; turn++) {
      let plate = zigzag(strokes, half, 0.78, 0.05, turn);
      for (let pass = 2; pass <= 4; pass++) {
        plate = flame(plate);
        const before = inPass(plate, 1);
        for (const { x, y } of pathFor(plate)!) plate = drag(plate, x, y);
        assert.ok(hasPickedUp(plate), `${strokes} strokes, turn ${turn}, streak ${pass} crossed nothing`);
        if (pass > 2) assert.ok(before - inPass(plate, 1) < before * 0.1, "it went back through the first streak");
      }
      assert.ok(countAlone(incubate(plate)) > 0);
    }
  }
});

test("after textbook streaks the help is the textbook, and with nothing in reach there is none", () => {
  for (const seed of seeds.slice(0, 8)) {
    let plate = newPlate(seed);
    for (let pass = 1; pass <= 4; pass++) {
      assert.deepEqual(pathFor(plate), textbookPath(pass));
      for (const { x, y } of textbookPath(pass)) plate = drag(plate, x, y);
      plate = flame(plate);
    }
  }
  assert.equal(pathFor(flame(drag(newPlate(1, 1), 0, 0))), null);
});

test("the help never goes back through an old streak, wherever the first one was drawn", () => {
  const cells = (plate: ReturnType<typeof newPlate>, before: number) =>
    [...Array(before - 1)].reduce((sum: number, _, i) => sum + inPass(plate, i + 1), 0);
  let refused = 0;
  for (const from of [0.78, 0.5, 0.25, 0]) {
    for (const [strokes, inward] of [[1, 0], [8, 0.025], [8, 0.05], [14, 0.08]]) {
      let plate = zigzag(strokes, 0.45, from, inward, 1);
      for (let pass = 2; pass <= 4; pass++) {
        plate = flame(plate);
        const path = pathFor(plate);
        if (!path) {
          refused++;
          break;
        }
        const [old, last] = [cells(plate, pass - 1), inPass(plate, pass - 1)];
        for (const { x, y } of path) plate = drag(plate, x, y);
        const [fromOld, fromLast] = [old - cells(plate, pass - 1), last - inPass(plate, pass - 1)];
        assert.ok(fromOld <= Math.max(3, fromLast / 2), `from ${from}, ${strokes} strokes, streak ${pass}: ${fromOld} old, ${fromLast} last`);
      }
    }
  }
  assert.ok(refused > 0, "none of these plates was hard");
});

test("a later streak that crosses nothing has picked up nothing", () => {
  const clean = flame(zigzag(8, 0.45, 0.78, 0.05, 0));
  assert.equal(hasPickedUp(drag(clean, 0, -0.7)), false);
  assert.equal(hasPickedUp(drag(clean, 0, 0.7)), true);
});

test("scribbling in one place stays small and quick to grow", () => {
  let plate = newPlate(3);
  for (let i = 0; i < 12_000; i++) plate = drag(plate, (i % 5) * 0.012, 0);
  assert.ok(plate.marks.length <= START_CELLS + 5, `${plate.marks.length} marks`);
  assert.equal(plate.load + cellsOnAgar(plate), START_CELLS);
  const memory = process.memoryUsage().heapUsed;
  incubate(plate);
  assert.ok(process.memoryUsage().heapUsed - memory < 60e6, "growing it keeps a list of every pair");
});
