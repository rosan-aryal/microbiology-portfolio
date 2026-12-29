import type { Profile } from "../../lib/profile";

/** A made-up person who has only just started, for tests only. It stays this blank whatever the real profile says. */
export const profile: Profile = {
  name: "Testina",
  intro: "I study microbiology.",
  email: "",
  cv: "",
  siteUrl: "",
  links: [],
  education: [{ degree: "Bachelor’s degree in Microbiology", school: "", year: "", status: "Completed" }],
  teaching: { statement: "I have taught.", roles: [{ title: "Teaching", place: "", dates: "", did: [] }] },
  lab: {
    statement: "I have worked as a lab assistant.",
    roles: [{ title: "Lab assistant", place: "", dates: "", did: [] }],
    techniques: [],
  },
  research: {
    statement: "I have done research.",
    projects: [{ title: "", question: "", method: "", finding: "", place: "", dates: "", link: "" }],
  },
};
