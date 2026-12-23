import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "./ui.js";

interface Props {
  dark: boolean;
  onToggleTheme: () => void;
  onToggleLanguage: () => void;
  signedIn: boolean;
  onCreator: () => void;
  onPublish: () => void;
  onSignOut: () => void;
  /** Present only on the test network with a wallet connected. */
  onAddFunds?: () => void;
  onCashOut?: () => void;
  /** Present only while a wallet is connected. */
  onDisconnect?: () => void;
}

export function AccountMenu(props: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPress = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onPress);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPress);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = (label: string, action: () => void) => (
    <button
      type="button"
      onClick={() => {
        // Return focus first, so a sheet opened from here gives it back correctly.
        trigger.current?.focus();
        setOpen(false);
        action();
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="rp-menu" ref={root}>
      <button
        ref={trigger}
        type="button"
        className="rp-round-btn"
        aria-label={t("account.menu")}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="more" />
      </button>
      {open && (
        <div className="rp-menu__list">
          {props.signedIn
            ? item(t("account.publish_long"), props.onPublish)
            : item(t("account.become_creator"), props.onCreator)}
          {props.onAddFunds && item(t("ramp.deposit.action"), props.onAddFunds)}
          {props.onCashOut && item(t("ramp.withdraw.action"), props.onCashOut)}
          <hr />
          {item(props.dark ? t("account.light") : t("account.dark"), props.onToggleTheme)}
          {item(t("language.switch_to"), props.onToggleLanguage)}
          {(props.signedIn || props.onDisconnect) && <hr />}
          {props.onDisconnect && item(t("account.disconnect"), props.onDisconnect)}
          {props.signedIn && item(t("account.sign_out"), props.onSignOut)}
        </div>
      )}
    </div>
  );
}
