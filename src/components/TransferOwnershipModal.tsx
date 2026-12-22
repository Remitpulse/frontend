import React, { useState } from "react";
import { Notice, Sheet, Spinner } from "./ui.js";
import { useTransferOwnership } from "../hooks/useTransferOwnership.js";

interface Props {
  resourceId: string;
  apiKey: string;
  onClose: () => void;
  onConfirmed: (newCreator: string) => void;
}

const STATUS_LABELS: Record<string, string> = {
  idle: "",
  preparing: "Building transaction…",
  signing: "Waiting for wallet signature…",
  submitting: "Submitting to Stellar…",
  confirmed: "Ownership transferred!",
  error: "",
};

export function TransferOwnershipModal({ resourceId, apiKey, onClose, onConfirmed }: Props) {
  const [newCreator, setNewCreator] = useState("");
  const { status, newOwner, error, networkWarning, transferOwnership } = useTransferOwnership(
    resourceId,
    apiKey,
  );

  const busy = ["preparing", "signing", "submitting"].includes(status);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    transferOwnership(newCreator.trim());
  }

  if (status === "confirmed" && newOwner) {
    onConfirmed(newOwner);
  }

  return (
    <Sheet title="Transfer ownership" onClose={onClose} locked={busy}>
      <form onSubmit={handleSubmit}>
        <div className="rp-field">
          <label htmlFor="new-creator">New owner address (Stellar public key)</label>
          <input
            id="new-creator"
            type="text"
            placeholder="G…"
            value={newCreator}
            onChange={(e) => setNewCreator(e.target.value)}
            disabled={busy}
            className="rp-input rp-mono"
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
        {status === "confirmed" && newOwner && (
          <Notice tone="green" role="status">
            Ownership transferred to {newOwner}.
          </Notice>
        )}

        <div className="rp-sheet__buttons">
          <button type="button" onClick={onClose} disabled={busy} className="rp-btn">
            {status === "confirmed" ? "Done" : "Cancel"}
          </button>
          {status !== "confirmed" && (
            <button type="submit" disabled={busy || !newCreator.trim()} className="rp-btn rp-btn--primary">
              {busy ? "Working…" : "Transfer"}
            </button>
          )}
        </div>
      </form>
    </Sheet>
  );
}
