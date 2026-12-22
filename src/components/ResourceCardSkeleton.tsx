/** Placeholder passes, the same size as real ones so the page does not jump. */
export function ResourceGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading resources…" className="rp-pass-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} aria-hidden="true" className="rp-pass rp-pass--loading" />
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}
