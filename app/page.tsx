import { ContactSection } from "@/components/contact";
import { DilutionSeries, DiscDiffusion, SwarmRings } from "@/components/figures";
import { ButtonLink } from "@/components/button";
import { Note } from "@/components/note";
import { ProjectList, RoleList } from "@/components/entries";
import { StreakPlate } from "@/components/streak-plate";
import { profile } from "@/content/profile";
import { filled } from "@/lib/profile";

export default function Home() {
  const { name, intro, email, cv, education, teaching, lab, research } = profile;
  const hasContact = filled(email) || profile.links.some((link) => filled(link.url));
  const techniques = lab.techniques.filter(filled);
  // The longest word sets the size, so a long name never breaks in the middle.
  const longest = Math.max(4, ...name.split(/\s+/).map((word) => word.length));

  return (
    <>
      <a
        href="#main"
        className="label absolute left-4 top-0 z-20 -translate-y-full bg-ink px-4 py-3 text-glass focus:translate-y-4"
      >
        Skip to content
      </a>

      <header className="shell flex flex-wrap items-center justify-between gap-x-6 pt-3">
        <nav aria-label="Sections">
          <ul className="label -ml-3 flex flex-wrap">
            {[
              ["#teaching", "Teaching"],
              ["#lab", "Lab"],
              ["#research", "Research"],
              ["#education", "Education"],
              ...(hasContact ? [["#contact", "Contact"]] : []),
            ].map(([href, text]) => (
              <li key={href}>
                <a
                  href={href}
                  className="flex min-h-11 items-center px-3 underline-offset-4 hover:underline"
                >
                  {text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {filled(cv) && (
          <a
            href={cv}
            className="label flex min-h-11 items-center underline underline-offset-4 hover:text-agar"
          >
            CV (PDF)
          </a>
        )}
      </header>

      <main id="main">
        <section className="shell grid gap-x-12 gap-y-10 pb-20 pt-8 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,min(50vw,46rem))] lg:items-center lg:pb-16 lg:pt-4">
          <div className="lg:self-center">
            <h1
              className="display leading-[0.92]"
              style={{
                fontSize: `min(10.5rem, calc((100vw - 2.5rem) / ${(longest * 0.76).toFixed(2)}), max(3.75rem, calc(41vw / ${(longest * 0.72).toFixed(2)})))`,
              }}
            >
              {name}
            </h1>
            <p className="mt-6 max-w-[34ch] text-lead lg:mt-9">{intro}</p>
            {hasContact && (
              <p className="mt-8">
                <ButtonLink href="#contact">Get in touch</ButtonLink>
              </p>
            )}
            <Note show={!hasContact} field="email">
              Add your email. It turns on the contact section and its button here.
            </Note>
          </div>
          <StreakPlate />
        </section>

        <section id="teaching" className="border-t border-rule">
          <div className="shell grid items-center gap-x-16 gap-y-12 py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:py-32">
            <SwarmRings className="mx-auto w-full max-w-md max-lg:order-last lg:max-w-none" />
            <div>
              <h2 className="display text-say">{teaching.statement}</h2>
              <RoleList roles={teaching.roles} field="teaching.roles" />
            </div>
          </div>
        </section>

        <section id="lab" className="bg-glass">
          <div className="shell py-20 lg:py-32">
            <h2 className="display max-w-[14ch] text-say">{lab.statement}</h2>
            <RoleList roles={lab.roles} field="lab.roles" />
            {techniques.length > 0 && (
              <div className="mt-12 max-w-4xl">
                <h3 className="label text-quiet">Techniques</h3>
                <p className="mt-2 text-lead">{techniques.join(", ")}.</p>
              </div>
            )}
            <Note show={!techniques.length} field="lab.techniques">
              List the techniques you can do without help.
            </Note>
            <DilutionSeries className="mt-16 lg:mt-24" />
          </div>
        </section>

        <section id="research" className="bg-deep text-colony">
          <div className="shell grid items-center gap-x-16 gap-y-12 py-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:py-32">
            <div className="lg:self-center">
              <h2 className="display max-w-[12ch] text-say">{research.statement}</h2>
              <ProjectList projects={research.projects} />
            </div>
            <DiscDiffusion className="mx-auto w-full max-w-md self-start lg:max-w-none" />
          </div>
        </section>

        <section id="education" className="shell py-20 lg:py-28">
          <h2 className="label text-quiet">Education</h2>
          <ul className="mt-4 space-y-8">
            {education
              .filter((item) => filled(item.degree))
              .map((item) => (
                <li key={item.degree + item.school}>
                  <p className="display max-w-[22ch] text-[clamp(1.75rem,1.2rem+2.2vw,3.25rem)] leading-[1.05]">
                    {item.degree}
                  </p>
                  <p className="mt-3 text-lead">
                    {[item.school, item.year].filter(filled).join(", ") || "Completed"}
                  </p>
                </li>
              ))}
          </ul>
          <Note show={!education.some((item) => filled(item.school))} field="education">
            Add your college and the year you finished.
          </Note>
        </section>

        {hasContact && <ContactSection email={email} links={profile.links} />}
      </main>

      <footer className="border-t border-rule">
        <p className="label shell max-w-none py-8 text-quiet">
          The plates on this page are drawings and a simplified simulation, not photographs of real
          cultures.
        </p>
      </footer>
    </>
  );
}
