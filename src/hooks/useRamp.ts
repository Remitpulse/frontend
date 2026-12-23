import { useCallback, useEffect, useRef, useState } from "react";
import { checkNetwork } from "./useNetworkCheck.js";
import { expectedNetworkPassphrase } from "../lib/x402Buy.js";
import {
  getTransfer,
  getWalletFunds,
  payTransfer,
  setUpWallet,
  signIn,
  startTransfer,
  type RampKind,
  type Transfer,
  type WalletFunds,
} from "../lib/ramp.js";

export type RampStep =
  | "loading"
  | "setup"
  | "amount"
  | "signing"
  | "page"
  | "confirm"
  | "sending"
  | "waiting"
  | "done"
  | "error";

const FAILED = ["error", "expired", "no_market", "too_small", "too_large", "refunded"];
const POLL_MS = 3000;

/** Drives one add-funds or cash-out from the first check to the result. */
export function useRamp(kind: RampKind, address: string, lang: string) {
  const [step, setStep] = useState<RampStep>("loading");
  const [funds, setFunds] = useState<WalletFunds | null>(null);
  const [pageUrl, setPageUrl] = useState("");
  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [error, setError] = useState("");
  const session = useRef({ id: "", token: "", paid: false });
  const alive = useRef(true);

  const fail = useCallback((err: unknown) => {
    if (!alive.current) return;
    setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    setStep("error");
  }, []);

  const load = useCallback(async () => {
    session.current = { id: "", token: "", paid: false };
    setTransfer(null);
    setError("");
    setStep("loading");
    try {
      const next = await getWalletFunds(address);
      if (!alive.current) return;
      setFunds(next);
      setStep(next.acceptsUsdc ? "amount" : "setup");
    } catch (err) {
      fail(err);
    }
  }, [address, fail]);

  useEffect(() => {
    alive.current = true;
    void load();
    return () => {
      alive.current = false;
    };
  }, [load]);

  const guardNetwork = async () => {
    const mismatch = await checkNetwork(expectedNetworkPassphrase());
    if (mismatch) throw new Error(mismatch);
  };

  const setUp = async () => {
    if (!funds) return;
    setStep("signing");
    try {
      await guardNetwork();
      await setUpWallet(address, funds);
      await load();
    } catch (err) {
      fail(err);
    }
  };

  const start = async (amount: string) => {
    setStep("signing");
    try {
      await guardNetwork();
      const token = await signIn(address);
      const { id, url } = await startTransfer(kind, address, amount, token, lang);
      session.current = { id, token, paid: false };
      if (!alive.current) return;
      setPageUrl(url);
      setStep("page");
    } catch (err) {
      fail(err);
    }
  };

  const pay = async () => {
    // One payment per transfer, however often the button is pressed.
    if (!transfer || session.current.paid) return;
    session.current.paid = true;
    setStep("sending");
    try {
      await payTransfer(address, transfer);
      if (alive.current) setStep("waiting");
    } catch (err) {
      fail(err);
    }
  };

  // Follow the transfer while the provider is working on it.
  useEffect(() => {
    if (step !== "page" && step !== "waiting") return;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const poll = async () => {
      try {
        const { id, token, paid } = session.current;
        const next = await getTransfer(id, token);
        if (stopped) return;
        setTransfer(next);
        if (next.status === "completed") {
          await getWalletFunds(address).then((f) => alive.current && setFunds(f), () => undefined);
          if (!stopped) setStep("done");
          return;
        }
        if (FAILED.includes(next.status)) {
          fail(new Error(next.message || "The cash service could not finish this transfer."));
          return;
        }
        if (kind === "withdraw" && !paid && next.status === "pending_user_transfer_start" && next.payTo) {
          setStep("confirm");
          return;
        }
        if (step === "page" && kind === "deposit" && !["incomplete", "pending_user_transfer_start"].includes(next.status)) {
          setStep("waiting");
          return;
        }
      } catch {
        // A missed check is not a failure. Try again on the next round.
      }
      if (!stopped) timer = setTimeout(poll, POLL_MS);
    };
    timer = setTimeout(poll, POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [step, kind, address, fail]);

  return { step, funds, pageUrl, transfer, error, setUp, start, pay, restart: load };
}
