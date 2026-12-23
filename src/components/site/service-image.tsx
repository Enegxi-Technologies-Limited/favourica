import Image from "next/image";

/**
 * A service's photo, or a designed placeholder when the owner hasn't uploaded one.
 * Fills its parent, which sets the size and shape (e.g. `relative aspect-[4/5] overflow-hidden`).
 * Zooms gently when hovered inside a `group`. Pass `captioned` when visible text beside it already
 * names the style, so screen readers don't hear the name twice.
 */
export function ServiceImage({
  name,
  photoUrl,
  sizes,
  priority = false,
  captioned = false,
}: {
  name: string;
  photoUrl: string | null;
  sizes: string;
  priority?: boolean;
  captioned?: boolean;
}) {
  if (photoUrl) {
    return (
      <Image
        src={photoUrl}
        alt={captioned ? "" : name}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
      />
    );
  }
  return <ServicePlaceholder name={name} />;
}

// Background and line colour pairs; each style keeps the same one everywhere it appears.
const TONES = ["bg-sand text-clay", "bg-blush text-rose/70", "bg-peach text-rose/60", "bg-ink text-clay/80"] as const;

const toneFor = (name: string) => TONES[[...name].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7) % TONES.length];

/** Line art of a three-strand plait hanging from the top edge, as one path (no ids, so any number can share a page). */
function plait(x: number, length: number) {
  const [rx, ry, step] = [7.5, 4.2, 8.5];
  const round = (n: number) => Math.round(n * 10) / 10;
  let d = "";
  for (let y = 0, i = 0; y < length; y += step, i++) {
    // Alternate tilted ovals left and right of the centre line, like the crossings of a plait.
    const side = i % 2 ? 1 : -1;
    const angle = side * -32;
    const [cx, dx, dy] = [x + side * 3.4, rx * Math.cos((angle * Math.PI) / 180), rx * Math.sin((angle * Math.PI) / 180)];
    const [start, end] = [`${round(cx - dx)} ${round(y - dy)}`, `${round(cx + dx)} ${round(y + dy)}`];
    d += `M${start}A${rx} ${ry} ${angle} 1 0 ${end}A${rx} ${ry} ${angle} 1 0 ${start}`;
  }
  const tail = `M${x} ${length + 2}`;
  return `${d}${tail}l-3 16${tail}l0 18${tail}l3 16`;
}

const PLAITS = [plait(122, 150), plait(150, 196), plait(178, 128)].join("");

/** Shown on the site and in the admin photo editor when a service has no photo yet. */
export function ServicePlaceholder({ name }: { name: string }) {
  return (
    <svg aria-hidden viewBox="0 0 200 250" preserveAspectRatio="xMidYMid slice" className={`absolute inset-0 size-full ${toneFor(name)}`}>
      <path d={PLAITS} fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="16" y="232" fill="currentColor" className="font-display text-[110px]">
        {name.charAt(0)}
      </text>
    </svg>
  );
}
