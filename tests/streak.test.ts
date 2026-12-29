import assert from "node:assert/strict";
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
const inPass = (plate: ReturnType<typeof newPlate>, pass: number) =>
  plate.marks.filter((mark) => mark.pass === pass).reduce((sum, mark) => sum + mark.cells, 0);

test("a new plate, in full", () => {
  assert.deepEqual(newPlate(5), {
    phase: "streaking", pass: 1, load: 2400, burned: 0, touched: false, marks: [], colonies: [], seed: 5,
  });
});

test("the textbook way thins the cells in every pass, for 40 plates", () => {
  for (const seed of seeds) {
    const plate = textbookPlate(seed);
    const [one, two, three, four] = [1, 2, 3, 4].map((pass) => inPass(plate, pass));
    assert.ok(one > two * 4 && two > three * 2 && three > four, `seed ${seed}: ${one} ${two} ${three} ${four}`);
    assert.equal(plate.load + plate.burned + cellsOnAgar(plate), START_CELLS);
    assert.equal(plate.colonies.length, cellsOnAgar(plate));
    assert.ok(countAlone(plate) >= 10, `seed ${seed}: only ${countAlone(plate)} alone`);
  }
});

test("a short first streak with no flaming leaves almost nothing alone", () => {
  for (const seed of seeds) {
    let plate = newPlate(seed);
    for (const { x, y } of textbookPath(1)) plate = drag(plate, x, y);
    const lazy = countAlone(incubate(plate));
    assert.ok(lazy < countAlone(textbookPlate(seed)) / 2, `seed ${seed}: ${lazy}`);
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
