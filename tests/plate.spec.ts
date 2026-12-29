import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { PASSES, countAlone, drag, flame, incubate, newPlate, stepsBetween, textbookPath } from "../lib/streak";
import { expectAccessible } from "./helpers";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const plate = (page: Page) => page.locator("canvas");
const status = (page: Page) => page.getByRole("status").first();

/** Every run gets the same cells, so a drawn plate can be compared with the rules alone. */
const sameCells = (target: Page | BrowserContext) => target.addInitScript(() => void (Math.random = () => 0.5));
test.beforeEach(({ page }) => sameCells(page));

/** The points a hand goes through in one pass, a few steps apart. The site fills in the rest. */
const byHand = (pass: number) => textbookPath(pass).filter((_, i) => i % 4 === 0);

/** The same points on the screen. */
async function route(page: Page, pass: number) {
  const box = (await plate(page).boundingBox())!;
  return byHand(pass).map(({ x, y }) => ({
    x: box.x + (box.width / 2) * (1 + x * 0.925),
    y: box.y + (box.height / 2) * (1 + y * 0.925),
  }));
}

async function readPlate(page: Page) {
  await expect(plate(page)).toHaveAttribute("data-phase", "grown");
  const text = await status(page).innerText();
  const [, total, alone] = text.match(/^([\d,]+) colonies grew, and (\d+) stand alone/) ?? [];
  return { total: Number(total?.replace(",", "")), alone: Number(alone) };
}

/** The page lost nothing of what the hand drew: it grew what the rules grow from the same drags. */
async function expectWhatWasDrawn(page: Page) {
  let drawn = newPlate(2 ** 31);
  for (let pass = 1; pass <= PASSES; pass++) {
    let [last] = byHand(pass);
    drawn = drag(drawn, last.x, last.y);
    for (const point of byHand(pass)) {
      for (const step of stepsBetween(last, point)) drawn = drag(drawn, (last = step).x, step.y);
    }
    drawn = flame(drawn);
  }
  drawn = incubate(drawn);
  expect(await readPlate(page)).toEqual({ total: drawn.colonies.length, alone: countAlone(drawn) });
}

/** The page drew the streaks itself. */
async function expectGoodPlate(page: Page) {
  const { total, alone } = await readPlate(page);
  expect(total).toBeGreaterThan(1000);
  expect(alone).toBeGreaterThanOrEqual(5);
}

test("by mouse: streak, flame, incubate, and see colonies that stand alone", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await button(page, "Streak it yourself").click();
  for (let pass = 1; pass <= 4; pass++) {
    await expect(status(page)).toContainText(`Streak ${pass} of 4`);
    const [first, ...rest] = await route(page, pass);
    await page.mouse.move(first.x, first.y);
    await page.mouse.down();
    for (const { x, y } of rest) await page.mouse.move(x, y);
    await page.mouse.up();
    await expect(status(page)).toContainText("That is long enough.");
    if (pass < 4) await button(page, "Flame the loop").click();
  }
  await expect(button(page, "Flame the loop")).toHaveCount(0);
  // The count is the reward, so it waits for the colonies. A second click does no harm.
  await button(page, "Incubate").dblclick();
  await expect(status(page)).toHaveText(/^Incubating\./);
  expect(await page.evaluate(() => getSelection()?.toString())).toBe("");
  await expectWhatWasDrawn(page);
  await button(page, "Streak another plate").click();
  await expect(status(page)).toContainText("Streak 1 of 4");
});

