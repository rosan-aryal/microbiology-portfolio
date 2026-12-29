import Image from "next/image";
import { ButtonLink } from "@/components/button";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="shell grid min-h-svh grid-cols-1 content-center items-center gap-10 py-12 md:grid-cols-2">
      <div>
        <h1 className="display text-say">Nothing grew here.</h1>
        <p className="mt-5 max-w-[34ch] text-lead">
          There is no page at this address. It may have moved, or the link may have a typing mistake.
        </p>
        <p className="mt-8">
          <ButtonLink href="/">Go to the home page</ButtonLink>
        </p>
      </div>
      <Image
        src="/plate-empty.webp"
        alt=""
        width={1400}
        height={1400}
        unoptimized
        className="mx-auto w-full max-w-lg rounded-full"
      />
    </main>
  );
}
