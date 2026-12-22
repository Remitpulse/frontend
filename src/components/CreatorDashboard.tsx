import { useMemo, useState } from "react";
import { useAsync } from "../hooks/useAsync.js";
import { ErrorBanner } from "./ErrorBanner.js";
import { ResourceGridSkeleton } from "./ResourceCardSkeleton.js";
import { ExplorerLink } from "./ExplorerLink.js";
import { fetchMyResources } from "../api/resources.js";
import {
  EmptyState,
  Notice,
  onchainTone,
  Pill,
  SealThumb,
  Stat,
  verificationTone,
} from "./ui.js";

export interface DashboardResource {
  id: string;
  title: string;
  price: string;
  resourceType: string;
  walletAddress: string;
  verificationStatus: string;
  onchainStatus: string;
  onchainTxHash?: string;
  listed: boolean;
  accessUrl: string;
  description?: string | null;
  externalUrl?: string | null;
}

interface Props {
  apiKey: string;
  onEditPrice: (resource: DashboardResource) => void;
  onTransferOwnership: (resource: DashboardResource) => void;
  onRegister: (resource: DashboardResource) => void;
}

const needsRegistration = (r: DashboardResource) =>
  r.verificationStatus === "verified" && r.onchainStatus !== "registered";

/**
 * Creator-only view of resources published by the authenticated API key,
 * separate from the public catalog. Surfaces verification, on-chain, price,
 * and listing state, plus entry points into the existing edit-price,
 * transfer-ownership, and register flows (#164).
 */
export function CreatorDashboard({ apiKey, onEditPrice, onTransferOwnership, onRegister }: Props) {
  const { status, data, error, retry } = useAsync<DashboardResource[]>(
    () => fetchMyResources(apiKey),
    [apiKey],
  );

  const resources = data ?? [];
  const [verifying, setVerifying] = useState("");
  const [verifyError, setVerifyError] = useState("");

  async function handleVerify(resource: DashboardResource) {
    setVerifying(resource.id);
    setVerifyError("");
    try {
      const { verifyResource } = await import("../lib/verifyResource.js");
      await verifyResource(resource, apiKey);
      retry();
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setVerifying("");
    }
  }
  const isLoading = status === "idle" || status === "loading";

  const summary = useMemo(() => {
    const onSale = resources.filter((r) => r.listed && r.onchainStatus === "registered").length;
    const verified = resources.filter((r) => r.verificationStatus === "verified").length;
    const registered = resources.filter((r) => r.onchainStatus === "registered").length;
    const pendingRegistration = resources.filter(needsRegistration).length;
    return { total: resources.length, onSale, verified, registered, pendingRegistration };
  }, [resources]);

  if (isLoading) return <ResourceGridSkeleton count={6} />;

  if (status === "error") {
    return <ErrorBanner message={error ?? "Failed to load your resources."} onRetry={retry} />;
  }

  if (resources.length === 0) {
    return (
      <EmptyState title="No resources yet">Publish a resource to see it here.</EmptyState>
    );
  }

  return (
    <div className="rp-flow">
      <div className="rp-stats">
        <Stat label={summary.total === 1 ? "Resource" : "Resources"} value={String(summary.total)} />
        <Stat label="On sale" value={String(summary.onSale)} />
        <Stat label="Passed verification" value={String(summary.verified)} />
        <Stat label="On the registry" value={String(summary.registered)} />
      </div>

      {summary.pendingRegistration > 0 && (
        <Notice tone="orange">
          {summary.pendingRegistration} resource{summary.pendingRegistration !== 1 ? "s" : ""}{" "}
          verified but not yet registered on-chain. Register to put{" "}
          {summary.pendingRegistration !== 1 ? "them" : "it"} on sale.
        </Notice>
      )}

      {verifyError && (
        <Notice tone="red" role="alert">
          {verifyError}
        </Notice>
      )}

      <ul role="list" className="rp-group">
        {resources.map((r) => (
          <li key={r.id}>
            <div className="rp-row rp-row--wrap">
              <SealThumb id={r.id} />
              <div className="rp-row__main">
                <p>{r.title}</p>
                <p>{r.resourceType}</p>
              </div>
              <strong className="tabular-nums">{r.price} USDC</strong>
              <div className="rp-row__tools">
                <Pill tone={r.listed ? "green" : "gray"}>{r.listed ? "listed" : "unlisted"}</Pill>
                <Pill tone={verificationTone(r.verificationStatus)}>{r.verificationStatus}</Pill>
                {r.onchainStatus === "registered" && r.onchainTxHash ? (
                  <ExplorerLink type="tx" value={r.onchainTxHash}>
                    <Pill tone="blue">{r.onchainStatus}</Pill>
                  </ExplorerLink>
                ) : (
                  <Pill tone={onchainTone(r.onchainStatus)}>
                    {r.onchainStatus === "none" ? "not on-chain" : r.onchainStatus}
                  </Pill>
                )}
              </div>
              <div className="rp-row__tools">
                {r.verificationStatus === "pending" && (
                  <button
                    type="button"
                    onClick={() => handleVerify(r)}
                    disabled={verifying !== ""}
                    className="rp-btn rp-btn--primary rp-btn--sm"
                  >
                    {verifying === r.id ? "Verifying…" : "Verify (0.10 USDC)"}
                  </button>
                )}
                {needsRegistration(r) && (
                  <button
                    type="button"
                    onClick={() => onRegister(r)}
                    className="rp-btn rp-btn--primary rp-btn--sm"
                  >
                    Register
                  </button>
                )}
                <button type="button" onClick={() => onEditPrice(r)} className="rp-btn rp-btn--sm">
                  Edit price
                </button>
                <button
                  type="button"
                  onClick={() => onTransferOwnership(r)}
                  className="rp-btn rp-btn--sm"
                >
                  Transfer
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
