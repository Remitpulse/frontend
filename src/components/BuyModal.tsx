import { useTranslation } from "react-i18next";
import { useBuyResource } from "../hooks/useBuyResource.js";
import { formatUsdc, useWalletFunds } from "../hooks/useWalletFunds.js";
import { sealColor } from "../lib/seal.js";
import { Icon, Notice, Seal, Sheet, Spinner, passStyle } from "./ui.js";

interface BuyModalProps {
  resourceId: string;
  resourceTitle: string;
  price: string;
  recipient: string;
  accessUrl: string;
  /** Connected wallet address, or null when disconnected. */
  walletAddress: string | null;
  onClose: () => void;
  /** Copy-URL fallback so buyers can still pay via another x402 client. */
  onCopyUrl: (url: string) => void;
  /** Offered when the wallet is short of USDC. Absent when it is not available. */
  onAddFunds?: () => void;
}

/**
 * One-click x402 purchase dialog (issue #219). Confirms price and recipient,
 * pays with Freighter, then shows the settlement result (tx hash + explorer
 * link, link URL, or file download). The Copy URL fallback stays available at
 * every step so the manual flow is never lost.
 */
export function BuyModal({
  resourceId,
  resourceTitle,
  price,
  recipient,
  accessUrl,
  walletAddress,
  onClose,
  onCopyUrl,
  onAddFunds,
}: BuyModalProps) {
  const { status, result, error, buy, reset } = useBuyResource(walletAddress);
  const { t } = useTranslation();
  const { funds } = useWalletFunds(onAddFunds ? walletAddress : null);
  const short = funds !== null && Number(funds.usdc) < Number(price);
  const paying = status === "paying";

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    // Locked mid-payment so a half-signed flow isn't abandoned silently.
    <Sheet title="Buy resource" onClose={handleClose} locked={paying}>
      <div
        className="rp-pass"
        style={passStyle(sealColor(resourceId))}
        data-open={status === "success"}
      >
        <Seal id={resourceId} className="rp-pass__seal" />
        <div className="rp-pass__body">
          <h3>{resourceTitle}</h3>
        </div>
      </div>

      {(status === "idle" || paying) && (
        <>
          <dl className="rp-details">
            <div>
              <dt>Price</dt>
              <dd>{price} USDC</dd>
            </div>
            <div>
              <dt>Pays to</dt>
              <dd className="rp-mono truncate" title={recipient}>
                {recipient}
              </dd>
            </div>
          </dl>

          {!walletAddress && (
            <Notice tone="orange">
              Connect your Freighter wallet to pay, or copy the access URL below.
            </Notice>
          )}

          {short && !paying && (
            <Notice tone="orange">
              {t("ramp.short", { balance: formatUsdc(funds.usdc), price })}
            </Notice>
          )}

          {paying ? (
            <div role="status" aria-busy="true" className="rp-working">
              <Spinner />
              Approve in Freighter and wait for settlement…
            </div>
          ) : short ? (
            <button type="button" onClick={onAddFunds} className="rp-btn rp-btn--primary rp-btn--block">
              {t("ramp.deposit.action")}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => buy(accessUrl)}
              disabled={!walletAddress}
              className="rp-btn rp-btn--primary rp-btn--block"
            >
              Pay {price} USDC
            </button>
          )}
        </>
      )}

      {status === "success" && result && (
        <>
          <div className="rp-done">
            <Icon name="check" />
            Payment successful
          </div>

          {result.url && (
            <a
              href={result.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rp-btn rp-btn--primary rp-btn--block"
            >
              Open resource
            </a>
          )}

          {result.download && (
            <a
              href={result.download.objectUrl}
              download={result.download.filename}
              className="rp-btn rp-btn--primary rp-btn--block"
            >
              <span className="truncate">Download {result.download.filename}</span>
            </a>
          )}

          <p className="text-center text-[15px]">
            {result.explorerUrl ? (
              <a
                href={result.explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rp-link"
              >
                View transaction on Stellar Explorer
              </a>
            ) : (
              <span className="rp-secondary">
                Settlement confirmed. Transaction hash unavailable for this payment.
              </span>
            )}
          </p>
        </>
      )}

      {status === "error" && (
        <>
          <Notice tone="red" role="alert">
            {error}
          </Notice>
          <button
            type="button"
            onClick={() => buy(accessUrl)}
            disabled={!walletAddress}
            className="rp-btn rp-btn--primary rp-btn--block"
          >
            Try again
          </button>
        </>
      )}

      {/* Always available, so buyers can pay with another x402 client. */}
      <button
        type="button"
        onClick={() => onCopyUrl(accessUrl)}
        className="rp-btn rp-btn--plain rp-btn--block"
      >
        Copy access URL instead
      </button>
    </Sheet>
  );
}
