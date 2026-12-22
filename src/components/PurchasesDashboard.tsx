import React, { useState, useEffect } from "react";
import { fetchBuyerPayments, PaymentReceipt } from "../api/payments.js";
import { EmptyState, Icon, Notice, SealThumb } from "./ui.js";

interface Props {
  initialWallet?: string;
}

export function PurchasesDashboard({ initialWallet = "" }: Props) {
  const [address, setAddress] = useState(initialWallet);
  const [payments, setPayments] = useState<PaymentReceipt[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    if (initialWallet) {
      handleSearch(initialWallet);
    }
  }, [initialWallet]);

  const handleSearch = async (searchAddress: string) => {
    if (!searchAddress) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchBuyerPayments(searchAddress);
      setPayments(data);
      setHasSearched(true);
    } catch (err: any) {
      setError(err.message || "Failed to load purchases");
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(address);
  };

  return (
    <div className="rp-flow">
      <form onSubmit={onSubmit} className="flex max-w-xl gap-2.5">
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          aria-label="Stellar wallet address"
          placeholder="Wallet address, starting with G"
          className="rp-input"
          required
        />
        <button type="submit" disabled={loading} className="rp-btn rp-btn--primary">
          {loading ? "Searching…" : "Search"}
        </button>
      </form>

      {error && (
        <Notice tone="red" role="alert">
          {error}
        </Notice>
      )}

      {!hasSearched && !loading && !error && (
        <EmptyState title="Find your receipts">
          Connect your wallet, or enter an address, to see what it has paid for.
        </EmptyState>
      )}

      {hasSearched && !loading && payments.length === 0 && (
        <EmptyState title="No purchases found">This address has not bought anything yet.</EmptyState>
      )}

      {payments.length > 0 && (
        <ul role="list" className="rp-group">
          {payments.map((p) => (
            <li key={p.id}>
              <div className="rp-row rp-row--wrap">
                <SealThumb id={p.resourceId} />
                <div className="rp-row__main">
                  <p>{p.amount} USDC</p>
                  <p>
                    {new Date(p.paidAt).toLocaleDateString()}, resource {p.resourceId.slice(0, 8)}
                  </p>
                </div>
                <a
                  href={`${import.meta.env.VITE_API_URL || ""}/payments/${p.id}/receipt`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rp-btn rp-btn--sm"
                >
                  View receipt
                  <Icon name="external" size={15} />
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
