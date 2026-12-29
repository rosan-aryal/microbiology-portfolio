import { expect, test } from "@playwright/test";
import { profile } from "../content/profile";
import { hasContact } from "../lib/profile";
import { expectAccessible, expectLinksToWork, expectNoSideScroll } from "./helpers";

const contact = hasContact(profile);

for (const [width, height] of [
  [390, 844],
  [1440, 900],
]) {
  test(`the first screen says who this is, at ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: profile.name })).toBeInViewport({ ratio: 1 });
    await expect(page.getByText(profile.intro)).toBeInViewport({ ratio: 1 });
    await expectNoSideScroll(page);
  });
}

test("teaching, lab, research and education are one click away", async ({ page }) => {
  await page.goto("/");
  for (const [link, heading] of [
    ["Teaching", profile.teaching.statement],
    ["Lab", profile.lab.statement],
    ["Research", profile.research.statement],
    ...(profile.education.some((item) => item.degree) ? [["Education", "Education"]] : []),
  ]) {
    await page.getByRole("navigation").getByRole("link", { name: link, exact: true }).click();
    await expect(page.getByRole("heading", { name: heading })).toBeInViewport();
  }
  await expectLinksToWork(page);
});

test("blanks in the profile never reach the page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-note]")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText(
    /only you see this|content\/profile|coming soon|lorem|placeholder|undefined|\bnull\b|todo/i,
  );
  // tests/page.test.ts goes through every mix of email and links.
  await expect(page.locator("#contact")).toHaveCount(contact ? 1 : 0);
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(profile.email ? 1 : 0);
});

test("no accessibility problems", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expectAccessible(page);
});

test("the smallest phone, and text at twice the size", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await expectNoSideScroll(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  await expectNoSideScroll(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoSideScroll(page);
});

for (const [width, height] of [
  [1024, 480],
  [1280, 540],
  [1280, 800],
]) {
  test(`at twice the text size the name comes first and the plate is usable, at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.addStyleTag({ content: "html { font-size: 200% !important }" });
    await expectNoSideScroll(page);
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
    const wide = async (selector: string) => (await page.locator(selector).first().boundingBox())!.width;
    expect(await wide("canvas")).toBeGreaterThan(300);
    expect(await wide('[role="status"]')).toBeGreaterThan(300);
  });
}

test("with scripts off, the words, links and picture are all there", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  for (const text of [profile.intro, profile.teaching.statement, profile.lab.statement, profile.research.statement]) {
    await expect(page.getByText(text)).toBeVisible();
  }
  await expect(page.getByRole("img", { name: /blood agar plate/ })).toBeVisible();
  // Playwright does not search inside noscript, so look at what is drawn.
  expect(await page.locator("noscript p").evaluate((node) => (node as HTMLElement).offsetHeight)).toBeGreaterThan(0);
  await expect(page.getByRole("button")).toHaveCount(0);
  await context.close();
});

test("a wrong address gives a 404 with a way home", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expectAccessible(page);
  await page.getByRole("link", { name: "Go to the home page" }).click();
  await expect(page.getByRole("heading", { level: 1, name: profile.name })).toBeVisible();
});

test("a shared link has a title, a description and a picture", async ({ page, request }) => {
  await page.goto("/");
  const meta = (name: string) => page.locator(`meta[property="${name}"]`).getAttribute("content");
  expect(await meta("og:title")).toContain(profile.name);
  expect(await meta("og:description")).toBe(profile.intro);
  const address = new URL((await meta("og:image"))!);
  // The address Render gives the build, unless the owner wrote one. See scripts/build-for-tests.mts.
  expect(address.origin).toBe(new URL(profile.siteUrl || "https://portfolio.onrender.com").origin);
  const image = await request.get(address.pathname);
  expect(image.headers()["content-type"]).toBe("image/png");
  const bytes = await image.body();
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
});

test("quick, steady and asks no other host for anything", async ({ page }) => {
  const hosts = new Set<string>();
  const problems: string[] = [];
  page.on("request", (request) => hosts.add(new URL(request.url()).hostname));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  page.on("pageerror", (error) => problems.push(error.message));
  await page.addInitScript(() => {
    const shifts = ((window as unknown as { shifts: number[] }).shifts = []);
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) shifts.push((entry as unknown as { value: number }).value as never);
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/", { waitUntil: "networkidle" });
  const shift = await page.evaluate(() =>
    (window as unknown as { shifts: number[] }).shifts.reduce((sum, value) => sum + value, 0),
  );
  expect(shift).toBeLessThan(0.05);
  expect([...hosts]).toEqual(["localhost"]);
  expect(problems).toEqual([]);
});
