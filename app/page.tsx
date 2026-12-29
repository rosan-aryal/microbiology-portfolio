import { ContactSection } from "@/components/contact";
import { DilutionSeries, DiscDiffusion, SwarmRings } from "@/components/figures";
import { ButtonLink } from "@/components/button";
import { Note } from "@/components/note";
import { ProjectList, RoleList } from "@/components/entries";
import { StreakPlate } from "@/components/streak-plate";
import { profile } from "@/content/profile";
import { filled, hasContact } from "@/lib/profile";

export default function Home() {
  const { name, intro, email, cv, education, teaching, lab, research } = profile;
  const contact = hasContact(profile);
  const degrees = education.filter((item) => filled(item.degree));
  const techniques = lab.techniques.filter(filled);
  const longest = Math.max(4, ...name.split(/\s+/).map((word) => word.length));

  return (
    <>
      <a
        href="#main"
        className="label absolute left-4 top-0 z-20 -translate-y-[120%] bg-ink px-4 py-3 text-glass focus:translate-y-4"
      >
        Skip to content
      </a>

      <header className="shell pt-3">
        <nav aria-label="Sections">
          <ul className="label -mx-2 flex flex-wrap sm:-ml-3">
            {[
              ["#teaching", "Teaching"],
              ["#lab", "Lab"],
              ["#research", "Research"],
              ...(degrees.length ? [["#education", "Education"]] : []),
              ...(contact ? [["#contact", "Contact"]] : []),
              // A narrow phone has the CV button in view already, and no room for a sixth link.
              ...(filled(cv) ? [[cv, "CV"]] : []),
            ].map(([href, text]) => (
              <li key={href} className={href === cv ? "max-sm:hidden" : undefined}>
                <a
                  href={href}
                  className="flex min-h-11 min-w-11 items-center justify-center px-2 underline-offset-4 hover:underline max-[22.5rem]:px-1.5 max-[22.5rem]:text-sm sm:px-3"
                >
                  {text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main id="main">
        <section className="shell grid grid-cols-1 gap-x-12 gap-y-10 pb-20 pt-8 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,min(50vw,46rem))] tall:lg:items-center lg:pb-16 lg:pt-4">
          <div className="@container">
            <h1
              className="display leading-[0.92]"
              // Sized to its column by its longest word, so a long name never breaks inside one.
              style={{ fontSize: `min(10.5rem, calc(100cqi / ${(longest * 0.74).toFixed(2)}))` }}
            >
              {name}
            </h1>
            {filled(intro) && <p className="mt-6 max-w-[34ch] text-lead lg:mt-9">{intro}</p>}
            {(contact || filled(cv)) && (
              <p className="mt-8 flex flex-wrap gap-3">
                {contact && <ButtonLink href="#contact">Get in touch</ButtonLink>}
                {filled(cv) && (
                  <ButtonLink kind="line" href={cv}>
                    Read my CV (PDF)
                  </ButtonLink>
                )}
              </p>
            )}
            <Note of={["name", "intro", "email", "cv", "links", "siteUrl"]} />
          </div>
          <StreakPlate />
        </section>

        <section id="teaching" className="border-t border-rule">
          <div className="shell grid grid-cols-1 items-center gap-x-16 gap-y-12 py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:py-32">
            <SwarmRings className="mx-auto w-full max-w-md max-lg:order-last lg:max-w-none" />
            <div>
              <h2 className="display text-say">{teaching.statement}</h2>
              <Note of="teaching.statement" />
              <RoleList roles={teaching.roles} field="teaching.roles" />
            </div>
          </div>
        </section>

        <section id="lab" className="bg-glass">
          <div className="shell py-20 lg:py-32">
            <h2 className="display max-w-[14ch] text-say">{lab.statement}</h2>
            <Note of="lab.statement" />
            <RoleList roles={lab.roles} field="lab.roles" />
            {techniques.length > 0 && (
              <div className="mt-12 max-w-4xl">
                <h3 className="label text-quiet">Techniques</h3>
                <p className="mt-2 text-lead">{techniques.join(", ")}.</p>
              </div>
            )}
            <Note of="lab.techniques" />
            <DilutionSeries className="mt-16 lg:mt-24" />
          </div>
        </section>

        <section id="research" className="bg-deep text-colony [--focus:var(--color-colony)]">
          <div className="shell grid grid-cols-1 items-center gap-x-16 gap-y-12 py-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:py-32">
            <div className="lg:self-center">
              <h2 className="display max-w-[12ch] text-say">{research.statement}</h2>
              <Note of="research.statement" />
              <ProjectList projects={research.projects} />
            </div>
            <DiscDiffusion className="mx-auto w-full max-w-md self-start lg:max-w-none" />
          </div>
        </section>

        {/* With no degree there is no section, except as a reminder while editing. */}
        {(degrees.length > 0 || process.env.NODE_ENV !== "production") && (
          <section id="education" className="shell py-20 lg:py-28">
            <h2 className="label text-quiet">Education</h2>
            <ul className="mt-4 space-y-8">
              {degrees.map((item, i) => {
                const lines = [[item.school, item.year].filter(filled).join(", "), filled(item.year) ? "" : item.status];
                return (
                  <li key={i}>
                    <p className="display max-w-[22ch] text-[clamp(1.75rem,1.2rem+2.2vw,3.25rem)] leading-[1.05]">
                      {item.degree}
                    </p>
                    {lines.filter(filled).map((line) => (
                      <p key={line} className="mt-3 text-lead">
                        {line}
                      </p>
                    ))}
                  </li>
                );
              })}
            </ul>
            <Note of="education" />
          </section>
        )}

        {contact && <ContactSection email={email} links={profile.links} />}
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
