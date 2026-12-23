import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { EditPriceModal }         from "./components/EditPriceModal.js";
import { TransferOwnershipModal } from "./components/TransferOwnershipModal.js";
import { RegisterModal }          from "./components/RegisterModal.js";
import { ResourcePreviewModal }   from "./components/ResourcePreviewModal.js";
import { Toast }                  from "./components/Toast.js";
import { ResourceGridSkeleton }   from "./components/ResourceCardSkeleton.js";
import { ErrorBanner }            from "./components/ErrorBanner.js";
import { AnalyticsDashboard }     from "./components/AnalyticsDashboard.js";
import { CreatorDashboard }       from "./components/CreatorDashboard.js";
import { Leaderboard }            from "./components/Leaderboard.js";
import { AgentStatusPage }        from "./components/AgentStatusPage.js";
import { PublishModal }           from "./components/PublishModal.js";
import { PurchasesDashboard }     from "./components/PurchasesDashboard.js";
import { BrandIcon }              from "./components/BrandIcon.js";
import { BuyModal }               from "./components/BuyModal.js";
import { CatalogStaleBanner }     from "./components/CatalogStaleBanner.js";
import { ResourcePass }           from "./components/ResourcePass.js";
import { AccountMenu }            from "./components/AccountMenu.js";
import { EmptyState, Icon, Notice, Segmented } from "./components/ui.js";
import { useTheme }               from "./hooks/useTheme.js";
import { useAsync }               from "./hooks/useAsync.js";
import { useCatalog }             from "./hooks/useCatalog.js";
import { useWalletConnection }    from "./hooks/useWalletConnection.js";
import { usePublisherKey }        from "./hooks/usePublisherKey.js";
import { CreatorSignInModal }     from "./components/CreatorSignInModal.js";
import { WalletFundsCard }       from "./components/WalletFundsCard.js";
import { RAMPS_ENABLED, type RampKind } from "./lib/ramp.js";
import { fetchRegistryStatus }    from "./api/resources.js";
import type { CatalogFilters }    from "./api/resources.js";

/* Loaded only when someone adds funds or cashes out. */
const RampSheet = lazy(() =>
  import("./components/RampSheet.js").then((m) => ({ default: m.RampSheet })));

/* ─── types ─────────────────────────────────────────────────────────────── */
export interface Resource {
  id: string;
  title: string;
  price: string;
  resourceType: string;
  publisherName?: string;
  walletAddress: string;
  verificationStatus: string;
  onchainStatus?: string;
  onchainTxHash?: string;
  listed: boolean;
  accessUrl: string;
}

type ActiveModal =
  | { kind: "editPrice";          resource: Resource }
  | { kind: "transferOwnership";  resource: Resource }
  | { kind: "register";           resource: Resource }
  | { kind: "preview";            resource: Resource }
  | { kind: "buy";                resource: Resource }
  | { kind: "ramp"; direction: RampKind; resource?: Resource }
  | null;

type Tab = "catalog" | "dashboard" | "leaderboard" | "purchases" | "agent";

/* ─── constants ─────────────────────────────────────────────────────────── */

const DEFAULT_FILTERS: CatalogFilters = {
  search: "",
  minPrice: "",
  maxPrice: "",
  verificationStatus: "all",
  resourceType: "all",
};

/** Waits until typing pauses, so each keystroke does not reload the catalog. */
function useSettled<T>(value: T, delay = 250): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

