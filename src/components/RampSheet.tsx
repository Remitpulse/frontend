import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useRamp } from "../hooks/useRamp.js";
import { formatUsdc } from "../hooks/useWalletFunds.js";
import { MAX_AMOUNT, MIN_AMOUNT, type RampKind } from "../lib/ramp.js";
import { Icon, Notice, Sheet, Spinner } from "./ui.js";

interface Props {
  kind: RampKind;
  walletAddress: string;
  /** Price the buyer is short of, when this was opened from a purchase. */
  neededFor?: { title: string; price: string };
  onClose: () => void;
  /** Called from the success screen: back to the purchase, or just done. */
  onFinished: () => void;
}

const PRESETS = [2, 5, 10];

/** Add test USDC to a wallet, or cash it out, through the test cash service. */
export function RampSheet({ kind, walletAddress, neededFor, onClose, onFinished }: Props) {
  const { t, i18n } = useTranslation();
  const ramp = useRamp(kind, walletAddress, i18n.language);
  const adding = kind === "deposit";
  const balance = Number(ramp.funds?.usdc ?? 0);
  const short = neededFor ? Number(neededFor.price) - balance : 0;
  const suggested = adding ? Math.min(MAX_AMOUNT, Math.max(5, Math.ceil(short))) : undefined;
  const [typed, setTyped] = useState<string | null>(null);

  const max = adding ? MAX_AMOUNT : Math.min(MAX_AMOUNT, Math.floor(balance * 100 + 1e-6) / 100);
  const amount = typed ?? String(suggested ?? (max >= MIN_AMOUNT ? max : ""));
  const valid =
    /^\d+(\.\d{1,2})?$/.test(amount) && Number(amount) >= MIN_AMOUNT && Number(amount) <= max;
  const busy = ramp.step === "signing" || ramp.step === "sending";
  const working = (label: string) => (
    <div role="status" aria-busy="true" className="rp-working">
      <Spinner />
      {label}
    </div>
  );

  return (
    <Sheet title={t(`ramp.${kind}.title`)} onClose={onClose} locked={busy}>
      {ramp.step !== "done" && (
        <Notice tone="orange">{t("ramp.test_only")}</Notice>
      )}

      {ramp.step === "loading" && working(t("ramp.checking"))}

      {ramp.step === "setup" && (
        <>
          <p>{t(ramp.funds?.exists ? "ramp.setup_body" : "ramp.setup_new_body")}</p>
          <button type="button" className="rp-btn rp-btn--primary rp-btn--block" onClick={ramp.setUp}>
            {t("ramp.setup_cta")}
          </button>
        </>
      )}

      {ramp.step === "amount" && !adding && max < MIN_AMOUNT && (
        <p>{t("ramp.withdraw.too_low", { min: MIN_AMOUNT, balance: formatUsdc(ramp.funds!.usdc) })}</p>
      )}

      {ramp.step === "amount" && (adding || max >= MIN_AMOUNT) && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) void ramp.start(amount);
          }}
        >
          {neededFor && short > 0 && (
            <p>
              {t("ramp.needed", {
                title: neededFor.title,
                price: neededFor.price,
                balance: formatUsdc(ramp.funds!.usdc),
              })}
            </p>
          )}
          <label className="rp-amount">
            <span className="sr-only">{t("ramp.amount_label")}</span>
            <input
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              size={Math.max(1, amount.length)}
              aria-invalid={!valid}
              aria-describedby="ramp-limits"
              onChange={(e) => setTyped(e.target.value.replace(",", "."))}
            />
            <span aria-hidden="true">USDC</span>
          </label>
          {adding && (
            <div className="rp-presets" role="group" aria-label={t("ramp.presets")}>
              {PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  className="rp-btn"
                  aria-pressed={amount === String(n)}
                  onClick={() => setTyped(String(n))}
                >
                  {n} USDC
                </button>
              ))}
            </div>
          )}
          <p id="ramp-limits" className="rp-hint">
            {t(adding ? "ramp.limits" : "ramp.withdraw.limits", { min: MIN_AMOUNT, max, balance: formatUsdc(ramp.funds!.usdc) })}
          </p>
          <button type="submit" disabled={!valid} className="rp-btn rp-btn--primary rp-btn--block">
            {t("ramp.continue")}
          </button>
        </form>
      )}

      {ramp.step === "signing" && working(t("ramp.approve"))}

      {ramp.step === "page" && (
        <>
          <p>{t(`ramp.${kind}.page_body`)}</p>
          <a
            href={ramp.pageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rp-btn rp-btn--primary rp-btn--block"
          >
            {t("ramp.open_page")}
            <Icon name="external" size={18} />
          </a>
          {working(t("ramp.page_waiting"))}
        </>
      )}

      {ramp.step === "confirm" && ramp.transfer?.payTo && (
        <>
          <dl className="rp-details">
            <div>
              <dt>{t("ramp.you_send")}</dt>
              <dd>{ramp.transfer.amountIn} USDC</dd>
            </div>
            <div>
              <dt>{t("ramp.goes_to")}</dt>
              <dd>{t("ramp.provider")}</dd>
            </div>
          </dl>
          <button type="button" className="rp-btn rp-btn--primary rp-btn--block" onClick={ramp.pay}>
            {t("ramp.send", { amount: ramp.transfer.amountIn })}
          </button>
        </>
      )}

      {ramp.step === "sending" && working(t("ramp.approve"))}
      {ramp.step === "waiting" && working(t(`ramp.${kind}.waiting`))}

      {ramp.step === "done" && (
        <>
          <div className="rp-done" role="status">
            <Icon name="check" />
            {t(`ramp.${kind}.done`)}
          </div>
          {ramp.funds && (
            <p className="text-center rp-secondary">
              {t("ramp.new_balance", { balance: formatUsdc(ramp.funds.usdc) })}
            </p>
          )}
          <button type="button" className="rp-btn rp-btn--primary rp-btn--block" onClick={onFinished}>
            {neededFor ? t("ramp.back_to_purchase") : t("ramp.finish")}
          </button>
        </>
      )}

      {ramp.step === "error" && (
        <>
          <Notice tone="red" role="alert">
            {ramp.error}
          </Notice>
          <button type="button" className="rp-btn rp-btn--primary rp-btn--block" onClick={ramp.restart}>
            {t("ramp.start_again")}
          </button>
        </>
      )}

      {ramp.transfer?.moreInfoUrl && ["waiting", "error"].includes(ramp.step) && (
        <p className="text-center text-[15px]">
          <a className="rp-link" href={ramp.transfer.moreInfoUrl} target="_blank" rel="noopener noreferrer">
            {t("ramp.view_status")}
          </a>
        </p>
      )}
    </Sheet>
  );
}
