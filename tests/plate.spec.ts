import { expect, test, type Page } from "@playwright/test";
import { textbookPath } from "../lib/streak";
import { expectAccessible } from "./helpers";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const plate = (page: Page) => page.locator("canvas");
const status = (page: Page) => page.getByRole("status").first();

/** Where a pass goes on the screen, a point every few steps. The site fills in the rest. */
async function route(page: Page, pass: number) {
  const box = (await plate(page).boundingBox())!;
  return textbookPath(pass)
    .filter((_, i) => i % 4 === 0)
    .map(({ x, y }) => ({
      x: box.x + (box.width / 2) * (1 + x * 0.925),
      y: box.y + (box.height / 2) * (1 + y * 0.925),
    }));
}

async function expectGoodPlate(page: Page) {
  await expect(plate(page)).toHaveAttribute("data-phase", "grown");
  const text = await status(page).innerText();
  const [, total, alone] = text.match(/^([\d,]+) colonies grew, and (\d+) stand alone/) ?? [];
  expect(Number(total?.replace(",", ""))).toBeGreaterThan(1000);
  expect(Number(alone)).toBeGreaterThanOrEqual(8);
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
    if (pass < 4) await button(page, "Flame the loop").click();
  }
  await expect(button(page, "Flame the loop")).toHaveCount(0);
  await button(page, "Incubate").click();
  await expectGoodPlate(page);
  await button(page, "Streak another plate").click();
  await expect(status(page)).toContainText("Streak 1 of 4");
});

test("by touch: the page scrolls until the visitor chooses to streak", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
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
  await expectGoodPlate(page);
  expect(await touchAction()).toBe("auto");
  await context.close();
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
  for (let pass = 1; pass <= 4; pass++) {
    await press("Do this streak for me");
    if (pass < 4) await press("Flame the loop");
  }
  await press("Incubate");
  await expectGoodPlate(page);
});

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
