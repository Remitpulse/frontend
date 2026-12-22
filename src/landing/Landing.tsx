import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon, passStyle, Seal } from "../components/ui.js";
import { explorerContractUrl, IS_TESTNET } from "../lib/stellarExplorer.js";
import { fetchRegistryStatus } from "../api/resources.js";
import { prefersStill } from "./engine.js";
import { Film } from "./Film.js";
import { SealFinale } from "./SealFinale.js";
import "./landing.css";

const GITHUB = "https://github.com/Remitpulse";

function openApp(creator = false) {
  window.location.assign(creator ? "/app?creator" : "/app");
}

export default function Landing() {
  const { t, i18n } = useTranslation();
  const [still] = useState(prefersStill);

  // Fetch the app ahead of time, so "Get started" opens at once.
  useEffect(() => {
    const timer = setTimeout(() => void import("../App.js"), 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="lp">
      <header className="lp-bar">
        <span className="rp-brand">
          <img src="/icon.svg" alt="" />
          Remitpulse
        </span>
        {IS_TESTNET && <span className="lp-testnet">Testnet</span>}
        <button
          type="button"
          className="lp-lang"
          aria-label={t("language.switch_to")}
          lang={i18n.language === "en" ? "es" : "en"}
          onClick={() => i18n.changeLanguage(i18n.language === "en" ? "es" : "en")}
        >
          <span>{t("language.switch_to")}</span>
          <span aria-hidden="true">{i18n.language === "en" ? "ES" : "EN"}</span>
        </button>
        <button type="button" className="rp-btn rp-btn--primary" onClick={() => openApp()}>
          {t("landing.get_started")}
        </button>
      </header>

      <main>
        {still ? <StillOpening /> : <Film onStart={() => openApp()} />}
        <Creators />
        <Machines />
        <Trust />

        <section className="lp-final">
          <SealFinale />
          <div className="lp-final__text">
            <h2>{t("landing.final_title")}</h2>
            <div className="lp-actions">
              <button
                type="button"
                className="rp-btn lp-btn-white rp-btn--lg"
                onClick={() => openApp()}
              >
                {t("landing.get_started")}
              </button>
              <button
                type="button"
                className="rp-btn lp-btn-clear rp-btn--lg"
                onClick={() => openApp(true)}
              >
                {t("account.become_creator")}
              </button>
            </div>
            {IS_TESTNET && <p>{t("landing.testnet_note")}</p>}
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <span>© 2025 Remitpulse</span>
        <a href={GITHUB} target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
      </footer>
    </div>
  );
}

/** The same story without movement, for people who ask for reduced motion. */
function StillOpening() {
  const { t } = useTranslation();
  return (
    <section className="lp-still">
      <h1>{t("hero.title")}</h1>
      <p>{t("hero.body")}</p>
      <button type="button" className="rp-btn lp-btn-white rp-btn--lg" onClick={() => openApp()}>
        {t("landing.get_started")}
      </button>
      <ol>
        {(
          [
            ["choose", "#0058d0"],
            ["pay", "#4a40c4"],
            ["open", "#b8174f"],
          ] as const
        ).map(([step, color]) => (
          <li key={step} className="rp-pass" style={passStyle(color)}>
            <Seal id={`remitpulse-${step}`} className="rp-pass__seal" />
            <div className="rp-pass__body">
              <h2 className="rp-pass__heading">{t(`landing.${step}_title`)}</h2>
              <p>{t(`landing.${step}_body`)}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const SALES = 20;

/** Dragging the price tilts the pass and shows what the creator would receive. */
function Creators() {
  const { t } = useTranslation();
  const [price, setPrice] = useState(2.5);
  const turn = ((price - 5) / 5) * 24;

  return (
    <section className="lp-section lp-creators">
      <div>
        <h2>{t("landing.creators_title")}</h2>
        <p className="lp-lead">{t("landing.creators_body")}</p>
        <ol className="lp-steps">
          {(["publish", "verify", "register"] as const).map((step) => (
            <li key={step}>
              <h3>{t(`landing.${step}_title`)}</h3>
              <p>{t(`landing.${step}_body`)}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="lp-price">
        <div className="lp-price__scene">
          <div
            className="lp-price__pass"
            style={{ transform: `rotateX(6deg) rotateY(${turn}deg) rotateZ(${turn / 6}deg)` }}
          >
            <div className="rp-pass" style={passStyle("#4a40c4")}>
              <Seal id="landing-creator" className="rp-pass__seal" />
              <div className="rp-pass__top">
                <span>{t("catalog.file")}</span>
              </div>
              <div className="rp-pass__body">
                <span className="rp-pass__heading">{t("landing.your_work")}</span>
              </div>
              <span className="lp-price__tag">
                <Digits value={price.toFixed(2)} /> USDC
              </span>
            </div>
          </div>
        </div>
        <label htmlFor="lp-price">{t("landing.set_price")}</label>
        <input
          id="lp-price"
          type="range"
          min="0.25"
          max="10"
          step="0.25"
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
          aria-valuetext={`${price.toFixed(2)} USDC`}
          style={{ "--at": `${((price - 0.25) / 9.75) * 100}%` } as React.CSSProperties}
        />
        <p>
          {t("landing.receive", { sales: SALES })}{" "}
          <strong>
            <Digits value={(price * SALES).toFixed(2)} /> USDC
          </strong>
        </p>
      </div>
    </section>
  );
}

/** Rolling digits, like a mechanical counter. */
function Digits({ value }: { value: string }) {
  return (
    <span className="lp-digits">
      <span className="sr-only">{value}</span>
      {[...value].map((char, i) => {
        const key = value.length - i;
        return /\d/.test(char) ? (
          <span key={key} className="lp-digit" aria-hidden="true">
            <span style={{ transform: `translateY(${-Number(char) * 10}%)` }}>
              {"0123456789".split("").map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        ) : (
          <span key={key} aria-hidden="true">
            {char}
          </span>
        );
      })}
    </span>
  );
}

/** Starts once, when most of the element is on screen. */
function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        watcher.disconnect();
      },
      { threshold: 0.45 },
    );
    watcher.observe(ref.current!);
    return () => watcher.disconnect();
  }, []);
  return [ref, seen] as const;
}

function Machines() {
  const { t } = useTranslation();
  const [ref, seen] = useSeen<HTMLDivElement>();
  return (
    <section className="lp-section lp-machines">
      <h2>{t("landing.machines_title")}</h2>
      <p className="lp-lead">{t("landing.machines_body")}</p>
      <div ref={ref} className="lp-wire" data-play={seen}>
        <div className="lp-wire__end">{t("landing.wire_agent")}</div>
        <ol>
          <li>
            <code>GET /resources/example</code>
          </li>
          <li data-back="true">
            <code>402 Payment Required</code>
            <span>0.50 USDC</span>
          </li>
          <li>
            <code>{t("landing.wire_paid")}</code>
          </li>
          <li data-back="true" data-ok="true">
            <code>200 OK</code>
            <span>{t("landing.wire_file")}</span>
          </li>
        </ol>
        <div className="lp-wire__end">Remitpulse</div>
      </div>
    </section>
  );
}

function Trust() {
  const { t } = useTranslation();
  const [contract, setContract] = useState("");

  useEffect(() => {
    // Only used for a link, so a sleeping server simply means no link.
    Promise.resolve()
      .then(() => fetchRegistryStatus())
      .then((status) => setContract(status.contractId ?? ""))
      .catch(() => undefined);
  }, []);

  return (
    <section className="lp-section">
      <h2>{t("landing.trust_title")}</h2>
      <dl className="lp-trust">
        <div>
          <dt>{t("landing.trust_price_title")}</dt>
          <dd>{t("landing.trust_price_body")}</dd>
        </div>
        <div>
          <dt>{t("landing.trust_check_title")}</dt>
          <dd>{t("landing.trust_check_body")}</dd>
        </div>
        <div>
          <dt>{t("landing.trust_code_title")}</dt>
          <dd>
            {t("landing.trust_code_body")}
            <span className="lp-links">
              <a className="rp-link" href={GITHUB} target="_blank" rel="noopener noreferrer">
                {t("landing.see_code")} <Icon name="external" size={16} />
              </a>
              {contract && (
                <a
                  className="rp-link"
                  href={explorerContractUrl(contract)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t("landing.see_registry")} <Icon name="external" size={16} />
                </a>
              )}
            </span>
          </dd>
        </div>
      </dl>
    </section>
  );
}
