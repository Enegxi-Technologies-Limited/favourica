import { BraidLoader } from "../ui/braid-loader";
import { Card, Container, Facts } from "../ui/primitives";

// The real labels, with bars about as wide as the answers that replace them.
const ROWS = [
  ["Style", "w-44 sm:w-72"],
  ["Date", "w-36 sm:w-44"],
  ["Time", "w-40 sm:w-56"],
  ["Location", "w-32 sm:w-40"],
  ["Reference", "w-24"],
  ["Total", "w-12"],
] as const;

/** A booking page while its details load: the same heading and card in the same places, so nothing jumps when they arrive. */
export function BookingSkeleton() {
  return (
    <Container width="text" className="space-y-6 py-12 sm:py-16">
      <div role="status" className="text-center">
        <p className="font-display text-4xl leading-tight sm:text-5xl">Finding your booking</p>
        {/* As tall as the text that takes its place (two lines on a phone). */}
        <div className="mt-3 flex h-[3.25rem] items-center justify-center sm:h-[1.625rem]">
          <BraidLoader size="md" />
        </div>
      </div>
      <div aria-hidden>
        <Card>
          <Facts
            rows={ROWS.map(([label, width], i) => [
              label,
              // Each bar pulses a beat after the one above, so the light runs down the card.
              <span key={label} style={{ animationDelay: `${i * 120}ms` }} className={`my-0.5 block h-4 rounded-full bg-line motion-safe:animate-pulse ${width}`} />,
            ])}
          />
        </Card>
      </div>
    </Container>
  );
}
