/**
 * Draws the still pictures of the plate with the page's own code.
 * Run it after changing lib/draw-plate.ts or lib/streak.ts: npm run images
 */
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const bundle = await build({
  stdin: {
    contents: `
      import { drawPlate } from "./lib/draw-plate";
      import { textbookPlate } from "./lib/streak";
      window.shoot = (size, grown, type) => {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        drawPlate(canvas.getContext("2d"), size, { plate: grown ? textbookPlate(1) : null });
        return canvas.toDataURL(type, 0.86);
      };`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
});

const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const page = await browser.newPage();
await page.addScriptTag({ content: bundle.outputFiles[0].text });
for (const [file, size, grown, type] of [
  ["public/plate-empty.webp", 1400, false, "image/webp"],
  ["public/plate-grown.webp", 1400, true, "image/webp"],
  ["assets/plate.png", 760, true, "image/png"],
  ["app/apple-icon.png", 180, true, "image/png"],
] as const) {
  const url = await page.evaluate(
    ([size, grown, type]) =>
      (window as unknown as { shoot: (...args: unknown[]) => string }).shoot(size, grown, type),
    [size, grown, type] as const,
  );
  const data = Buffer.from(url.split(",")[1], "base64");
  writeFileSync(file, data);
  console.log(`${file}  ${Math.round(data.length / 1024)} KB`);
}
await browser.close();
