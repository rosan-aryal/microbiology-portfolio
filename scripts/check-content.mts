/** Lists what is still blank in content/profile.ts, and stops a build that would break. */
import { pathToFileURL } from "node:url";
import { mistakes, missingFacts, type Profile } from "../lib/profile.ts";

const file = process.argv[2] ?? "content/profile.ts";
const { profile } = (await import(pathToFileURL(file).href)) as { profile: Profile };

const wrong = mistakes(profile);
const missing = missingFacts(profile);
const print = (items: { field: string; say: string }[]) => {
  const width = Math.max(...items.map((item) => item.field.length));
  for (const { field, say } of items) console.log(`  ${field.padEnd(width)}  ${say}`);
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
