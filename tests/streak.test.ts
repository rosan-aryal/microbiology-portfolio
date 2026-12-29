import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import {
  START_CELLS,
  cellsOnAgar,
  countAlone,
  drag,
  flame,
  incubate,
  newPlate,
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
  assert.equal(createHash("sha256").update(seen).digest("hex").slice(0, 16), "2f5e921bc87b68ea");
});
