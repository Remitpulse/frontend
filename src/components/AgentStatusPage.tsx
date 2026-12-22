import { fetchAgentStatus, type AgentActivity } from "../api/agent.js";
import { useAsync } from "../hooks/useAsync.js";
import { ErrorBanner } from "./ErrorBanner.js";
import { ExplorerLink } from "./ExplorerLink.js";
import { EmptyState, Pill, SealThumb, Spinner, Stat } from "./ui.js";

/**
 * Verification agent status page (issue #221).
 *
 * Surfaces the public `GET /agent/status` feed in the web UI — verifications
 * processed, approved, rejected, and USDC earned — so the README's "full
 * activity feed is visible on the Agent page" claim holds without using MCP.
 */
export function AgentStatusPage() {
  const { status, data, error, retry } = useAsync((signal) => fetchAgentStatus(signal), []);

  if (status === "idle" || status === "loading") {
    return (
      <div className="rp-working" role="status" aria-busy="true">
        <Spinner />
        <span className="sr-only">Loading agent status…</span>
      </div>
    );
  }

  if (status === "error") {
    return <ErrorBanner message={error ?? "Failed to load agent status."} onRetry={retry} />;
  }

  if (!data) return null;

  const { agent, stats, recentActivity } = data;
  const rate = stats.totalVerifications > 0 ? stats.verified / stats.totalVerifications : 0;
  const circumference = 2 * Math.PI * 88;

  return (
    <section aria-labelledby="agent-heading" className="rp-flow">
      <div className="rp-agent">
        <div className="rp-ring">
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="88" />
            {rate > 0 && (
              <circle
                cx="100"
                cy="100"
                r="88"
                strokeDasharray={`${rate * circumference} ${circumference}`}
              />
            )}
          </svg>
          <div>
            <strong>{Math.round(rate * 100)}%</strong>
            passed
          </div>
        </div>
        <div className="rp-stats">
          <Stat label="Verifications processed" value={String(stats.totalVerifications)} />
          <Stat label="Approved" value={String(stats.verified)} />
          <Stat label="Rejected" value={String(stats.rejected)} />
          <Stat label="USDC earned" value={String(stats.totalEarned)} />
        </div>
      </div>

      <div className="rp-group">
        <div className="rp-row rp-row--wrap">
          <div className="rp-row__main">
            <h2 id="agent-heading">{agent.name}</h2>
            <p>
              {agent.pricePerVerification} {agent.currency} per verification on {agent.network.replace("stellar:", "Stellar ")}, with
              an average confidence of {stats.avgConfidence}
            </p>
          </div>
          <ExplorerLink type="account" value={agent.walletAddress} className="rp-link rp-mono">
            {`${agent.walletAddress.slice(0, 6)}…${agent.walletAddress.slice(-4)}`}
          </ExplorerLink>
          <Pill tone={agent.status === "active" ? "green" : "gray"}>{agent.status}</Pill>
        </div>
      </div>

      <h2 className="rp-section-title">Recent activity</h2>
      {recentActivity.length === 0 ? (
        <EmptyState title="No verifications yet">
          Activity appears here once the agent checks its first resource.
        </EmptyState>
      ) : (
        <ul role="list" className="rp-group">
          {recentActivity.map((a) => (
            <ActivityRow key={a.id} activity={a} />
          ))}
        </ul>
      )}
    </section>
  );
}

function ActivityRow({ activity: a }: { activity: AgentActivity }) {
  return (
    <li>
      <div className="rp-row">
        <SealThumb id={a.id} />
        <div className="rp-row__main">
          <p>{a.resourceTitle}</p>
          <p>
            {new Date(a.checkedAt).toLocaleString()}, confidence {a.confidence}
          </p>
        </div>
        <Pill tone={a.isOriginal ? "green" : "red"}>{a.isOriginal ? "approved" : "rejected"}</Pill>
      </div>
    </li>
  );
}
