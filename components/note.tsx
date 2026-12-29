import type { ReactNode } from "react";

/**
 * A reminder to the site's owner about a blank in content/profile.ts.
 * Only `npm run dev` shows it. The built site leaves it out.
 */
export function Note({ show, field, children }: { show: boolean; field: string; children: ReactNode }) {
  if (!show || process.env.NODE_ENV === "production") return null;
  return (
    <p className="label mt-6 max-w-md border border-dashed border-current px-4 py-3" data-note={field}>
      Only you see this. {children} <br />
      <code className="font-mono text-[0.875rem]">content/profile.ts: {field}</code>
    </p>
  );
}
