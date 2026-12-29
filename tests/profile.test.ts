import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { profile } from "../content/profile.ts";
import { hasDetail, mistakes, missingFacts, type Profile } from "../lib/profile.ts";
import { lineOf } from "../scripts/line-of.mts";
import { profile as complete } from "./fixtures/complete.ts";

const check = (file: string, folder = "tests/fixtures/public") =>
  spawnSync(process.execPath, ["scripts/check-content.mts", file, folder], { encoding: "utf8" });

test("a complete profile has nothing missing and nothing wrong", () => {
  assert.deepEqual(missingFacts(complete), []);
  assert.deepEqual(mistakes(complete), []);
});

test("blanking any one fact names exactly that fact", () => {
  type Change = (copy: Profile) => void;
  const cases: Record<string, Change> = {
    name: (p) => (p.name = " "),
    intro: (p) => (p.intro = ""),
    email: (p) => (p.email = ""),
    cv: (p) => (p.cv = ""),
    siteUrl: (p) => (p.siteUrl = ""),
    links: (p) => (p.links = []),
    "links[1].url": (p) => (p.links[1].url = ""),
    education: (p) => (p.education = []),
    "education[1].degree": (p) => (p.education[1].degree = ""),
    "education[1].school": (p) => (p.education[1].school = ""),
    "education[0].year": (p) => (p.education[0].year = "\n"),
    "teaching.roles": (p) => (p.teaching.roles = []),
    "teaching.roles[0].title": (p) => (p.teaching.roles[0].title = ""),
    "teaching.roles[0].place": (p) => (p.teaching.roles[0].place = ""),
    "teaching.roles[0].dates": (p) => (p.teaching.roles[0].dates = ""),
    "teaching.roles[0].did": (p) => (p.teaching.roles[0].did = ["", " "]),
    "lab.roles": (p) => (p.lab.roles = []),
    "lab.techniques": (p) => (p.lab.techniques = []),
    "research.projects": (p) => (p.research.projects = []),
    "research.projects[0].title": (p) => (p.research.projects[0].title = ""),
    "research.projects[0].question": (p) => (p.research.projects[0].question = ""),
    "research.projects[0].method": (p) => (p.research.projects[0].method = ""),
    "research.projects[0].finding": (p) => (p.research.projects[0].finding = ""),
    "research.projects[0].place": (p) => (p.research.projects[0].place = ""),
    "research.projects[0].dates": (p) => (p.research.projects[0].dates = ""),
    "research.projects[0].link": (p) => (p.research.projects[0].link = ""),
  };
  for (const [field, change] of Object.entries(cases)) {
    const copy = structuredClone(complete);
    change(copy);
    assert.deepEqual(missingFacts(copy).map((item) => item.field), [field]);
  }
});

test("an entry with only a title has no detail", () => {
  const role = { title: "Lab assistant", place: "", dates: "", did: [""] };
  assert.equal(hasDetail(role), false);
  assert.equal(hasDetail({ ...role, dates: "2020" }), true);
  assert.equal(hasDetail({ ...role, did: ["Poured plates"] }), true);
});

test("emails and links that would not work are refused", () => {
  const fields = (change: Partial<Profile>) => mistakes({ ...complete, ...change }).map((item) => item.field);
  for (const email of ["a@b", "a b@c.de", "@c.de", "a@c.", "a@@c.de", "a@c.de?cc=x@y.z", "a@abc/xyz.com", "a@x.y,", "a@x.com?subject=Hello", "a..b@c.de", ".a@c.de", "a@-c.de", "a@1.2", "a@b.-com", "a@example.com-", `a@${"b".repeat(64)}.com`, "a?b@c.de", "Me <a@c.de>"]) {
    assert.deepEqual(fields({ email }), ["email"], email);
  }
  for (const email of ["", "a@b.co", "first.last+tag@mail.example.ac.in"]) {
    assert.deepEqual(fields({ email }), [], email);
  }
  for (const siteUrl of ["example.com", "javascript:alert(1)", "https://localhost", "https://a b.com", "https://.", "https://example..com", "https://-a.com", "https://example.-com", "https://example.org-/a", "ftp://a.com"]) {
    assert.deepEqual(fields({ siteUrl }), ["siteUrl"], siteUrl);
  }
  for (const cv of ["cv.pdf", "/my cv.pdf", "//evil.example.com", "/", "/cv.docx", "/cv.pdf?x"]) {
    assert.deepEqual(fields({ cv }), ["cv"], cv);
  }
  assert.deepEqual(mistakes(complete, ["/cv-test.pdf"]), []);
  for (const files of [[], ["/CV-test.pdf"]]) assert.deepEqual(mistakes(complete, files).map((item) => item.field), ["cv"]);
  assert.deepEqual(fields({ name: "" }), ["name"]);
  assert.deepEqual(fields({ lab: { ...complete.lab, statement: " " } }), ["lab.statement"]);
  assert.deepEqual(fields({ siteUrl: "http://example.com" }), []);
  assert.deepEqual(fields({ siteUrl: "https://example.com/a b" }), ["siteUrl"]);
  assert.deepEqual(fields({ links: [{ label: "", url: "" }] }), [], "an unused link block is not a mistake");
});

test("the profile that ships is valid and claims nothing it was not told", () => {
  assert.deepEqual(mistakes(profile), []);
  const known = /^(name|intro|education\[0\]\.degree|teaching\.roles\[0\]\.title|lab\.roles\[0\]\.title)$/;
  assert.ok(missingFacts(profile).every((item) => !known.test(item.field)));
});

test("content:check lists blanks, passes a full file and stops a broken one", () => {
  const real = check("content/profile.ts", "public");
  assert.equal(real.status, 0, real.stderr);

  const bad = check("tests/fixtures/broken.ts");
  assert.equal(bad.status, 1);
  for (const field of ["email", "cv", "siteUrl", "links[0].label", "links[1].url", "research.projects[0].link"]) {
    assert.ok(bad.stdout.includes(field), `${field} is not named`);
  }

  const partly = check("tests/fixtures/full.ts");
  assert.equal(partly.status, 0);
  assert.ok(partly.stdout.includes("research.projects[1].question"));

  const good = check("tests/fixtures/complete.ts");
  assert.equal(good.status, 0);
  assert.match(good.stdout, /^\s*Everything in \S+ is filled in\.\s*$/);

  const noFile = check("tests/fixtures/complete.ts", "public");
  assert.equal(noFile.status, 1);
  assert.match(noFile.stdout, /There is no cv-test\.pdf in the public folder/);
});

test("content:check gives the line to edit", () => {
  const source = readFileSync("content/profile.ts", "utf8");
  const lines = source.split("\n");
  for (const { field } of missingFacts(profile)) {
    const last = field.match(/\w+(?=[^\w]*$)/)![0];
    assert.ok(lines[lineOf(source, field) - 1].includes(`${last}:`), field);
  }
  const small = 'export const profile = {\n  links: [\n    { label: "A" },\n    { url: "" },\n  ],\n};';
  const at = (field: string) => lineOf(small, field);
  assert.deepEqual([at("links"), at("links[0].url"), at("links[1].url"), at("email")], [2, 3, 4, 1]);
});
