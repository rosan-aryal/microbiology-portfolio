/**
 * Lists what is still blank in content/profile.ts, and stops a build that would break.
 * node scripts/check-content.mts [profile] [public folder]
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { mistakes, missingFacts, type Finding, type Profile } from "../lib/profile.ts";
import { lineOf } from "./line-of.mts";

const file = process.argv[2] ?? "content/profile.ts";
const folder = process.argv[3] ?? "public";
const { profile } = (await import(pathToFileURL(file).href)) as { profile: Profile };

const files = existsSync(folder)
  ? readdirSync(folder, { recursive: true }).map((path) => `/${String(path).replaceAll("\\", "/")}`)
  : [];
const wrong = mistakes(profile, files);
const missing = missingFacts(profile);

const source = readFileSync(file, "utf8");
const print = (items: Finding[]) => {
  const width = Math.max(...items.map((item) => item.field.length));
  for (const { field, say } of items) {
    console.log(`  line ${String(lineOf(source, field)).padStart(3)}  ${field.padEnd(width)}  ${say}`);
  }
};

if (wrong.length) {
  console.log(`\nFix these in ${file}:\n`);
  print(wrong);
}
if (missing.length) {
  console.log(`\nStill blank in ${file}. The site leaves these out until you fill them in:\n`);
  print(missing);
}
if (!wrong.length && !missing.length) console.log(`\nEverything in ${file} is filled in.`);
console.log("");
process.exitCode = wrong.length ? 1 : 0;
