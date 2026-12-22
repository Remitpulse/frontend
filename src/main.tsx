import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import { ErrorBoundary } from "./components/ErrorBoundary.js";
import { initSentry } from "./lib/sentry.js";
import "./i18n/config.js";
import "./index.css";

initSentry();

// "/" introduces Remitpulse; the marketplace itself lives at "/app".
const isApp = /^\/app(\/|$)/.test(window.location.pathname);
const Page = isApp ? lazy(() => import("./App.js")) : lazy(() => import("./landing/Landing.js"));

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <Suspense fallback={null}>
        <Page />
      </Suspense>
    </ErrorBoundary>
  </React.StrictMode>,
);

