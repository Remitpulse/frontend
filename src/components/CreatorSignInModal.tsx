import React, { useState } from "react";
import { registerPublisher, verifyPublisherKey } from "../api/publishers.js";

interface Props {
  walletAddress: string;
  onClose: () => void;
  onSignedIn: (apiKey: string) => void;
}

const INPUT = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900";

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="creator-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 text-gray-900 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="creator-title" className="text-lg font-semibold">Creator sign-in</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="text-gray-400">✕</button>
        </div>

        {newKey ? (
          <div className="space-y-3 text-sm">
            <p>Save your API key now. It is shown only once.</p>
            <code className="block break-all rounded-lg bg-gray-100 p-3">{newKey}</code>
            <button type="button" onClick={() => onSignedIn(newKey)}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white">
              I saved it, continue
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3 text-sm">
            <div className="flex gap-2">
              {(["new", "key"] as const).map((m) => (
                <button key={m} type="button" onClick={() => { setMode(m); setError(""); }}
                  className={`rounded-lg px-3 py-1.5 ${mode === m ? "bg-indigo-600 text-white" : "bg-gray-100"}`}>
                  {m === "new" ? "New creator" : "I have a key"}
                </button>
              ))}
            </div>
            {mode === "new" ? (
              <>
                <label className="block">Name
                  <input className={INPUT} value={name} onChange={(e) => setName(e.target.value)} required />
                </label>
                <label className="block">Email
                  <input className={INPUT} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </label>
                <label className="block">Stellar wallet address
                  <input className={INPUT} value={wallet} onChange={(e) => setWallet(e.target.value)}
                    pattern="G[A-Z2-7]{55}" title="A Stellar public key starting with G" required />
                </label>
              </>
            ) : (
              <label className="block">API key
                <input className={INPUT} type="password" value={key} onChange={(e) => setKey(e.target.value)} required />
              </label>
            )}
            {error && <p role="alert" className="text-red-600">{error}</p>}
            <button type="submit" disabled={busy}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white disabled:opacity-50">
              {busy ? "Please wait…" : mode === "new" ? "Create account" : "Sign in"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
