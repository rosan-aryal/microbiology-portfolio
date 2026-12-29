import type { Profile } from "../../lib/profile";

/** A made-up person with every field filled, for tests only. Nothing here is real. */
export const profile: Profile = {
  name: "Testina Śāstravahanapura",
  intro:
    "I study microbiology. This is a made-up profile that the tests use to check a full page, with a sentence long enough to wrap a few times on a small phone.",
  email: "testina.long.address.for.wrapping@student.example.com",
  cv: "/cv-test.pdf",
  siteUrl: "https://portfolio.example.com",
  links: [
    { label: "LinkedIn", url: "https://www.linkedin.example.com/in/testina" },
    { label: "ORCID", url: "https://orcid.example.com/0000-0000-0000-0000" },
  ],
  education: [
    { degree: "Bachelor’s degree in Microbiology", school: "Example University", year: "2001", status: "Completed" },
    { degree: "School certificate in Science", school: "Example Higher Secondary School", year: "1998", status: "" },
  ],
  teaching: {
    statement: "I have taught.",
    roles: [
      {
        title: "Biology teacher",
        place: "Example School of Science and Technology, Exampletown",
        dates: "2001 to 2002",
        did: ["Taught an example class of made-up students.", "Wrote example worksheets, one for each week of a term that never happened."],
      },
      { title: "Tutor", place: "", dates: "2000", did: [] },
    ],
  },
  lab: {
    statement: "I have worked as a lab assistant.",
    roles: [
      { title: "Lab assistant", place: "Example Lab", dates: "2002 to 2003", did: ["Poured example plates.", "", "Kept an example logbook."] },
    ],
    techniques: ["Example staining", "Example dilution", "Example-that-is-one-very-long-hyphenated-technique"],
  },
  research: {
    statement: "I have done research.",
    projects: [
      {
        title: "A made-up project with a title that runs over more than one line on most screens",
        question: "Does the page hold up when a question is long enough to need two or three lines?",
        method: "Filled every field with words that are plainly not a real study.",
        finding: "It has to, or this test fails.",
        place: "Example Department",
        dates: "2003",
        link: "https://www.example.org/paper",
      },
      { title: "Title only", question: "", method: "", finding: "", place: "", dates: "", link: "" },
    ],
  },
};
