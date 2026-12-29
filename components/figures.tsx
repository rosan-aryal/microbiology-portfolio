import type { ReactNode } from "react";

/**
 * Three drawings, one for each kind of work. They show general microbiology
 * and make no claim about the site's owner.
 */

type Props = { className?: string };

/** The same "random" numbers on every build. */
function numbers(seed: number) {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}
/** Short numbers keep the page small. */
const short = (n: number) => Math.round(n * 10) / 10;

function Figure({ className, caption, children }: Props & { caption: ReactNode; children: ReactNode }) {
  return (
    <figure className={className}>
      {children}
      <figcaption className="label mt-5 max-w-[46ch]">{caption}</figcaption>
    </figure>
  );
}

function Dish({ agar, edge }: { agar: string; edge: string }) {
  return (
    <>
      <circle r="100" fill="#c5d0d3" />
      <circle r="98" fill="#fbfdfd" />
      <circle r="95.500" fill={edge} />
      <circle r="94" fill={agar} />
    </>
  );
}

/** A closed, slightly uneven ring, as a growing front really is. */
function front(radius: number, wobble: number, next: () => number) {
  const waves = [3, 5, 8].map((n) => ({ n, size: next() * wobble, shift: next() * 6.283 }));
  const points = Array.from({ length: 72 }, (_, i) => {
    const angle = (i / 72) * Math.PI * 2;
    const r = radius + waves.reduce((sum, w) => sum + w.size * Math.sin(w.n * angle + w.shift), 0);
    return `${short(Math.cos(angle) * r)} ${short(Math.sin(angle) * r)}`;
  });
  return `M${points.join("L")}Z`;
}

export function SwarmRings({ className }: Props) {
  const next = numbers(11);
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
      <svg viewBox="-101 -101 202 202" role="img" aria-label="Drawing of a plate with six rings spreading out from the centre.">
        <Dish agar="#d9b968" edge="#a9843a" />
        <defs>
          {/* One terrace, repeated: thin where it set off, thick where it stopped. */}
          <radialGradient id="swarm" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="13.500" spreadMethod="repeat">
            <stop offset="0" stopColor="#ecd79a" />
            <stop offset="0.55" stopColor="#f6e9c0" />
            <stop offset="0.86" stopColor="#fffaf0" />
            <stop offset="0.94" stopColor="#c49f55" />
            <stop offset="1" stopColor="#ecd79a" />
          </radialGradient>
        </defs>
        <path d={front(81, 0.55, next)} fill="url(#swarm)" stroke="#fffaf0" strokeWidth="1.200" />
        <circle r="4.500" fill="#fffaf0" stroke="#a9843a" strokeOpacity="0.6" />
      </svg>
    </Figure>
  );
}

const plates = [
  { dilution: "1 in 1,000", colonies: 1480, count: "Too many to count" },
  { dilution: "1 in 10,000", colonies: 152, count: "152 colonies" },
  { dilution: "1 in 100,000", colonies: 14, count: "14 colonies" },
  { dilution: "1 in 1,000,000", colonies: 2, count: "2 colonies" },
];

export function DilutionSeries({ className }: Props) {
  return (
    <Figure
      className={className}
      caption="A dilution series. Each plate gets a tenth of the one before it. Only the second is worth counting: below about 30 colonies chance decides too much, and above about 300 they run together."
    >
      <ul className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4 lg:gap-x-10">
        {plates.map(({ dilution, colonies, count }, plate) => {
          const next = numbers(plate + 5);
          const size = [1.5, 2.5, 3.6, 4][plate];
          const dots = Array.from({ length: colonies }, () => {
            const angle = next() * Math.PI * 2;
            const reach = Math.sqrt(next()) * 88;
            return `M${short(Math.cos(angle) * reach)} ${short(Math.sin(angle) * reach)}h0`;
          }).join("");
          return (
            <li key={dilution}>
              <svg viewBox="-101 -101 202 202" aria-hidden="true">
                <Dish agar="#e9d9a6" edge="#c4a75f" />
                {/* One path of round dots is far lighter than a circle for each colony. */}
                <path d={dots} stroke="#8a5f22" strokeOpacity="0.55" strokeWidth={size * 2 + 1.2} strokeLinecap="round" />
                <path d={dots} stroke="#fffaf0" strokeWidth={size * 2} strokeLinecap="round" />
              </svg>
              <p className="label mt-3">
                {dilution}
                <span className={`block ${plate === 1 ? "text-agar" : "text-quiet"}`}>{count}</span>
              </p>
            </li>
          );
        })}
      </ul>
    </Figure>
  );
}

const discs = [
  { x: -2, y: -58, zone: 27 },
  { x: 53, y: -25, zone: 17 },
  { x: 50, y: 37, zone: 31 },
  { x: -8, y: 60, zone: 7 },
  { x: -57, y: 28, zone: 22 },
  { x: -52, y: -30, zone: 12 },
];

export function DiscDiffusion({ className }: Props) {
  const next = numbers(29);
  return (
    <Figure
      className={className}
      caption="Disc diffusion. Each paper disc holds an antibiotic. A clear ring means it stopped the bacteria there. How wide the ring must be depends on the drug."
    >
      <svg
        viewBox="-101 -101 202 202"
        role="img"
        aria-label="Drawing of a plate covered in growth, with six paper discs. Five have clear rings of different widths and one has none."
      >
        <Dish agar="#d9c48b" edge="#a98c4b" />
        <path
          d={Array.from({ length: 1500 }, () => {
            const angle = next() * Math.PI * 2;
            const reach = Math.sqrt(next()) * 92;
            return `M${short(Math.cos(angle) * reach)} ${short(Math.sin(angle) * reach)}h0`;
          }).join("")}
          stroke="#fff6da"
          strokeOpacity="0.55"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {discs.map(({ x, y, zone }) => (
          <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
            {zone > 8 && (
              <path d={front(zone, 0.16, next)} fill="#b8964f" stroke="#fffaf0" strokeOpacity="0.55" strokeWidth="0.800" />
            )}
            <circle r="6.500" cx="0.800" cy="1" fill="#3b2a10" fillOpacity="0.35" />
            <circle r="6.500" fill="#fdfdfb" />
          </g>
        ))}
      </svg>
    </Figure>
  );
}