/* ═══════════════════════════════════════════════════════════════════════════
   App
═══════════════════════════════════════════════════════════════════════════ */
export default function App() {
  const [activeModal, setActiveModal]   = useState<ActiveModal>(null);
  const [toast, setToast]               = useState<{ message: string; fallbackUrl?: string } | null>(null);
  const [filters, setFilters]           = useState<CatalogFilters>(DEFAULT_FILTERS);
  const [overrides, setOverrides]       = useState<Record<string, Partial<Resource>>>({});
  const [tab, setTab]                   = useState<Tab>("catalog");
  const [showPublish, setShowPublish]   = useState(false);
  const [vaultView, setVaultView]       = useState<"resources" | "analytics">("resources");
  const { theme, toggleTheme }          = useTheme();
  const wallet                          = useWalletConnection();
  const publisher                       = usePublisherKey();
  const API_KEY                         = publisher.apiKey;
  const [showSignIn, setShowSignIn]     = useState(
    () => !publisher.apiKey && new URLSearchParams(window.location.search).has("creator"));
  const { t, i18n }                     = useTranslation();

  const hasFilters = Boolean(filters.search || filters.resourceType !== "all" ||
    filters.verificationStatus !== "all" || filters.minPrice || filters.maxPrice);

  /* Typing waits for a pause; clearing the filters applies at once. */
  const settledFilters = useSettled(filters);
  const activeFilters = hasFilters ? settledFilters : DEFAULT_FILTERS;

  /* catalog */
  const {
    status: resourcesStatus,
    data: rawResources,
    error: resourcesError,
    retry: retryResources,
    stale: catalogStale,
    syncedAt: catalogSyncedAt,
  } = useCatalog<Resource>(activeFilters);

  /* registry stats */
  const {
    status: registryStatus,
    data: registryData,
    retry: retryRegistry,
  } = useAsync<{ resourceCount: number }>((_signal) => fetchRegistryStatus(), []);

  const filteredResources = useMemo((): Resource[] => {
    if (!rawResources) return [];
    return rawResources.map((r) => ({ ...r, ...(overrides[r.id] ?? {}) }));
  }, [rawResources, overrides]);

  const applyOverride = useCallback((id: string, patch: Partial<Resource>) => {
    setOverrides((prev) => ({ ...prev, [id]: { ...(prev[id] ?? {}), ...patch } }));
  }, []);

  async function handleCopyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setToast({ message: "Access URL copied to clipboard" });
    } catch {
      setToast({ message: "Copy this URL:", fallbackUrl: url });
    }
  }

  const rampWallet = RAMPS_ENABLED && wallet.status === "connected" ? wallet.address : null;
  async function openRamp(direction: RampKind) {
    if (!RAMPS_ENABLED) return;
    const address = rampWallet ?? await wallet.connect();
    if (address) setActiveModal({ kind: "ramp", direction });
  }

  const waiting = hasFilters && settledFilters !== filters;
  const isLoading = waiting || resourcesStatus === "idle" || resourcesStatus === "loading";
  const registryCount = registryData?.resourceCount ?? null;

  const tabs: Tab[] = ["catalog", "leaderboard", "purchases", "agent"];
  if (API_KEY) tabs.push("dashboard");

  function openTab(next: Tab) {
    setTab(next);
    window.scrollTo?.({ top: 0 });
  }

  function startPublishing() {
    if (API_KEY) setShowPublish(true);
    else setShowSignIn(true);
  }

  const renderTabs = () => tabs.map((name) => (
    <button key={name} type="button" aria-current={tab === name ? "page" : undefined}
      onClick={() => openTab(name)}>
      <Icon name={name} size={20} />
      {t(`nav.${name}`)}
    </button>
  ));

  /* ── Bars ────────────────────────────────────────────────────────────── */
  const renderBar = () => (
    <header className="rp-bar rp-glass">
      <a className="rp-brand" href="/">
        <BrandIcon />
        Remitpulse
      </a>
      <nav className="rp-tabs" aria-label={t("nav.label")}>{renderTabs()}</nav>
      <div className="rp-bar__end">
        {wallet.status === "connected" ? (
          <button type="button" className="rp-btn" onClick={() => openTab("purchases")}>
            <span className="rp-dot" />
            {`${wallet.address!.slice(0, 4)}…${wallet.address!.slice(-4)}`}
          </button>
        ) : (
          <button type="button" className="rp-btn rp-btn--primary" onClick={wallet.connect}>
            {t("account.connect")}
          </button>
        )}
        <AccountMenu
          dark={theme === "dark"}
          onToggleTheme={toggleTheme}
          onToggleLanguage={() => i18n.changeLanguage(i18n.language === "en" ? "es" : "en")}
          signedIn={Boolean(API_KEY)}
          onCreator={() => setShowSignIn(true)}
          onPublish={() => setShowPublish(true)}
          onSignOut={() => { publisher.signOut(); openTab("catalog"); }}
          onAddFunds={RAMPS_ENABLED ? () => void openRamp("deposit") : undefined}
          onCashOut={RAMPS_ENABLED ? () => void openRamp("withdraw") : undefined}
          onDisconnect={wallet.status === "connected" ? wallet.disconnect : undefined} />
      </div>
    </header>
  );

  /* ── Catalog ─────────────────────────────────────────────────────────── */
  const renderCatalog = () => (
    <>
      <section aria-labelledby="catalog-title">
        <div className="rp-page__head">
          <div>
            <h1 id="catalog-title">{t("catalog.title")}</h1>
            {registryCount !== null && <p>{t("catalog.onchain", { count: registryCount })}</p>}
            {registryStatus === "error" && (
              <button type="button" className="rp-link" onClick={retryRegistry}>
                {t("catalog.registry_retry")}
              </button>
            )}
          </div>
          {API_KEY && (
            <button type="button" className="rp-btn" onClick={() => setShowPublish(true)}>
              <Icon name="plus" size={18} />{t("account.publish")}
            </button>
          )}
        </div>

        <div className="rp-filters">
          <div className="rp-search">
            <Icon name="search" size={19} />
            <input className="rp-input" type="search" aria-label={t("catalog.search")}
              placeholder={t("catalog.search")} value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} />
          </div>
          <Segmented label={t("catalog.type")} value={filters.resourceType ?? "all"}
            onChange={(resourceType) => setFilters((f) => ({ ...f, resourceType }))}
            options={[
              { value: "all", label: t("catalog.all") },
              { value: "file", label: t("catalog.files") },
              { value: "link", label: t("catalog.links") },
            ]} />
          <select className="rp-input" aria-label={t("catalog.status")} value={filters.verificationStatus}
            onChange={(e) => setFilters((f) => ({ ...f, verificationStatus: e.target.value as CatalogFilters["verificationStatus"] }))}>
            <option value="all">{t("catalog.any_status")}</option>
            <option value="verified">{t("status.verified")}</option>
            <option value="pending">{t("status.pending")}</option>
            <option value="rejected">{t("status.rejected")}</option>
          </select>
          <input className="rp-input rp-input--price" inputMode="decimal" aria-label={t("catalog.min_label")}
            placeholder={t("catalog.min")} value={filters.minPrice}
            onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value }))} />
          <input className="rp-input rp-input--price" inputMode="decimal" aria-label={t("catalog.max_label")}
            placeholder={t("catalog.max")} value={filters.maxPrice}
            onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))} />
          {hasFilters && filteredResources.length > 0 && (
            <button type="button" className="rp-btn rp-btn--plain" onClick={() => setFilters(DEFAULT_FILTERS)}>
              {t("catalog.clear")}
            </button>
          )}
        </div>

        {catalogStale && resourcesStatus === "success" && <CatalogStaleBanner syncedAt={catalogSyncedAt} />}
        {isLoading && <ResourceGridSkeleton count={3} />}
        {!isLoading && resourcesStatus === "error" && (
          <ErrorBanner message={resourcesError ?? t("catalog.failed")} onRetry={retryResources} />
        )}
        {!isLoading && resourcesStatus === "success" && filteredResources.length === 0 && (
          hasFilters ? (
            <EmptyState title={t("catalog.no_matches")}
              action={
                <button type="button" className="rp-btn rp-btn--primary" onClick={() => setFilters(DEFAULT_FILTERS)}>
                  {t("catalog.clear_filters")}
                </button>
              } />
          ) : (
            <EmptyState title={t("catalog.empty_title")}
              action={
                <button type="button" className="rp-btn rp-btn--primary" onClick={startPublishing}>
                  {t("catalog.publish_cta")}
                </button>
              }>
              {t("catalog.empty_description")}
            </EmptyState>
          )
        )}
        {!isLoading && resourcesStatus === "success" && filteredResources.length > 0 && (
          <div className="rp-pass-grid">
            {filteredResources.map((r) => (
              <ResourcePass key={r.id} resource={r}
                onPreview={() => setActiveModal({ kind: "preview", resource: r })}
                onBuy={() => setActiveModal({ kind: "buy", resource: r })} />
            ))}
          </div>
        )}
      </section>
    </>
  );

  /* ─────────────────────────────────────────────────────────────────────── */
  return (
    <>
      {renderBar()}

      <main id="main-content" className="rp-page">
        {wallet.error && (
          <div style={{ marginTop: 16 }}><Notice tone="red" role="alert">{wallet.error}</Notice></div>
        )}

        {tab !== "catalog" && (
          <div className="rp-page__head">
            <div>
              <h1>{t(`${tab}.title`)}</h1>
              <p>{t(`${tab}.description`)}</p>
            </div>
            {tab === "dashboard" && (
              <Segmented label={t("dashboard.view")} value={vaultView} onChange={setVaultView}
                options={[
                  { value: "resources", label: t("dashboard.resources") },
                  { value: "analytics", label: t("dashboard.analytics") },
                ]} />
            )}
          </div>
        )}

        {RAMPS_ENABLED && (tab === "catalog" || tab === "purchases" || (tab === "dashboard" && API_KEY)) && (
          <WalletFundsCard key={activeModal?.kind === "ramp" ? "open" : "closed"} walletAddress={rampWallet} onOpen={openRamp} />
        )}
        {tab === "catalog"     && renderCatalog()}
        {tab === "leaderboard" && <Leaderboard />}
        {tab === "purchases"   && <PurchasesDashboard initialWallet={wallet.address ?? ""} />}
        {tab === "agent"       && <AgentStatusPage />}
        {tab === "dashboard" && API_KEY && vaultView === "resources" && (
          <CreatorDashboard apiKey={API_KEY}
            onEditPrice={(r) => setActiveModal({ kind: "editPrice", resource: r as Resource })}
            onTransferOwnership={(r) => setActiveModal({ kind: "transferOwnership", resource: r as Resource })}
            onRegister={(r) => setActiveModal({ kind: "register", resource: r as Resource })} />
        )}
        {tab === "dashboard" && API_KEY && vaultView === "analytics" && <AnalyticsDashboard apiKey={API_KEY} />}
      </main>

      <nav className="rp-tabs rp-tabbar rp-glass" aria-label={t("nav.label")}>{renderTabs()}</nav>

      {/* ── Modals ──────────────────────────────────────────────────────── */}
      {activeModal?.kind === "preview" && (
        <ResourcePreviewModal resourceId={activeModal.resource.id}
          onClose={() => setActiveModal(null)} onCopyUrl={handleCopyUrl}
          onBuy={() => setActiveModal({ kind: "buy", resource: (activeModal as { resource: Resource }).resource })} />
      )}
      {activeModal?.kind === "buy" && (
        <BuyModal resourceId={activeModal.resource.id} resourceTitle={activeModal.resource.title} price={activeModal.resource.price}
          recipient={activeModal.resource.walletAddress} accessUrl={activeModal.resource.accessUrl}
          walletAddress={wallet.status === "connected" ? wallet.address : null}
          onAddFunds={rampWallet
            ? () => setActiveModal({ kind: "ramp", direction: "deposit", resource: activeModal.resource })
            : undefined}
          onClose={() => setActiveModal(null)} onCopyUrl={handleCopyUrl} />
      )}
      {activeModal?.kind === "ramp" && rampWallet && (
        <Suspense fallback={null}>
          <RampSheet kind={activeModal.direction} walletAddress={rampWallet}
            neededFor={activeModal.resource}
            onClose={() => setActiveModal(null)}
            onFinished={() => setActiveModal(
              activeModal.resource ? { kind: "buy", resource: activeModal.resource } : null)} />
        </Suspense>
      )}
      {activeModal?.kind === "editPrice" && (
        <EditPriceModal resourceId={activeModal.resource.id} currentPrice={activeModal.resource.price}
          apiKey={API_KEY} onClose={() => setActiveModal(null)}
          onConfirmed={(price) => { applyOverride(activeModal.resource.id, { price }); setActiveModal(null); }} />
      )}
      {activeModal?.kind === "transferOwnership" && (
        <TransferOwnershipModal resourceId={activeModal.resource.id} apiKey={API_KEY}
          onClose={() => setActiveModal(null)}
          onConfirmed={(addr) => { applyOverride(activeModal.resource.id, { walletAddress: addr }); setActiveModal(null); }} />
      )}
      {activeModal?.kind === "register" && (
        <RegisterModal resourceId={activeModal.resource.id} apiKey={API_KEY}
          onClose={() => setActiveModal(null)}
          onConfirmed={() => { applyOverride(activeModal.resource.id, { onchainStatus: "registered" }); setActiveModal(null); }} />
      )}
      {showPublish && API_KEY && (
        <PublishModal apiKey={API_KEY} onClose={() => setShowPublish(false)}
          onPublished={() => retryResources()} />
      )}
      {showSignIn && (
        <CreatorSignInModal walletAddress={wallet.address ?? ""} onClose={() => setShowSignIn(false)}
          onSignedIn={(key) => { publisher.signIn(key); setShowSignIn(false); openTab("dashboard"); }} />
      )}
      {toast && (
        <Toast message={toast.message} fallbackUrl={toast.fallbackUrl} onDismiss={() => setToast(null)} />
      )}
    </>
  );
}
