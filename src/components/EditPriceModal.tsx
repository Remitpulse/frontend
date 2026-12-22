import React, { useState } from "react";
import { Notice, Sheet, Spinner } from "./ui.js";
import { useEditPrice } from "../hooks/useEditPrice.js";

interface Props {
  resourceId: string;
  currentPrice: string;
  apiKey: string;
  onClose: () => void;
  onConfirmed: (price: string) => void;
}

const STATUS_LABELS: Record<string, string> = {
  idle: "",
  preparing: "Building transaction…",
  signing: "Waiting for wallet signature…",
  submitting: "Submitting to Stellar…",
  confirmed: "Price updated!",
  error: "",
};

export function EditPriceModal({ resourceId, currentPrice, apiKey, onClose, onConfirmed }: Props) {
  const [price, setPrice] = useState(currentPrice);
  const { status, newPrice, error, networkWarning, editPrice } = useEditPrice(resourceId, apiKey);

  const busy = ["preparing", "signing", "submitting"].includes(status);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    editPrice(price);
  }

  if (status === "confirmed" && newPrice) {
    onConfirmed(newPrice);
  }

  return (
    <Sheet title="Edit price" onClose={onClose} locked={busy}>
      <form onSubmit={handleSubmit}>
        <div className="rp-field">
          <label htmlFor="price">New price (USDC)</label>
          <input
            id="price"
            type="number"
            min="0.01"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            disabled={busy}
            className="rp-input"
            required
          />
        </div>

        {busy && (
          <div role="status" className="rp-working">
            <Spinner />
            {STATUS_LABELS[status]}
          </div>
        )}

        {networkWarning && <Notice tone="orange">{networkWarning}</Notice>}
        {error && (
          <Notice tone="red" role="alert">
            {error}
          </Notice>
        )}
        {status === "confirmed" && (
          <Notice tone="green" role="status">
            Price updated to {newPrice} USDC on-chain and in the database.
          </Notice>
        )}

        <div className="rp-sheet__buttons">
          <button type="button" onClick={onClose} disabled={busy} className="rp-btn">
            {status === "confirmed" ? "Done" : "Cancel"}
          </button>
          {status !== "confirmed" && (
            <button type="submit" disabled={busy} className="rp-btn rp-btn--primary">
              {busy ? "Working…" : "Update price"}
            </button>
          )}
        </div>
      </form>
    </Sheet>
  );
}
