/** A row of five stars, filled up to `rating`, read out as "4 out of 5 stars". */
export function Stars({ rating, className = "size-4" }: { rating: number; className?: string }) {
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} aria-hidden viewBox="0 0 20 20" className={`${className} ${n <= Math.round(rating) ? "fill-amber-500" : "fill-ink/15"}`}>
          <path d="M10 1.8 12.5 7l5.7.8-4.1 4 1 5.7L10 14.8l-5.1 2.7 1-5.7-4.1-4L7.5 7Z" />
        </svg>
      ))}
    </span>
  );
}
