import { useState } from "react";
import { useAnalytics } from "../hooks/useAnalytics.js";
import { RecentPayment, ResourceStat } from "../api/analytics.js";
import { EmptyState, Icon, Notice, SealThumb, Spinner, Stat } from "./ui.js";

interface Props {
  apiKey: string;
}

export function AnalyticsDashboard({ apiKey }: Props) {
  const { data, loading, error } = useAnalytics(apiKey);

  if (loading)
    return (
      <div className="rp-working" aria-live="polite" aria-busy="true">
        <Spinner />
        <span className="sr-only">Loading analytics…</span>
      </div>
    );

  if (error)
    return (
      <Notice tone="red" role="alert">
        Analytics could not be loaded: {error}
      </Notice>
    );

  if (!data) return null;

  const { summary, resources } = data;

  if (summary.totalResources === 0)
    return (
      <EmptyState title="No resources yet">
        Publish your first resource to start earning USDC directly to your Stellar wallet.
      </EmptyState>
    );

  return (
    <div className="rp-flow" aria-live="polite">
      <div className="rp-stats">
        <Stat
          label={`${summary.currency} earned`}
          value={String(summary.totalEarned)}
          note="Paid straight to your wallet"
        />
        <Stat
          label={summary.totalSales === 1 ? "Sale" : "Sales"}
          value={String(summary.totalSales)}
          note={`Across ${summary.totalResources} resource${summary.totalResources !== 1 ? "s" : ""}`}
        />
        <Stat
          label="Listed"
          value={`${summary.listedResources} of ${summary.totalResources}`}
          note={`${summary.verification.verified} verified, ${summary.verification.pending} pending`}
        />
      </div>

      <div className="rp-group">
        {resources.map((r) => (
          <ResourceRow key={r.id} resource={r} />
        ))}
      </div>
    </div>
  );
}

function ResourceRow({ resource: r }: { resource: ResourceStat }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="rp-row">
        <SealThumb id={r.id} />
        <span className="rp-row__main">
          <span className="block">{r.title}</span>
          <span className="block">
            {r.price} USDC, {r.verificationStatus}, {r.listed ? "listed" : "unlisted"}
          </span>
        </span>
        <span className="rp-row__end">
          <strong className="block">{r.totalEarned} USDC</strong>
          <span className="rp-secondary text-sm">
            {r.totalSales} sale{r.totalSales !== 1 ? "s" : ""}
          </span>
        </span>
        <span style={{ rotate: open ? "180deg" : "0deg", transition: "rotate .3s var(--spring)" }}>
          <Icon name="chevron" />
        </span>
      </button>

      {open && (
        <div className="px-5 pb-5 text-[15px]">
          <a href={r.accessUrl} target="_blank" rel="noreferrer" className="rp-link block truncate">
            {r.accessUrl}
          </a>
          {r.recentPayments.length > 0 && (
            <>
              <h3 className="mb-1 mt-4 font-semibold">Recent payments</h3>
              <ul className="space-y-1.5">
                {r.recentPayments.map((p, i) => (
                  <PaymentRow key={i} payment={p} />
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </>
  );
}

function PaymentRow({ payment: p }: { payment: RecentPayment }) {
  return (
    <li className="flex items-baseline justify-between gap-3">
      <span className="rp-mono">
        {p.payerAddress.slice(0, 6)}…{p.payerAddress.slice(-4)}
      </span>
      <span className="rp-secondary ml-auto">{new Date(p.paidAt).toLocaleDateString()}</span>
      <span className="font-medium">{p.amount} USDC</span>
    </li>
  );
}
