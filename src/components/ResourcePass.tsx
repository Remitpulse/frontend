import type { Resource } from "../App.js";
import { useTranslation } from "react-i18next";
import { sealColor } from "../lib/seal.js";
import { ExplorerLink } from "./ExplorerLink.js";
import { Icon, Seal, passStyle } from "./ui.js";

/** A catalog listing, drawn as a pass with its own seal. */
export function ResourcePass({
  resource: r,
  onPreview,
  onBuy,
}: {
  resource: Resource;
  onPreview: () => void;
  onBuy: () => void;
}) {
  const { t } = useTranslation();
  return (
    <article className="rp-pass-wrap">
      <div className="rp-pass" style={passStyle(sealColor(r.id))}>
        <Seal id={r.id} className="rp-pass__seal" />
        <div className="rp-pass__top">
          <span>{r.resourceType === "file" ? t("catalog.file") : t("catalog.link")}</span>
          <span className="rp-pass__price">{r.price} USDC</span>
        </div>
        <div className="rp-pass__body">
          <h3>{r.title}</h3>
          <p>
            {r.publisherName ? (
              `by ${r.publisherName}`
            ) : (
              <ExplorerLink type="account" value={r.walletAddress} className="rp-pass__link">
                {r.walletAddress.length > 12
                  ? `${r.walletAddress.slice(0, 6)}…${r.walletAddress.slice(-4)}`
                  : r.walletAddress}
              </ExplorerLink>
            )}
          </p>
        </div>
        <ul className="rp-pass__checks">
          <li data-on={r.verificationStatus === "verified"}>
            {r.verificationStatus === "verified" && <Icon name="check" size={15} />}
            {t(`status.${r.verificationStatus}`, r.verificationStatus)}
          </li>
          {/* Say nothing when the server did not report a status. */}
          {r.onchainStatus && (
            <li data-on={r.onchainStatus === "registered"}>
              {r.onchainStatus === "registered" && r.onchainTxHash ? (
                <ExplorerLink type="tx" value={r.onchainTxHash} className="rp-pass__link">
                  <Icon name="check" size={15} />
                  {t("status.registered")}
                </ExplorerLink>
              ) : (
                <>
                  {r.onchainStatus === "registered" && <Icon name="check" size={15} />}
                  {r.onchainStatus === "registered" ? t("status.registered") : t("status.offchain")}
                </>
              )}
            </li>
          )}
        </ul>
        <div className="rp-pass__actions">
          <button type="button" className="rp-pass__btn" onClick={onPreview}>
            {t("catalog.preview")}
          </button>
          <button type="button" className="rp-pass__btn rp-pass__btn--buy" onClick={onBuy}>
            {t("catalog.buy")}
          </button>
        </div>
      </div>
    </article>
  );
}
