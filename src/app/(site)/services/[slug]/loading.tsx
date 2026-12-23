import { Container } from "@/components/ui/primitives";

/** Shown for a moment while a style page streams in; keeps the page's shape so nothing jumps. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading style" className="animate-pulse">
      <div className="border-b border-line">
        <Container className="space-y-4 pt-10 pb-8 sm:pt-16 sm:pb-12">
          <div className="h-4 w-40 rounded-full bg-line" />
          <div className="h-12 w-2/3 rounded-xl bg-line" />
          <div className="h-4 w-1/2 rounded-full bg-line" />
        </Container>
      </div>
      <Container className="grid grid-cols-[6.5rem_1fr] gap-5 py-12 sm:grid-cols-[13rem_1fr] sm:gap-10 sm:py-16">
        <div className="aspect-[4/5] rounded-card bg-line" />
        <div className="space-y-3">
          <div className="h-8 w-32 rounded-xl bg-line" />
          <div className="h-4 w-3/4 rounded-full bg-line" />
          <div className="h-4 w-2/3 rounded-full bg-line" />
        </div>
      </Container>
    </div>
  );
}
