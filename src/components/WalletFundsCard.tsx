import { useTranslation } from "react-i18next";
import { formatUsdc, useWalletFunds } from "../hooks/useWalletFunds.js";
import type { RampKind } from "../lib/ramp.js";
import { Pill } from "./ui.js";

/** The connected wallet's balance, with ways to add to it or cash it out. */
export function WalletFundsCard({
  walletAddress,
  onOpen,
}: {
  walletAddress: string | null;
  onOpen: (kind: RampKind) => void;
}) {
  const { t } = useTranslation();
  const { funds, failed } = useWalletFunds(walletAddress);
  return (
    <section className="rp-funds" aria-label={t("ramp.card_title")}>
      <div>
        <p className="rp-funds__label">
          {t("ramp.card_title")} <Pill tone="orange">{t("ramp.testnet")}</Pill>
        </p>
        {walletAddress ? (
          <p className="rp-funds__value" aria-live="polite">
            {funds ? `${formatUsdc(funds.usdc)} USDC` : failed ? t("ramp.balance_unknown") : "…"}
          </p>
        ) : (
          <p>{t("ramp.connect_hint")}</p>
        )}
      </div>
      <div className="rp-funds__actions">
        <button type="button" className="rp-btn" onClick={() => onOpen("withdraw")}>
          {t("ramp.withdraw.action")}
        </button>
        <button type="button" className="rp-btn rp-btn--primary" onClick={() => onOpen("deposit")}>
          {t("ramp.deposit.action")}
        </button>
      </div>
    </section>
  );
}
