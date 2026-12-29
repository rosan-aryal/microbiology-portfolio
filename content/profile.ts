import type { Profile } from "@/lib/profile";

/**
 * Everything the site says about you is in this file.
 *
 * Write between the quotes. Anything left as "" or [] stays off the site, so a
 * half-filled page never shows a gap. To see what is still blank, run:
 *
 *   npm run content:check
 */
export const profile: Profile = {
  name: "Adarsh",
  intro:
    "I study microbiology. I have finished my bachelor’s degree, and I have experience in teaching, as a lab assistant and in research.",

  // How people reach you. Fill in the email first: it adds the contact section.
  email: "",
  cv: "", // Put the file in the public folder, then write "/cv.pdf".
  links: [
    // { label: "LinkedIn", url: "https://www.linkedin.com/in/your-name" },
  ],

  // The address of the site, such as "https://example.com". Render fills in its
  // own address, so there you need this only for a domain of your own.
  siteUrl: "",

  education: [
    // The status shows until you fill in the year.
    { degree: "Bachelor’s degree in Microbiology", school: "", year: "", status: "Completed" },
  ],

  teaching: {
    statement: "I have taught.",
    roles: [
      {
        title: "Teaching",
        place: "",
        dates: "",
        did: [], // One line for each, such as ["First thing", "Second thing"].
      },
    ],
  },

  lab: {
    statement: "I have worked as a lab assistant.",
    roles: [{ title: "Lab assistant", place: "", dates: "", did: [] }],
    techniques: [], // Such as ["Gram staining", "Serial dilution"]. Only ones you can do.
  },

  research: {
    statement: "I have done research.",
    projects: [
      // Copy this block for each project.
      {
        title: "",
        question: "", // What you wanted to find out.
        method: "",
        finding: "",
        place: "",
        dates: "",
        link: "", // A paper, poster or thesis, starting with https://
      },
    ],
  },
};