test("by touch: the page scrolls until the visitor chooses to streak", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await sameCells(context);
  const page = await context.newPage();
  await page.goto("/");
  const touchAction = () => plate(page).evaluate((node) => getComputedStyle(node).touchAction);
  expect(await touchAction()).toBe("auto");
  await button(page, "Streak it yourself").tap();
  expect(await touchAction()).toBe("none");
  // The whole plate is on the screen, wherever the page was scrolled to.
  await expect(plate(page)).toBeInViewport({ ratio: 0.99 });
  await page.waitForTimeout(500);

  const finger = await context.newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: { x: number; y: number }[]) =>
    finger.send("Input.dispatchTouchEvent", { type, touchPoints });
  const scrolled = await page.evaluate(() => scrollY);
  for (let pass = 1; pass <= 4; pass++) {
    const [first, ...rest] = await route(page, pass);
    await send("touchStart", [first]);
    for (const point of rest) await send("touchMove", [point]);
    await send("touchEnd", []);
    if (pass < 4) {
      // Chrome drops a tap that lands within about 0.1 seconds of a drag. No hand is that fast.
      await page.waitForTimeout(500);
      await button(page, "Flame the loop").tap();
      await expect(status(page)).toContainText(`Streak ${pass + 1} of 4`);
    }
  }
  expect(await page.evaluate(() => scrollY)).toBe(scrolled);
  await page.waitForTimeout(500);
  await button(page, "Incubate").tap();
  await expectWhatWasDrawn(page);
  expect(await touchAction()).toBe("auto");
  await context.close();
});

test("a second finger that lifts does not cut the streak short", async ({ browser }) => {
  const grown = async (extra: boolean) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await sameCells(context);
    const page = await context.newPage();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await button(page, "Streak it yourself").tap();
    const box = (await plate(page).boundingBox())!;
    const at = (x: number, y: number, id: number) => ({ x: box.x + box.width * x, y: box.y + box.height * y, id });
    const finger = await context.newCDPSession(page);
    const send = (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: object[]) =>
      finger.send("Input.dispatchTouchEvent", { type, touchPoints } as never);
    await send("touchStart", [at(0.2, 0.4, 1)]);
    await send("touchMove", [at(0.45, 0.4, 1)]);
    if (extra) {
      await send("touchStart", [at(0.45, 0.4, 1), at(0.5, 0.7, 2)]);
      // The point named here is the one that lifts.
      await send("touchEnd", [at(0.5, 0.7, 2)]);
    }
    await send("touchMove", [at(0.8, 0.4, 1)]);
    await send("touchEnd", []);
    await page.waitForTimeout(500);
    await button(page, "Incubate").click();
    await expect(plate(page)).toHaveAttribute("data-phase", "grown");
    const text = await status(page).innerText();
    await context.close();
    return text;
  };
  const alone = await grown(false);
  expect(alone).toMatch(/^\d+ colonies grew/);
  expect(await grown(true)).toBe(alone);
});

test("help follows a hand-drawn streak, and a streak that crosses nothing says so", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await button(page, "Streak it yourself").click();
  await expect(plate(page)).toBeInViewport({ ratio: 0.99 });
  const box = (await plate(page).boundingBox())!;
  const zigzag = async (from: number, to: number) => {
    const at = (x: number, y: number) => [box.x + box.width * x, box.y + box.height * y] as const;
    await page.mouse.move(...at(0.3, from));
    await page.mouse.down();
    for (let i = 0; i <= 8; i++) {
      const y = from + ((to - from) * i) / 8;
      for (const x of i % 2 ? [0.7, 0.3] : [0.3, 0.7]) await page.mouse.move(...at(x, y));
    }
    await page.mouse.up();
  };
  await zigzag(0.88, 0.7);
  await button(page, "Flame the loop").click();
  await zigzag(0.15, 0.3);
  await expect(status(page)).toHaveText("Streak 2 of 4. The loop has picked up no cells, so nothing will grow here. Cross your last streak.");
  await button(page, "Do this streak for me").click();
  await expect(status(page)).toHaveText("Streak 2 of 4. That is long enough. Flame the loop.");
});

