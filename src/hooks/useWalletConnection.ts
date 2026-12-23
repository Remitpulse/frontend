import { useCallback, useEffect, useState } from "react";

export type WalletStatus = "restoring" | "disconnected" | "connected" | "error";

export interface WalletState {
  status: WalletStatus;
  address: string | null;
  error: string | null;
  connect: () => Promise<string | null>;
  disconnect: () => void;
}

const STORAGE_KEY = "remitpulse-wallet";

/**
 * Manages Freighter wallet connection with localStorage persistence.
 *
 * On mount it reads any previously stored address and re-validates it with
 * Freighter (getAddress). If Freighter confirms the same
 * address the session is silently restored; if not the stored value is
 * cleared and the user sees the "Connect wallet" button.
 *
 * The address is written to localStorage on connect and removed on disconnect,
 * so it survives page reloads without requiring the user to re-approve.
 */
export function useWalletConnection(): WalletState {
  const [status, setStatus] = useState<WalletStatus>("restoring");
  const [address, setAddress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // ── Restore on mount ──────────────────────────────────────────────────────
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      setStatus("disconnected");
      return;
    }

    // Validate the stored address is still live in Freighter
    async function restore() {
      try {
        const freighter = await import("@stellar/freighter-api");
        const { address: liveAddress } = await freighter.getAddress();
        if (liveAddress && liveAddress === stored) {
          // Same account — restore silently
          setAddress(liveAddress);
          setStatus("connected");
        } else {
          // Not installed, not allowed, or a different account
          localStorage.removeItem(STORAGE_KEY);
          setStatus("disconnected");
        }
      } catch {
        // Any Freighter error → fall back to disconnected, don't crash
        localStorage.removeItem(STORAGE_KEY);
        setStatus("disconnected");
      }
    }

    restore();
  }, []);

  // ── Connect ───────────────────────────────────────────────────────────────
  const connect = useCallback(async () => {
    setError(null);

    try {
      const freighter = await import("@stellar/freighter-api");
      const { isConnected } = await freighter.isConnected();
      if (!isConnected) {
        setError("Freighter wallet not found. Install the Freighter browser extension.");
        setStatus("error");
        return null;
      }

      const { address: publicKey, error: accessError } = await freighter.requestAccess();
      if (accessError || !publicKey) {
        setError(accessError?.message ?? "Could not get your address from Freighter.");
        setStatus("error");
        return null;
      }

      localStorage.setItem(STORAGE_KEY, publicKey);
      setAddress(publicKey);
      setStatus("connected");
      return publicKey;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to connect wallet.";
      setError(message);
      setStatus("error");
      return null;
    }
  }, []);

  // ── Disconnect ────────────────────────────────────────────────────────────
  const disconnect = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAddress(null);
    setStatus("disconnected");
    setError(null);
  }, []);

  return { status, address, error, connect, disconnect };
}

