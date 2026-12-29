import { profile } from "@/content/profile";
import { missingFacts, mistakes } from "@/lib/profile";

/**
 * Reminds the site's owner what is still blank or wrong in content/profile.ts, next to where
 * it would show. It lists what `npm run content:check` lists. Only `npm run dev` shows it.
 */
export function Note({ of, hidden }: { of: string | string[]; hidden?: boolean }) {
  if (process.env.NODE_ENV === "production") return null;
  const under = [of].flat();
  const items = [...mistakes(profile), ...missingFacts(profile)].filter(({ field }) =>
    under.some((name) => field === name || field.startsWith(`${name}.`) || field.startsWith(`${name}[`)),
  );
  if (!items.length) return null;
  return (
    <div className="label mt-6 max-w-xl border border-dashed border-current px-4 py-3" data-note={under.join(" ")}>
      <p>
        Only you see this. {hidden && "This entry stays off the site until it has more than a title. "}
        To fill in, in content/profile.ts:
      </p>
      <ul className="mt-2 space-y-1">
        {items.map(({ field, say }) => (
          <li key={field}>
            <code className="font-mono text-[0.875rem]">{field}</code> {say}
          </li>
        ))}
      </ul>
    </div>
  );
}
