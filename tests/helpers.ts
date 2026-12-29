import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export const FULL = "http://localhost:3102";

/** Fails on any WCAG 2.2 AA problem axe can see. */
export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
}

export async function expectNoSideScroll(page: Page) {
  const [content, screen] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(content).toBeLessThanOrEqual(screen);
}

/** Every #link lands on something, and every other link has an address. */
export async function expectLinksToWork(page: Page) {
  const dead = await page.locator("a").evaluateAll((links) =>
    links
      .map((link) => link.getAttribute("href") ?? "")
      .filter((href) => !href || (href.startsWith("#") && !document.getElementById(href.slice(1)))),
  );
  expect(dead).toEqual([]);
}
