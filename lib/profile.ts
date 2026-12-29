/** The shape of content/profile.ts, and the check that reads it. */

export type Role = {
  title: string;
  place: string;
  dates: string;
  /** One line per thing you did. */
  did: string[];
};

export type Project = {
  title: string;
  /** What you wanted to find out. */
  question: string;
  method: string;
  finding: string;
  place: string;
  dates: string;
  /** A paper, poster or thesis, starting with https:// */
  link: string;
};

export type Education = { degree: string; school: string; year: string };

export type Profile = {
  name: string;
  /** Shown under the name, in shared links and in search results. */
  intro: string;
  /** The address of the finished site, such as https://example.com */
  siteUrl: string;
  email: string;
  /** A file in the public folder, such as /cv.pdf */
  cv: string;
  links: { label: string; url: string }[];
  education: Education[];
  teaching: { statement: string; roles: Role[] };
  lab: { statement: string; roles: Role[]; techniques: string[] };
  research: { statement: string; projects: Project[] };
};

export type Finding = { field: string; say: string };

export const filled = (text: string) => text.trim() !== "";

/** A role or project with only a title says no more than the section heading. */
export const hasDetail = (item: Role | Project) =>
  Object.entries(item).some(
    ([key, value]) =>
      key !== "title" && (Array.isArray(value) ? value.some(filled) : filled(value)),
  );

/** Facts that are still blank. The site leaves them out until they are here. */
export function missingFacts(profile: Profile): Finding[] {
  const missing: Finding[] = [];
  const need = (field: string, value: string | string[], say: string) => {
    if (Array.isArray(value) ? !value.some(filled) : !filled(value)) missing.push({ field, say });
  };

  need("name", profile.name, "Your name as you want it read.");
  need("intro", profile.intro, "One or two sentences about you.");
  need("email", profile.email, "The address people should write to. Without it nobody can reach you.");
  need("cv", profile.cv, 'Put the file in the public folder, then write "/cv.pdf".');
  need("siteUrl", profile.siteUrl, "The address of the site, for shared links. Render fills in its own.");
  need("links", profile.links.map((link) => link.url), "LinkedIn, ORCID, Google Scholar or similar.");

  if (!profile.education.length) need("education", "", "Your degree, school and year.");
  profile.education.forEach((item, i) => {
    need(`education[${i}].degree`, item.degree, "The name of the degree.");
    need(`education[${i}].school`, item.school, "The college or university.");
    need(`education[${i}].year`, item.year, "The year you finished.");
  });

  const roles = (field: string, list: Role[]) => {
    if (!list.length) need(field, "", "At least one place you worked.");
    list.forEach((role, i) => {
      need(`${field}[${i}].title`, role.title, "What the job was called.");
      need(`${field}[${i}].place`, role.place, "Where it was.");
      need(`${field}[${i}].dates`, role.dates, 'When, such as "2024 to 2025".');
      need(`${field}[${i}].did`, role.did, "Two or three things you did there.");
    });
  };
  roles("teaching.roles", profile.teaching.roles);
  roles("lab.roles", profile.lab.roles);
  need("lab.techniques", profile.lab.techniques, "Techniques you can do without help.");

  if (!profile.research.projects.length) need("research.projects", "", "At least one project.");
  profile.research.projects.forEach((project, i) => {
    const at = `research.projects[${i}]`;
    need(`${at}.title`, project.title, "The name of the project.");
    need(`${at}.question`, project.question, "What you wanted to find out.");
    need(`${at}.method`, project.method, "How you went about it.");
    need(`${at}.finding`, project.finding, "What you found, even if it was nothing.");
    need(`${at}.place`, project.place, "The lab, department or course.");
    need(`${at}.dates`, project.dates, "When you did it.");
  });
  return missing;
}

/** Things that are filled in but would not work on the page. */
export function mistakes(profile: Profile): Finding[] {
  const wrong: Finding[] = [];
  const { email, cv, siteUrl } = profile;

  if (!filled(profile.name)) {
    wrong.push({ field: "name", say: "The page needs a name. Write yours between the quotes." });
  }
  if (filled(email) && !/^[^\s@:?&]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email)) {
    wrong.push({ field: "email", say: `"${email}" is not an email address. Write it like name@example.com.` });
  }
  if (filled(cv) && !/^\/[^\s/][^\s]*$/.test(cv)) {
    wrong.push({ field: "cv", say: `"${cv}" should start with / and have no spaces, like /cv.pdf.` });
  }
  if (filled(siteUrl) && !isWebAddress(siteUrl)) {
    wrong.push({ field: "siteUrl", say: `"${siteUrl}" is not a web address. Start it with https://` });
  }
  profile.links.forEach((link, i) => {
    if (filled(link.url) && !isWebAddress(link.url)) {
      wrong.push({ field: `links[${i}].url`, say: `"${link.url}" is not a web address. Start it with https://` });
    }
    if (filled(link.url) && !filled(link.label)) {
      wrong.push({ field: `links[${i}].label`, say: `Say what ${link.url} is, such as "LinkedIn".` });
    }
  });
  profile.research.projects.forEach((project, i) => {
    if (filled(project.link) && !isWebAddress(project.link)) {
      wrong.push({
        field: `research.projects[${i}].link`,
        say: `"${project.link}" is not a web address. Start it with https://`,
      });
    }
  });
  return wrong;
}

function isWebAddress(text: string) {
  if (/\s/.test(text)) return false;
  try {
    const url = new URL(text);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".");
  } catch {
    return false;
  }
}
