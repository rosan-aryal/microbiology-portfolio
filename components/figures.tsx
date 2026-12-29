import type { ReactNode } from "react";
import { dilutions } from "@/content/dilutions";

/**
 * Three drawings, one for each kind of work. They show general microbiology
 * and make no claim about the site's owner. scripts/make-images.mts draws them.
 */

type Props = { className?: string };

function Figure({ className, caption, children }: Props & { caption: ReactNode; children: ReactNode }) {
  return (
    <figure className={className}>
      {children}
      <figcaption className="label mt-6 max-w-[46ch]">
        <span className="block">An example drawing, not my own result.</span>
        {caption}
      </figcaption>
    </figure>
  );
}

function Dish({ src, alt, size, deep }: { src: string; alt: string; size: number; deep?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      className={`block h-auto w-full rounded-full ${
        deep
          ? "shadow-[0_1.5rem_3rem_-0.5rem_rgb(20_0_4/0.7)]"
          : "shadow-[0_1rem_2.25rem_-0.75rem_rgb(60_44_20/0.42)]"
      }`}
    />
  );
}

export function SwarmRings({ className }: Props) {
  return (
    <Figure
      className={className}
      caption={
        <>
          <i className="font-serif">Proteus mirabilis</i> on agar. It grows, stops, then spreads again,
          so each ring marks one more round.
        </>
      }
    >
      <Dish
        src="/swarm.webp"
        size={1100}
        alt="Drawing of a plate with six rings of growth spreading out from the centre."
      />
    </Figure>
  );
}

export function DilutionSeries({ className }: Props) {
  return (
    <Figure
      className={className}
      caption="A dilution series. Each plate gets a tenth of the one before it. Only the second is worth counting. Below about 30 colonies, chance decides too much. Above about 300, they run together."
    >
      <ul className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4 lg:gap-x-10">
        {dilutions.map(({ dilution, colonies, count }, i) => (
          <li key={dilution}>
            <Dish src={`/dilution-${i + 1}.webp`} size={620} alt="" />
            <p className="label mt-4">
              {dilution}
              <span className={`block ${colonies >= 30 && colonies <= 300 ? "text-agar" : "text-quiet"}`}>
                {count}
              </span>
            </p>
          </li>
        ))}
      </ul>
    </Figure>
  );
}

export function DiscDiffusion({ className }: Props) {
  return (
    <Figure
      className={className}
      caption="Disc diffusion. Each paper disc holds an antibiotic. A clear ring means it stopped the bacteria there. How wide the ring must be depends on the drug."
    >
      <Dish
        src="/discs.webp"
        size={1100}
        deep
        alt="Drawing of a plate covered in growth, with six paper discs. Five have clear rings of different widths and one has none."
      />
    </Figure>
  );
}
