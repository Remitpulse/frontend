import React, { useState } from "react";
import { prepareRegisterTx, submitRegisterTx, RegistrationError } from "../api/resources.js";
import { Icon, Notice, Sheet, Spinner } from "./ui.js";

interface RegisterModalProps {
  resourceId: string;
  apiKey: string;
  onClose: () => void;
  onConfirmed: (txHash: string) => void;
}

type RegistrationState = "preparing" | "signing" | "submitting" | "success" | "failed";

export function RegisterModal({ resourceId, apiKey, onClose, onConfirmed }: RegisterModalProps) {
  const [state, setState] = useState<RegistrationState>("preparing");
  const [error, setError] = useState<string>("");
  const [nextSteps, setNextSteps] = useState<string[]>([]);
  const [failedTxHash, setFailedTxHash] = useState<string>("");
  const [txHash, setTxHash] = useState<string>("");
  const [unsignedXdr, setUnsignedXdr] = useState<string>("");
  const [networkPassphrase, setNetworkPassphrase] = useState<string>("");

  React.useEffect(() => {
    prepareTransaction();
  }, []);

  async function prepareTransaction() {
    try {
      setState("preparing");
      setError("");
      setNextSteps([]);
      setFailedTxHash("");
      const result = await prepareRegisterTx(resourceId, apiKey);
      setUnsignedXdr(result.unsignedXdr);
      setNetworkPassphrase(result.networkPassphrase);
      setState("signing");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to prepare transaction");
      setState("failed");
    }
  }

  async function signAndSubmit() {
    try {
      setState("submitting");

      // Sign the transaction with Freighter
      const { signTransaction } = await import("@stellar/freighter-api");
      const { signedTxXdr: signedXdr, error: signError } = await signTransaction(unsignedXdr, {
        networkPassphrase,
      });
      if (signError || !signedXdr) {
        throw new Error(signError?.message ?? "Freighter did not sign the transaction.");
      }

      // Submit the signed transaction
      const result = await submitRegisterTx(resourceId, signedXdr, apiKey);
      setTxHash(result.txHash);
      setState("success");
      onConfirmed(result.txHash);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign or submit transaction");
      if (err instanceof RegistrationError) {
        setNextSteps(err.nextSteps ?? []);
        setFailedTxHash(err.txHash ?? "");
      }
      setState("failed");
    }
  }

  function getExplorerUrl(hash: string): string {
    const isTestnet = networkPassphrase.includes("Test");
    const baseUrl = isTestnet
      ? "https://stellar.expert/explorer/testnet"
      : "https://stellar.expert/explorer/public";
    return `${baseUrl}/tx/${hash}`;
  }

  const explorerLink = (hash: string, label: string) => (
    <a href={getExplorerUrl(hash)} target="_blank" rel="noopener noreferrer" className="rp-link">
      {label}
    </a>
  );

  return (
    <Sheet title="Register on-chain" onClose={onClose} locked={state === "submitting"}>
      {state === "preparing" && (
        <div className="rp-working" role="status">
          <Spinner />
          Preparing transaction...
        </div>
      )}

      {state === "signing" && (
        <div className="rp-sheet__stack">
          <p className="font-semibold">Ready to sign transaction</p>
          <p className="rp-secondary">
            Your Freighter wallet opens next. Signing records this resource in the Stellar registry.
          </p>
        </div>
      )}

      {state === "submitting" && (
        <div role="status">
          <div className="rp-working">
            <Spinner />
            Submitting to blockchain...
          </div>
          <p className="rp-secondary text-center text-[15px]">This can take up to 30 seconds.</p>
        </div>
      )}

      {state === "success" && (
        <>
          <div className="rp-done">
            <Icon name="check" />
            Registration successful!
          </div>
          {txHash && (
            <p className="text-center">{explorerLink(txHash, "View on Stellar Explorer")}</p>
          )}
        </>
      )}

      {state === "failed" && (
        <div className="rp-sheet__stack">
          <p className="font-semibold">Registration failed</p>
          <Notice tone="red" role="alert">
            {error}
          </Notice>
          {nextSteps.length > 0 && (
            <div>
              <h3 className="font-semibold">What to do next</h3>
              <ul className="rp-secondary list-disc space-y-1 pl-5">
                {nextSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </div>
          )}
          {failedTxHash && (
            <p>{explorerLink(failedTxHash, "Check transaction status on Stellar Explorer")}</p>
          )}
        </div>
      )}

      <div className="rp-sheet__buttons">
        <button
          type="button"
          onClick={onClose}
          disabled={state === "submitting"}
          className="rp-btn"
        >
          {state === "success" ? "Done" : "Cancel"}
        </button>
        {state === "signing" && (
          <button type="button" onClick={signAndSubmit} className="rp-btn rp-btn--primary">
            Sign & Submit
          </button>
        )}
        {state === "failed" && (
          <button type="button" onClick={prepareTransaction} className="rp-btn rp-btn--primary">
            Try again
          </button>
        )}
      </div>
    </Sheet>
  );
}
