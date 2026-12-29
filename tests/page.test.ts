/** Renders the page in memory with profiles the two browser builds do not cover. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { build } from "esbuild";
import type { Profile } from "../lib/profile.ts";
import { profile as complete } from "./fixtures/complete.ts";
import { profile as partial } from "./fixtures/partial.ts";

type Mode = "development" | "production";
const require = createRequire(import.meta.url);

async function pageFor(mode: Mode) {
  const { outputFiles } = await build({
    stdin: {
      contents: `import Home from "./app/page"; import { renderToStaticMarkup } from "react-dom/server";
        export default () => renderToStaticMarkup(<Home />);`,
      loader: "tsx",
      resolveDir: ".",
    },
    bundle: true,
    write: false,
    platform: "node",
    format: "cjs",
    jsx: "automatic",
    external: ["react", "react-dom"],
    define: { "process.env.NODE_ENV": JSON.stringify(mode) },
    plugins: [
      {
        name: "test profile",
        setup({ onResolve, onLoad }) {
          onResolve({ filter: /^@\/content\/profile$/ }, () => ({ path: "profile", namespace: "test" }));
          onLoad({ filter: /.*/, namespace: "test" }, () => ({
            contents: "module.exports = { get profile() { return globalThis.testProfile; } };",
          }));
        },
      },
    ],
  });
  const made = { exports: {} as { default: () => string } };
  new Function("module", "exports", "require", outputFiles[0].text)(made, made.exports, require);
  return (profile: Profile) => {
    Object.assign(globalThis, { testProfile: profile });
    return made.exports.default();
  };
}
const [dev, live] = [await pageFor("development"), await pageFor("production")];

const orcid = { label: "ORCID", url: "https://orcid.org/0000-0000-0000-0000" };

test("the contact section is there for an email, a link or both, and gone without", () => {
  for (const [email, links] of [["", []], ["", [orcid]], ["a@b.co", []], ["a@b.co", [orcid]]] as const) {
    const html = live({ ...partial, email, links: [...links] });
    const some = !!email || links.length > 0;
    assert.equal(html.includes('id="contact"'), some);
    assert.equal(html.includes('href="#contact"'), some);
    assert.equal(html.includes("mailto:"), !!email);
    assert.equal(html.includes("Copy the address"), !!email);
    assert.equal(html.includes(orcid.url), links.length > 0);
  }
});

test("while editing, a half-filled entry still says what is missing, and the built page never does", () => {
  const profile = structuredClone(partial);
  profile.teaching.roles[0].place = "Example School";
  profile.education[0].school = "Example College";
  profile.links = [orcid];
  Object.assign(profile.research.projects[0], { title: "Example project" });
  const html = dev(profile);
  for (const field of [
    "email", "cv", "siteUrl", "education[0].year", "teaching.roles[0].dates", "teaching.roles[0].did",
    "lab.roles[0].place", "lab.techniques", "research.projects[0].method", "research.projects[0].link",
  ]) {
    assert.ok(html.includes(`>${field}</code>`), `${field} has no note`);
  }
  assert.ok(!html.includes(">teaching.roles[0].place</code>"));
  assert.doesNotMatch(live(profile), /data-note|content\/profile/);
  assert.doesNotMatch(dev(complete), /data-note/);
});

test("a job with only a title says why it is not on the page", () => {
  const roles = [...partial.teaching.roles, { title: "Science tutor", place: "", dates: "", did: [] }];
  const html = dev({ ...partial, teaching: { ...partial.teaching, roles } });
  assert.match(html, /stays off the site until it has more than a title\.[^]*teaching\.roles\[1\]\.place/);
});

test("a half-typed address or an empty heading never breaks the preview, and says what is wrong", () => {
  const profile = structuredClone(complete);
  profile.research.projects[0].link = "example.org/thesis";
  profile.siteUrl = "example.org";
  profile.lab.statement = "";
  const html = dev(profile);
  assert.ok(!html.includes('href="example.org/thesis"'));
  for (const field of ["research.projects[0].link", "siteUrl", "lab.statement"]) {
    assert.ok(html.includes(`>${field}</code>`), `${field} has no note`);
  }
});

test("a degree says it is completed only when the profile does, and no degree means no section", () => {
  const words = (education: Profile["education"]) => {
    const html = live({ ...partial, education });
    return html.includes('id="education"') ? html.split('id="education"')[1].split("</section>")[0].replace(/<[^>]+>/g, "|") : "";
  };
  const blank = { degree: "Master of Science", school: "", year: "", status: "" };
  assert.match(words(partial.education), /Completed/);
  assert.doesNotMatch(words([blank]), /Completed/i);
  assert.match(words([{ ...blank, school: "Example School", status: "In progress" }]), /Example School\|.*In progress/);
  assert.doesNotMatch(words([{ ...blank, year: "2026", status: "Completed" }]), /Completed/);
  for (const education of [[], [{ ...blank, degree: "", school: "Example School", year: "2026" }]]) {
    assert.equal(words(education), "");
    const profile = { ...partial, education };
    assert.ok(!live(profile).includes("#education"));
    assert.ok(dev(profile).includes(education.length ? ">education[0].degree</code>" : ">education</code>"));
  }
});
