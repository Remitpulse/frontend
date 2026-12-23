import { useEffect, useState } from "react";
import { getWalletFunds, RAMPS_ENABLED, type WalletFunds } from "../lib/ramp.js";

/**
 * The connected wallet's USDC. Stays null when it is not known, so a failed
 * lookup never blocks a purchase.
 */
export function useWalletFunds(address: string | null) {
  const [funds, setFunds] = useState<WalletFunds | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    setFunds(null);
    setFailed(false);
    if (address && RAMPS_ENABLED) {
      getWalletFunds(address).then(
        (next) => current && setFunds(next),
        () => current && setFailed(true),
      );
    }
    return () => {
      current = false;
    };
  }, [address]);

  return { funds, failed };
}

/** 12.5000000 -> 12.5, and never rounds up to money that is not there. */
export function formatUsdc(value: string): string {
  const cut = Math.floor(Number(value) * 100 + 1e-6) / 100;
  return cut.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
