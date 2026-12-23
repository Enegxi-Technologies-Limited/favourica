/** Page-shaped placeholder while an admin screen loads. */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse space-y-6">
      <div className="h-9 w-56 rounded bg-sand" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-28 rounded-card bg-sand" />
        ))}
      </div>
      <div className="h-72 rounded-card bg-sand" />
    </div>
  );
}
