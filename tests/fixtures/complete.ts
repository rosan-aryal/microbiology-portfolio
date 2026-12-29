import type { Profile } from "../../lib/profile";
import { profile as full } from "./full.ts";

/** The made-up person with nothing left blank at all. full.ts keeps a few blanks on purpose. */
export const profile: Profile = {
  ...full,
  teaching: { ...full.teaching, roles: full.teaching.roles.slice(0, 1) },
  research: { ...full.research, projects: full.research.projects.slice(0, 1) },
};
