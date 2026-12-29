import { filled } from "@/lib/profile";
import { ButtonLink } from "./button";
import { CopyEmail } from "./copy-email";

export function ContactSection({
  email,
  links,
}: {
  email: string;
  links: { label: string; url: string }[];
}) {
  const shown = links.filter((link) => filled(link.url));
  return (
    <section id="contact" className="border-t border-rule">
      <div className="shell py-20 lg:py-28">
        <h2 className="display text-say">Get in touch.</h2>
        {filled(email) && (
          <>
            <p className="mt-8 text-lead" id="email-address">
              {email}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href={`mailto:${email}`}>Write an email</ButtonLink>
              <CopyEmail email={email} />
            </div>
          </>
        )}
        {shown.length > 0 && (
          <ul className="label mt-8 flex flex-wrap gap-x-8">
            {shown.map((link) => (
              <li key={link.url} className="max-w-full">
                <a
                  href={link.url}
                  className="flex min-h-11 min-w-11 items-center wrap-anywhere underline underline-offset-4 hover:text-agar"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
