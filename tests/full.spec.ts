import { expect, test } from "@playwright/test";
import { profile } from "./fixtures/full";
import { FULL, expectAccessible, expectLinksToWork, expectNoSideScroll, expectVisibleFocus } from "./helpers";

test.use({ baseURL: FULL });

test("every filled fact is on the page, and blanks are not", async ({ page }) => {
  await page.goto("/");
  const words = await page.locator("main").innerText();
  const { teaching, lab, research, education } = profile;
  const facts = [
    profile.name,
    profile.intro,
    profile.email,
    ...education.flatMap((item) => [item.degree, item.school, item.year]),
    ...[...teaching.roles, ...lab.roles].flatMap((role) => [role.title, role.place, role.dates, ...role.did]),
    ...lab.techniques,
    ...research.projects.flatMap((project) =>
      Object.entries(project).flatMap(([key, text]) => (key === "link" ? [] : [text])),
    ),
  ];
  for (const fact of facts) expect(words).toContain(fact);
  await expect(page.locator("main li:empty, main p:not([role]):empty, main dd:empty")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Read it at example.org" })).toHaveAttribute(
    "href",
    "https://www.example.org/paper",
  );
  await expect(page.getByRole("link", { name: "Read my CV (PDF)" })).toHaveAttribute("href", "/cv-test.pdf");
  await expectLinksToWork(page);
  const cv = await page.request.get("/cv-test.pdf");
  expect(cv.headers()["content-type"]).toBe("application/pdf");
});

test("the focus outline is easy to see on every link and button", async ({ page }) => {
  await page.goto("/");
  await expectVisibleFocus(page, 30);
});

test("a long, full page fits a small phone and has no accessibility problems", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expectNoSideScroll(page);
  await expectAccessible(page);
  const rows = await page.locator("nav li:visible").evaluateAll((items) => new Set(items.map((item) => item.getBoundingClientRect().top)).size);
  expect(rows).toBe(1);
});

test("a link labelled with its whole address wraps at twice the text size", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  await page.locator("#contact li a").first().evaluate((link) => (link.textContent = "https://www.linkedin.com/in/example-name"));
  await expectNoSideScroll(page);
});

test("get in touch: write an email or copy the address", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.getByRole("link", { name: "Get in touch" }).click();
  await expect(page.getByRole("link", { name: "Write an email" })).toHaveAttribute("href", `mailto:${profile.email}`);
  await page.getByRole("button", { name: "Copy the address" }).click();
  await expect(page.getByText("Copied.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(profile.email);
});

test("when copying is refused, it says so and selects the address", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("refused"));
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Copy the address" }).click();
  await expect(page.getByText("Your browser blocked copying")).toBeVisible();
  expect(await page.evaluate(() => getSelection()?.toString().trim())).toBe(profile.email);
});

test("a shared link uses the site's own address", async ({ page }) => {
  await page.goto("/");
  const image = page.locator('meta[property="og:image"]');
  await expect(image).toHaveAttribute("content", `${profile.siteUrl}/share.png`);
});

test("with scripts off, there is an address to write to and no button that does nothing", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator('#contact a[href^="mailto:"]').first()).toBeVisible();
  await expect(page.getByRole("button")).toHaveCount(0);
  await context.close();
});

test("when the script never arrives, no button is there to do nothing", async ({ page }) => {
  await page.route("**/*.js", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator('#contact a[href^="mailto:"]').first()).toBeVisible();
  await expect(page.getByRole("button")).toHaveCount(0);
});
