import { useEffect, useRef, useState } from "react";
import { fetchResourceMeta } from "../api/resources.js";
import { useAsync } from "../hooks/useAsync.js";
import { ErrorBanner } from "./ErrorBanner.js";
import { ExplorerLink } from "./ExplorerLink.js";
import { sealColor } from "../lib/seal.js";
import { Seal, Sheet, passStyle } from "./ui.js";

interface ResourcePreviewModalProps {
  resourceId: string;
  onClose: () => void;
  onCopyUrl?: (url: string) => void;
  /** Open the in-browser purchase flow for this resource (issue #219). */
  onBuy?: () => void;
}

// ---------------------------------------------------------------------------
// LazyImage – renders with a skeleton placeholder until the image has loaded.
// Falls back to a text placeholder when src is missing or the load fails.
// ---------------------------------------------------------------------------

interface LazyImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

function LazyImage({ src, alt, className = "" }: LazyImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // Use IntersectionObserver to defer the src assignment until the element
  // enters the viewport, avoiding any network fetch before it is visible.
  useEffect(() => {
    if (!src || !imgRef.current) return;

    const img = imgRef.current;
    let observer: IntersectionObserver | null = null;

    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            img.src = src;
            observer?.disconnect();
          }
        },
        { threshold: 0.1 },
      );
      observer.observe(img);
    } else {
      // Fallback for environments without IntersectionObserver (e.g. jsdom).
      img.src = src;
    }

    return () => observer?.disconnect();
  }, [src]);

  if (!src || errored) {
    return (
      <div
        aria-label={alt}
        className={`rp-secondary flex items-center justify-center rounded-2xl text-sm ${className}`}
      >
        No preview
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl ${className}`}>
      {/* Skeleton shown until image loads */}
      {!loaded && (
        <div
          aria-hidden="true"
          className="rp-pass--loading absolute inset-0"
        />
      )}
      <img
        ref={imgRef}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setErrored(true)}
        className={`w-full h-full object-cover transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// ResourcePreviewModal
// ---------------------------------------------------------------------------

export function ResourcePreviewModal({
  resourceId,
  onClose,
  onCopyUrl,
  onBuy,
}: ResourcePreviewModalProps) {
  // Fetch is initiated only when the modal mounts (i.e. when it opens), so
  // content is loaded on-demand, not before the modal is rendered (#310).
  const { status, data, error, retry } = useAsync(
    (signal) => fetchResourceMeta(resourceId, signal),
    [resourceId],
  );

  return (
    <Sheet
      title="Resource preview"
      onClose={onClose}
      describedBy={data?.description ? "preview-desc" : undefined}
    >
      {(status === "idle" || status === "loading") && (
        <div role="status" aria-busy="true">
          <div className="rp-pass rp-pass--loading" />
          <span className="sr-only">Loading preview…</span>
        </div>
      )}

      {status === "error" && (
        <ErrorBanner message={error ?? "Failed to load resource preview."} onRetry={retry} />
      )}

      {status === "success" && data && (
        <>
          <div className="rp-pass" style={passStyle(sealColor(data.id))}>
            <Seal id={data.id} className="rp-pass__seal" />
            <div className="rp-pass__body">
              <h3>{data.title}</h3>
              {data.publisherName && <p>by {data.publisherName}</p>}
            </div>
          </div>

          {data.thumbnailUrl && (
            <LazyImage
              src={data.thumbnailUrl}
              alt={`${data.title} thumbnail`}
              className="h-40 w-full"
            />
          )}

          <p id="preview-desc" className={data.description ? "" : "rp-secondary"}>
            {data.description || "The creator has not added a description."}
          </p>

          <dl className="rp-details">
            <div>
              <dt>Price</dt>
              <dd>{data.price} USDC</dd>
            </div>
            <div>
              <dt>Type</dt>
              <dd>{data.resourceType}</dd>
            </div>
            <div>
              <dt>Verification</dt>
              <dd>{data.verificationStatus}</dd>
            </div>
            <div>
              <dt>Registry</dt>
              <dd>
                {data.onchainStatus === "registered" && data.onchainTxHash ? (
                  <ExplorerLink type="tx" value={data.onchainTxHash}>
                    {data.onchainStatus}
                  </ExplorerLink>
                ) : data.onchainStatus === "none" ? (
                  "not on-chain"
                ) : (
                  data.onchainStatus
                )}
              </dd>
            </div>
          </dl>

          <div className="text-[15px]">
            <h3 className="font-semibold">Content integrity</h3>
            {data.contentHash ? (
              <>
                <p className="rp-secondary">
                  This SHA-256 fingerprint was recorded when the resource was registered. It
                  identifies the exact content, but is not a live check of what you receive.
                </p>
                <div className="mt-2 flex items-start gap-2">
                  <code className="rp-mono min-w-0 flex-1 break-all">{data.contentHash}</code>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(data.contentHash ?? "")}
                    aria-label="Copy content hash"
                    className="rp-btn rp-btn--sm"
                  >
                    Copy
                  </button>
                </div>
              </>
            ) : (
              <p className="rp-secondary">No integrity anchor available for this resource.</p>
            )}
          </div>

          <div className="rp-sheet__buttons">
            <button type="button" onClick={() => onCopyUrl?.(data.accessUrl)} className="rp-btn">
              Copy access URL
            </button>
            {onBuy && (
              <button type="button" onClick={onBuy} className="rp-btn rp-btn--primary">
                Buy
              </button>
            )}
          </div>
        </>
      )}
    </Sheet>
  );
}
