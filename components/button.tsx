import type { ComponentProps } from "react";

const look =
  "label inline-flex min-h-12 items-center justify-center border px-5 py-2.5 text-center transition-[color,background-color,border-color] duration-150 aria-disabled:cursor-not-allowed";
const kinds = {
  solid:
    "border-agar bg-agar text-glass hover:border-deep hover:bg-deep active:bg-ink aria-disabled:border-rule aria-disabled:bg-transparent aria-disabled:text-quiet",
  ink: "border-ink bg-ink text-glass hover:border-agar hover:bg-agar active:bg-deep",
  line: "border-ink text-ink hover:bg-ink hover:text-glass active:bg-deep aria-disabled:border-rule aria-disabled:bg-transparent aria-disabled:text-quiet",
};

type Kind = { kind?: keyof typeof kinds };

export function Button({ kind = "solid", className = "", ...rest }: Kind & ComponentProps<"button">) {
  return <button type="button" className={`${look} ${kinds[kind]} ${className}`} {...rest} />;
}

export function ButtonLink({ kind = "solid", ...rest }: Kind & ComponentProps<"a">) {
  return <a className={`${look} ${kinds[kind]}`} {...rest} />;
}
