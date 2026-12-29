import { profile as full } from "./full.ts";

/** The mistakes a person is likely to make. `content:check` must refuse them. */
export const profile = {
  ...full,
  email: "testina at example.com",
  cv: "my cv.pdf",
  siteUrl: "portfolio.example.com",
  links: [{ label: "", url: "https://ok.example.com" }, { label: "Bad", url: "javascript:alert(1)" }],
  research: {
    ...full.research,
    projects: [{ ...full.research.projects[0], link: "www.example.org/paper" }],
  },
};
