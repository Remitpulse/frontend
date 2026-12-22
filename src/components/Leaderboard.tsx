import { useAsync } from "../hooks/useAsync.js";
import { fetchLeaderboard, type LeaderboardEntry } from "../api/resources.js";
import { ExplorerLink } from "./ExplorerLink.js";
import { ErrorBanner } from "./ErrorBanner.js";
import { EmptyState, Spinner } from "./ui.js";

function truncateWallet(address: string): string {
  if (address.length <= 12) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function Leaderboard() {
  const {
    status,
    data: entries,
    error,
    retry,
  } = useAsync<LeaderboardEntry[]>((signal) => fetchLeaderboard(signal), []);

  if (status === "idle" || status === "loading") {
    return (
      <div className="rp-working" aria-live="polite" aria-busy="true">
        <Spinner />
        <span className="sr-only">Loading leaderboard...</span>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div aria-live="assertive">
        <ErrorBanner message={error ?? "Failed to load leaderboard."} onRetry={retry} />
      </div>
    );
  }

  if (!entries || entries.length === 0) {
    return (
      <div aria-live="polite">
        <EmptyState title="No creators yet">
          The first creator to publish a resource takes the top spot.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="rp-group" aria-live="polite">
      <table className="rp-table">
        <thead>
          <tr>
            <th>
              <span className="sr-only">Rank</span>
            </th>
            <th>Creator</th>
            <th className="rp-num rp-wide">Resources</th>
            <th className="rp-num rp-wide">Sales</th>
            <th className="rp-num">Earned (USDC)</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, idx) => (
            <tr key={entry.id}>
              <td className="rp-table__rank">{idx + 1}</td>
              <td>
                <div style={{ fontWeight: 600 }}>{entry.name}</div>
                <ExplorerLink type="account" value={entry.walletAddress} className="rp-link rp-mono">
                  {truncateWallet(entry.walletAddress)}
                </ExplorerLink>
              </td>
              <td className="rp-num rp-wide">{entry.totalResources}</td>
              <td className="rp-num rp-wide">{entry.totalSales}</td>
              <td className="rp-num" style={{ fontWeight: 600 }}>
                {entry.totalEarned}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