test("by keyboard alone, with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const press = async (name: string) => {
    for (let i = 0; i < 12; i++) {
      if (await button(page, name).evaluate((node) => node === document.activeElement).catch(() => false)) {
        return page.keyboard.press("Enter");
      }
      await page.keyboard.press("Tab");
    }
    throw new Error(`Tab never reached "${name}"`);
  };
  await press("Streak it yourself");
  await expectAccessible(page);
  await press("Incubate");
  await expect(status(page)).toContainText("Drag across the agar first");
  for (let pass = 1; pass <= 4; pass++) {
    await press("Do this streak for me");
    if (pass < 4) await press("Flame the loop");
  }
  await press("Incubate");
  await expectGoodPlate(page);
});

test("with reduced motion, a double-click on Incubate keeps the result", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await button(page, "Streak it yourself").click();
  for (let pass = 1; pass <= 4; pass++) {
    await button(page, "Do this streak for me").click();
    // The second half of the last one lands where Incubate is about to be.
    if (pass < 4) await button(page, "Flame the loop").dblclick();
    if (pass < 4) await expect(status(page)).toHaveText(new RegExp(`^Streak ${pass + 1} of 4\\. The loop is clean|^Streak ${pass + 1} of 4\\. Cross`));
  }
  // Now Incubate sits where "Streak another plate" is about to appear.
  await button(page, "Incubate").dblclick();
  await button(page, "Streak another plate").waitFor();
  await expect(plate(page)).toHaveAttribute("data-phase", "grown");
  await expect(status(page)).toContainText("colonies grew");
});

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [480, 320],
  [568, 320],
  [844, 390],
]) {
  test(`the plate and every button share the screen, at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const allInView = async (...names: string[]) => {
      await expect(plate(page)).toBeInViewport({ ratio: 0.99 });
      for (const name of names) await expect(button(page, name)).toBeInViewport({ ratio: 0.99 });
    };
    await button(page, "Streak it yourself").click();
    for (let pass = 1; pass <= 4; pass++) {
      await allInView("Incubate", "Do this streak for me", "Stop", ...(pass < 4 ? ["Flame the loop"] : []));
      if (pass === 4) break;
      await button(page, "Do this streak for me").click();
      await button(page, "Flame the loop").click();
    }
    // One crowded streak: the longest answer, and the one that sends people to the demo.
    await button(page, "Stop").click();
    await button(page, "Streak it yourself").click();
    await button(page, "Do this streak for me").click();
    await button(page, "Incubate").click();
    await button(page, "Show me how").waitFor();
    await allInView("Streak another plate", "Show me how");
  });
}

test("show me how runs to the end by itself", async ({ page }) => {
  await page.goto("/");
  await button(page, "Show me how").click();
  await expect(status(page)).toContainText("Streak 3 of 4", { timeout: 15_000 });
  await expect(plate(page)).toHaveAttribute("data-phase", "grown", { timeout: 20_000 });
  await expectGoodPlate(page);
});

test("too early, stopped halfway and pressed twice", async ({ page }) => {
  await page.goto("/");
  await button(page, "Streak it yourself").click();
  await button(page, "Flame the loop").click({ force: true });
  await expect(status(page)).toHaveText("Streak 1 of 4. Drag across the agar first, then flame the loop.");
  await button(page, "Incubate").click({ force: true });
  await expect(status(page)).toHaveText("Streak 1 of 4. Drag across the agar first, then incubate.");

  // What was said too early is gone once the streak is drawn, or it would cover the result.
  await button(page, "Do this streak for me").click();
  await expect(status(page)).toHaveText("Streak 1 of 4. That is long enough. Flame the loop.", { timeout: 10_000 });
  await button(page, "Do this streak for me").click();
  await button(page, "Stop").click();
  await expect(plate(page)).toHaveAttribute("data-phase", "sample");
  await page.waitForTimeout(800);
  await expect(plate(page)).toHaveAttribute("data-phase", "sample");

  await button(page, "Streak it yourself").click();
  await button(page, "Do this streak for me").click();
  await button(page, "Flame the loop").dblclick();
  await expect(status(page)).toContainText("Streak 2 of 4");
});
