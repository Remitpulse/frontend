import React, { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Seal, passStyle } from "./ui.js";

const STEPS = [
  { key: "choose", color: "#0058d0" },
  { key: "pay", color: "#4a40c4" },
  { key: "open", color: "#b8174f" },
] as const;

/**
 * Catalog introduction. The three passes explain a purchase in order; pressing
 * one brings it to the front, and the stack leans towards the pointer.
 */
export function Hero({ onBrowse, onPublish }: { onBrowse: () => void; onPublish: () => void }) {
  const { t } = useTranslation();
  const [front, setFront] = useState(0);
  const stack = useRef<HTMLDivElement>(null);

  function lean(e: React.PointerEvent) {
    if (e.pointerType !== "mouse" || !stack.current) return;
    const box = stack.current.getBoundingClientRect();
    const x = (e.clientX - box.left - box.width / 2) / window.innerWidth;
    const y = (e.clientY - box.top - box.height / 2) / window.innerHeight;
    stack.current.style.setProperty("--lean-y", `${(x * 26).toFixed(2)}deg`);
    stack.current.style.setProperty("--lean-x", `${(-y * 20).toFixed(2)}deg`);
    stack.current.style.setProperty("--light", `${(50 + x * 120).toFixed(1)}%`);
  }

  function settle() {
    for (const name of ["--lean-x", "--lean-y", "--light"]) stack.current?.style.removeProperty(name);
  }

  return (
    <section className="rp-hero" onPointerMove={lean} onPointerLeave={settle}>
      <div className="rp-hero__text">
        <h1>{t("hero.title")}</h1>
        <p>{t("hero.body")}</p>
        <div className="rp-hero__actions">
          <button type="button" className="rp-btn rp-btn--primary rp-btn--lg" onClick={onBrowse}>
            {t("hero.browse")}
          </button>
          <button type="button" className="rp-btn rp-btn--plain rp-btn--lg" onClick={onPublish}>
            {t("hero.publish")}
          </button>
        </div>
      </div>

      <div className="rp-stack" ref={stack} role="group" aria-label={t("hero.steps_label")}>
        {STEPS.map(({ key, color }, i) => (
          <button
            key={key}
            type="button"
            className="rp-stack__item"
            data-pos={(i - front + STEPS.length) % STEPS.length}
            aria-pressed={i === front}
            onClick={() => setFront(i === front ? (i + 1) % STEPS.length : i)}
          >
            <span className="rp-pass" style={passStyle(color)}>
              <Seal id={`remitpulse-${key}`} className="rp-pass__seal" />
              <span className="rp-pass__top">
                <span>{t("hero.step", { number: i + 1 })}</span>
              </span>
              <span className="rp-pass__body">
                <span className="rp-pass__heading">{t(`hero.${key}_title`)}</span>
                <span className="rp-pass__copy">{t(`hero.${key}_body`)}</span>
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
