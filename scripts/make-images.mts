/**
 * Draws every still picture with the site's own code: npm run images
 * Run it after changing lib/streak.ts, lib/draw-plate.ts, lib/draw-figures.ts or the
 * numbers in content/dilutions.ts. Then look at the pictures.
 */
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const bundle = await build({
  stdin: {
    contents: `
      import { canvas, drawPlate } from "./lib/draw-plate";
      import { dilution, discDiffusion, swarm } from "./lib/draw-figures";
      import { dilutions } from "./content/dilutions";
      import { textbookPlate } from "./lib/streak";
      const plate = (size, grown) => {
        const made = canvas(size);
        drawPlate(made.getContext("2d"), size, { plate: grown ? textbookPlate(1) : null });
        return made;
      };
      window.pictures = () => [
        ["public/plate-empty.webp", plate(1400, false)],
        ["public/plate-grown.webp", plate(1400, true)],
        ["assets/plate.png", plate(760, true)],
        ["app/apple-icon.png", plate(180, true)],
        ["public/swarm.webp", swarm(1100)],
        ["public/discs.webp", discDiffusion(1100)],
        ...dilutions.map(({ colonies, radius }, i) => [
          "public/dilution-" + (i + 1) + ".webp", dilution(620, colonies, radius, i + 5),
        ]),
      ].map(([file, made]) => [file, made.toDataURL(file.endsWith("png") ? "image/png" : "image/webp", 0.84)]);`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
});

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
await page.addScriptTag({ content: bundle.outputFiles[0].text });
const pictures = await page.evaluate(() =>
  (window as unknown as { pictures: () => [string, string][] }).pictures(),
);
await browser.close();
for (const [file, url] of pictures) {
  const data = Buffer.from(url.split(",")[1], "base64");
  writeFileSync(file, data);
  console.log(`${file}  ${Math.round(data.length / 1024)} KB`);
}
