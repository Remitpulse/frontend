import React, { useState } from "react";
import { registerPublisher, verifyPublisherKey } from "../api/publishers.js";
import { Notice, Segmented, Sheet } from "./ui.js";

interface Props {
  walletAddress: string;
  onClose: () => void;
  onSignedIn: (apiKey: string) => void;
}

export function CreatorSignInModal({ walletAddress, onClose, onSignedIn }: Props) {
  const [mode, setMode] = useState<"new" | "key">("new");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [wallet, setWallet] = useState(walletAddress);
  const [key, setKey] = useState("");
  const [newKey, setNewKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "new") {
        const { apiKey } = await registerPublisher({
          name: name.trim(),
          email: email.trim(),
          walletAddress: wallet.trim(),
        });
        setNewKey(apiKey);
      } else {
        await verifyPublisherKey(key.trim());
        onSignedIn(key.trim());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet title="Creator sign-in" onClose={onClose} locked={busy}>
      {newKey ? (
        <div className="rp-sheet__stack">
          <p>Save your API key now. It is shown only once.</p>
          <code className="rp-notice rp-notice--blue rp-mono block break-all">{newKey}</code>
          <button
            type="button"
            onClick={() => onSignedIn(newKey)}
            className="rp-btn rp-btn--primary rp-btn--block"
          >
            I saved it, continue
          </button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <Segmented
            label="Account"
            value={mode}
            onChange={(next) => {
              setMode(next);
              setError("");
            }}
            options={[
              { value: "new", label: "New creator" },
              { value: "key", label: "I have a key" },
            ]}
          />
          {mode === "new" ? (
            <>
              <label className="rp-field">
                <span>Name</span>
                <input className="rp-input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
              </label>
              <label className="rp-field">
                <span>Email</span>
                <input className="rp-input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </label>
              <label className="rp-field">
                <span>Stellar wallet address</span>
                <input
                  className="rp-input rp-mono"
                  value={wallet}
                  onChange={(e) => setWallet(e.target.value)}
                  placeholder="G…"
                  pattern="G[A-Z2-7]{55}"
                  title="A Stellar public key starting with G"
                  required
                />
              </label>
            </>
          ) : (
            <label className="rp-field">
              <span>API key</span>
              <input className="rp-input" type="password" value={key} onChange={(e) => setKey(e.target.value)} required />
            </label>
          )}
          {error && (
            <Notice tone="red" role="alert">
              {error}
            </Notice>
          )}
          <button type="submit" disabled={busy} className="rp-btn rp-btn--primary rp-btn--block">
            {busy ? "Please wait…" : mode === "new" ? "Create account" : "Sign in"}
          </button>
        </form>
      )}
    </Sheet>
  );
}
