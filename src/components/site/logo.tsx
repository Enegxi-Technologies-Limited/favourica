import Link from "next/link";

/** The plaited "F": a three-strand braid as the upright, with two loose strands for the arms. */
const PLAIT =
  "M11.86 16.8A6.4 3.5 30 1 0 22.94 23.2A6.4 3.5 30 1 0 11.86 16.8M17.06 30.2A6.4 3.5 -30 1 0 28.14 23.8A6.4 3.5 -30 1 0 17.06 30.2M11.86 30.8A6.4 3.5 30 1 0 22.94 37.2A6.4 3.5 30 1 0 11.86 30.8M17.06 44.2A6.4 3.5 -30 1 0 28.14 37.8A6.4 3.5 -30 1 0 17.06 44.2M11.86 44.8A6.4 3.5 30 1 0 22.94 51.2A6.4 3.5 30 1 0 11.86 44.8M17.06 58.2A6.4 3.5 -30 1 0 28.14 51.8A6.4 3.5 -30 1 0 17.06 58.2M11.86 58.8A6.4 3.5 30 1 0 22.94 65.2A6.4 3.5 30 1 0 11.86 58.8";
const ARMS = ["M14.5 15C22 7.5 38 6.5 50 10", "M24.5 37C30 33.5 37 33 43 34.5", "M20 66C20 72 21 75 23.5 78"];

/** The brand mark: the plaited F in a coral circle. Also the site icon (see app/icon.svg). */
export function LogoMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 84 84" className={`shrink-0 ${className}`}>
      <circle cx="42" cy="42" r="42" className="fill-coral-dark" />
      <g transform="translate(11 0)" fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
        <path d={PLAIT} strokeWidth="2.6" />
        <path d={ARMS[0]} strokeWidth="3.2" />
        <path d={ARMS[1]} strokeWidth="3" />
        <path d={ARMS[2]} strokeWidth="2.2" />
      </g>
    </svg>
  );
}

/** Mark and name together, linking home. Text takes the current colour, so it works on light and dark. */
export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const large = size === "lg";
  return (
    <Link href="/" aria-label="Favourica Hair & Beauty, home" className={`inline-flex items-center ${large ? "gap-3.5" : "gap-2.5"}`}>
      <LogoMark className={large ? "size-14" : "size-9"} />
      <span className={`font-logo font-medium leading-none ${large ? "text-5xl" : "text-[1.75rem] max-[359px]:text-[1.4rem]"}`}>Favourica</span>
    </Link>
  );
}
