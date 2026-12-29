import { filled, hasDetail, isWebAddress, type Project, type Role } from "@/lib/profile";
import { Note } from "./note";

export function RoleList({ roles, field }: { roles: Role[]; field: string }) {
  const entries = roles.map((role, i) => ({ role, at: `${field}[${i}]` }));
  const shown = entries.filter(({ role }) => hasDetail(role));
  return (
    <>
      {shown.length > 0 && (
        <ul className="mt-12 max-w-4xl">
          {shown.map(({ role, at }) => (
            <li
              key={at}
              className="grid gap-x-10 gap-y-3 border-t border-rule py-7 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
            >
              <Where dates={role.dates} place={role.place} />
              <div>
                {filled(role.title) && <h3 className="font-sans text-title font-semibold">{role.title}</h3>}
                {role.did.some(filled) && (
                  <ul className="mt-3 max-w-[60ch] space-y-2">
                    {role.did.filter(filled).map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                )}
                <Note of={at} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {!roles.length && <Note of={field} />}
      {entries
        .filter(({ role }) => !hasDetail(role))
        .map(({ at }) => (
          <Note key={at} of={at} hidden />
        ))}
    </>
  );
}

export function ProjectList({ projects }: { projects: Project[] }) {
  const entries = projects.map((project, i) => ({ project, at: `research.projects[${i}]` }));
  const isShown = (project: Project) => filled(project.title) || hasDetail(project);
  const shown = entries.filter(({ project }) => isShown(project));
  return (
    <>
      {shown.length > 0 && (
        <ul className="mt-12">
          {shown.map(({ project, at }) => (
            <li key={at} className="border-t border-blush/50 py-8">
              {filled(project.title) && (
                <h3 className="max-w-[32ch] font-sans text-title font-semibold">{project.title}</h3>
              )}
              <Where dates={project.dates} place={project.place} inline />
              <dl className="mt-5 grid max-w-[68ch] gap-x-8 gap-y-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-y-3">
                {(
                  [
                    ["Question", project.question],
                    ["Method", project.method],
                    ["Finding", project.finding],
                  ] as const
                )
                  .filter(([, text]) => filled(text))
                  .map(([term, text]) => (
                    <div key={term} className="contents">
                      <dt className="label pt-1 text-blush">{term}</dt>
                      <dd className="mb-3 sm:mb-0">{text}</dd>
                    </div>
                  ))}
              </dl>
              {isWebAddress(project.link) && (
                <a
                  href={project.link}
                  className="label mt-4 inline-flex min-h-11 max-w-full items-center wrap-anywhere underline underline-offset-4 hover:text-glass"
                >
                  Read it at {new URL(project.link).hostname.replace(/^www\./, "")}
                </a>
              )}
              <Note of={at} />
            </li>
          ))}
        </ul>
      )}
      {!projects.length && <Note of="research.projects" />}
      {entries
        .filter(({ project }) => !isShown(project))
        .map(({ at }) => (
          <Note key={at} of={at} />
        ))}
    </>
  );
}

function Where({ dates, place, inline }: { dates: string; place: string; inline?: boolean }) {
  const parts = [place, dates].filter(filled);
  if (!parts.length) return inline ? null : <span aria-hidden="true" />;
  if (inline) return <p className="label mt-2 text-blush">{parts.join(", ")}</p>;
  return (
    <div className="label pt-1 text-quiet">
      {parts.map((part) => (
        <p key={part}>{part}</p>
      ))}
    </div>
  );
}
