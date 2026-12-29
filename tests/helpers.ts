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

/** Every #link lands on something, and every other link on this site answers. */
export async function expectLinksToWork(page: Page) {
  const dead = await page.locator("a").evaluateAll((links) =>
    links
      .map((link) => link.getAttribute("href") ?? "")
      .filter((href) => !href || (href.startsWith("#") && !document.getElementById(href.slice(1)))),
  );
  expect(dead).toEqual([]);
  const own = await page.locator("a").evaluateAll((links) =>
    links.map((link) => (link as HTMLAnchorElement).href).filter((href) => href.startsWith(location.origin)),
  );
  for (const href of new Set(own)) expect((await page.request.get(href)).status(), href).toBe(200);
}

/** Tabs through the page and checks that the focus outline stands out from what is behind it. */
export async function expectVisibleFocus(page: Page, stops: number) {
  for (let i = 0; i < stops; i++) {
    await page.keyboard.press("Tab");
    const seen = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body) return null;
      const light = (color: string) => {
        const [r, g, b] = color.match(/[\d.]+/g)!.slice(0, 3).map((n) => {
          const c = Number(n) / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
      };
      let behind = element.parentElement;
      while (behind && getComputedStyle(behind).backgroundColor === "rgba(0, 0, 0, 0)") behind = behind.parentElement;
      const style = getComputedStyle(element);
      const [a, b] = [light(style.outlineColor), light(getComputedStyle(behind ?? document.documentElement).backgroundColor)];
      return { name: element.textContent, width: parseFloat(style.outlineWidth), contrast: Math.max(a, b) / Math.min(a, b) };
    });
    if (!seen) return;
    expect(seen.width, `${seen.name}`).toBeGreaterThanOrEqual(2);
    expect(seen.contrast, `${seen.name}`).toBeGreaterThanOrEqual(3);
  }
}
