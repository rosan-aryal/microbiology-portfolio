import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { profile } from "../content/profile.ts";
import { hasDetail, mistakes, missingFacts, type Profile } from "../lib/profile.ts";
import { profile as full } from "./fixtures/full.ts";

const check = (file: string) =>
  spawnSync(process.execPath, ["scripts/check-content.mts", file], { encoding: "utf8" });
const complete: Profile = {
  ...full,
  teaching: { ...full.teaching, roles: full.teaching.roles.slice(0, 1) },
  research: { ...full.research, projects: full.research.projects.slice(0, 1) },
};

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
  for (const email of ["a@b", "a b@c.de", "@c.de", "a@c.", "a@@c.de", "a@c.de?cc=x@y.z"]) {
    assert.deepEqual(fields({ email }), ["email"], email);
  }
  for (const email of ["", "a@b.co", "first.last+tag@mail.example.ac.in"]) {
    assert.deepEqual(fields({ email }), [], email);
  }
  for (const siteUrl of ["example.com", "javascript:alert(1)", "https://localhost", "https://a b.com"]) {
    assert.deepEqual(fields({ siteUrl }), ["siteUrl"], siteUrl);
  }
  for (const cv of ["cv.pdf", "/my cv.pdf", "//evil.example.com", "/"]) {
    assert.deepEqual(fields({ cv }), ["cv"], cv);
  }
  assert.deepEqual(fields({ name: "" }), ["name"]);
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
  const real = check("content/profile.ts");
  assert.equal(real.status, 0, real.stderr);

  const bad = check("tests/fixtures/broken.ts");
  assert.equal(bad.status, 1);
  for (const field of ["email", "cv", "siteUrl", "links[0].label", "links[1].url", "research.projects[0].link"]) {
    assert.ok(bad.stdout.includes(field), `${field} is not named`);
  }

  const good = check("tests/fixtures/full.ts");
  assert.equal(good.status, 0);
  assert.ok(good.stdout.includes("research.projects[1].question"));
});
