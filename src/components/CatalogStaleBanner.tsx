import { Notice } from "./ui.js";

interface Props {
  syncedAt: Date | null;
}

/** Shown when the catalog is served from cache (offline or network failure). */
export function CatalogStaleBanner({ syncedAt }: Props) {
  const label = syncedAt
    ? `Showing cached catalog from ${syncedAt.toLocaleString()}. Connect to refresh.`
    : "Showing cached catalog. Connect to refresh.";

  return (
    <div style={{ marginBottom: 20 }}>
      <Notice tone="orange" role="status">
        <strong>You are offline, so the catalog may be out of date.</strong> {label}
      </Notice>
    </div>
  );
}
