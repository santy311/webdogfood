"use client";

import {
  Check,
  ChevronDown,
  Loader2,
  Lock,
  Mail,
  MessageSquare,
  Settings,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AllocationBar, AreaChart, Sparkline } from "./components/charts";
import {
  ACTIVITY,
  ALLOCATION,
  CRYPTOS,
  HOLDINGS,
  INDEX_SERIES,
  PORTFOLIO_SERIES,
  STOCKS,
  TOP_MOVERS,
  type MarketRow,
  type TimeRange,
} from "./components/market-data";
import { RolesCard } from "./components/roles-card";
import { Shell } from "./components/shell";
import {
  SWIG_ENVIRONMENT_PRESETS,
  useDogfood,
  type SwigEnvironmentPreset,
} from "./swig/dogfood";
import {
  useSwigWeb,
  type EmbeddedSession,
} from "@swig-wallet/expo-idp-sdk/web/react";
import { fetchSwigRoles, type OnChainRole } from "./swig/onchain-roles";

type LoginProvider = {
  label: string;
  value: string;
  dark: boolean;
  /** Coloured dot for OAuth providers. */
  dotClass?: string;
  /** Icon for OTP methods (email / SMS). */
  icon?: typeof Mail;
};

// "email" and "sms" are not OAuth providers — the isolated host collects the
// address and verification code inside its own popup, so the app only needs to
// call login("email") / login("sms") like any other method.
const PROVIDERS: LoginProvider[] = [
  { label: "Google", value: "google", dotClass: "bg-red-500", dark: false },
  { label: "Apple", value: "apple", dotClass: "bg-white/20", dark: true },
  { label: "X", value: "x", dotClass: "bg-slate-900", dark: false },
  { label: "Telegram", value: "telegram", dotClass: "bg-sky-500", dark: false },
  { label: "Email", value: "email", icon: Mail, dark: false },
  { label: "SMS", value: "sms", icon: MessageSquare, dark: false },
];

const TIME_RANGES: TimeRange[] = ["1W", "1M", "1Y"];

const truncate = (value: string, head = 6, tail = 4) =>
  value.length <= head + tail + 3 ? value : `${value.slice(0, head)}...${value.slice(-tail)}`;

export default function Home() {
  const { isReady, isAuthenticated, session, error, login, logout } = useSwigWeb();

  const [busyProvider, setBusyProvider] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const hide = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(hide);
  }, [toast]);

  const handleStart = (provider: string) => {
    setBusyProvider(provider);
    setLoginError(null);
    // login() opens the sign-in popup (OAuth, or the isolated-host OTP entry for
    // "email"/"sms") — keep this call inside the click stack so it isn't blocked.
    login(provider)
      .then(() => {
        setShowLogin(false);
        setToast("Wallet connected");
      })
      .catch((error: unknown) => {
        setLoginError(error instanceof Error ? error.message : "Sign-in failed");
      })
      .finally(() => {
        setBusyProvider(null);
      });
  };

  const openLogin = () => setShowLogin(true);

  const headerRight =
    isAuthenticated && session ? (
      <WalletMenu session={session} onLogout={() => void logout()} />
    ) : (
      <button
        type="button"
        onClick={openLogin}
        className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
      >
        Login
      </button>
    );

  const settingsButton = (
    <button
      type="button"
      onClick={() => setShowSettings(true)}
      title="Dogfood settings"
      className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-800 hover:text-slate-300"
    >
      <Settings size={16} />
    </button>
  );

  if (!isReady) {
    return (
      <Shell sidebarBottom={settingsButton}>
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
        </div>
      </Shell>
    );
  }

  return (
    <Shell headerRight={headerRight} sidebarBottom={settingsButton}>
      <div className="mx-auto w-full max-w-7xl space-y-6 p-6 lg:p-8">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Dashboard</h1>
            <p className="mt-0.5 text-xs text-slate-400">Thursday, July 3, 2026 · Markets open</p>
          </div>
        </div>
        {isAuthenticated && session ? (
          <PortfolioSection session={session} />
        ) : (
          <PortfolioTeaser onLogin={openLogin} />
        )}
        <MarketsSection />
      </div>

      {toast ? (
        <div className="fixed bottom-6 right-6 z-20 flex items-center gap-3 rounded-lg bg-slate-800 px-4 py-3 text-xs font-medium text-white shadow-xl">
          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500">
            <Check size={12} strokeWidth={3} />
          </div>
          {toast}
        </div>
      ) : null}

      {showLogin && !isAuthenticated ? (
        <LoginWidget
          busyProvider={busyProvider}
          error={loginError ?? error}
          onStart={handleStart}
          onClose={() => setShowLogin(false)}
        />
      ) : null}

      {showSettings ? <SettingsDrawer onClose={() => setShowSettings(false)} /> : null}
    </Shell>
  );
}

/* ------------------------------ sections ------------------------------ */

function PortfolioSection({ session }: { session: EmbeddedSession }) {
  const [range, setRange] = useState<TimeRange>("1M");
  const series = PORTFOLIO_SERIES[range];

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Your portfolio
                </div>
                <div className="mt-1 flex items-end gap-3">
                  <div className="text-3xl font-bold tracking-tight text-slate-900">
                    $12,450.00
                  </div>
                  <div className="mb-1 text-sm font-medium text-emerald-600">+2.4% today</div>
                </div>
              </div>
              <RangeTabs value={range} onChange={setRange} />
            </div>
            <AreaChart
              points={series.points}
              xLabels={series.labels}
              formatValue={(v) => `$${Math.round(v).toLocaleString()}`}
              gradientId="portfolio-fill"
            />
            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Allocation
              </div>
              <AllocationBar segments={ALLOCATION} />
            </div>
          </div>

          <RolesCard session={session} />
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex-1 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Holdings
            </div>
            <div className="divide-y divide-slate-100">
              {HOLDINGS.map((holding) => (
                <div key={holding.symbol} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-800">{holding.symbol}</div>
                    <div className="text-[11px] text-slate-400">{holding.quantity}</div>
                  </div>
                  <Sparkline points={holding.spark} up={holding.up} />
                  <div className="text-right">
                    <div className="font-mono text-sm font-semibold text-slate-800">
                      {holding.value}
                    </div>
                    <div
                      className={`text-[11px] font-medium ${holding.up ? "text-emerald-600" : "text-rose-600"}`}
                    >
                      {holding.change}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Recent activity
            </div>
            <div className="divide-y divide-slate-100">
              {ACTIVITY.map((item, index) => (
                <div key={index} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <span className="font-medium text-slate-700">{item.action}</span>
                    <span className="ml-1.5 text-slate-400">{item.detail}</span>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-xs font-semibold text-slate-700">
                      {item.amount}
                    </div>
                    <div className="text-[10px] text-slate-400">{item.date}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function PortfolioTeaser({ onLogin }: { onLogin: () => void }) {
  const [range, setRange] = useState<TimeRange>("1M");
  const series = INDEX_SERIES[range];

  return (
    <section className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Market overview · SFX 500
            </div>
            <div className="mt-1 flex items-end gap-3">
              <div className="text-3xl font-bold tracking-tight text-slate-900">5,648.30</div>
              <div className="mb-1 text-sm font-medium text-emerald-600">+0.8% today</div>
            </div>
          </div>
          <RangeTabs value={range} onChange={setRange} />
        </div>
        <AreaChart
          points={series.points}
          xLabels={series.labels}
          formatValue={(v) => Math.round(v).toLocaleString()}
          gradientId="index-fill"
        />
      </div>

      <div className="flex flex-col gap-6">
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-slate-200 bg-gradient-to-b from-indigo-50/60 to-white p-6 text-center shadow-sm">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100">
            <Lock size={18} className="text-indigo-500" />
          </div>
          <div className="text-sm font-semibold text-slate-800">Your portfolio is waiting</div>
          <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-slate-500">
            Sign in to see your balance, holdings, and activity — secured by the Isolated Host.
          </p>
          <button
            type="button"
            onClick={onLogin}
            className="mt-4 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            Login
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Top movers
          </div>
          <div className="divide-y divide-slate-100">
            {TOP_MOVERS.map((mover) => (
              <div key={mover.symbol} className="flex items-center justify-between py-2.5">
                <div>
                  <span className="text-sm font-semibold text-slate-800">{mover.symbol}</span>
                  <span className="ml-2 text-xs text-slate-400">{mover.name}</span>
                </div>
                <span
                  className={`text-sm font-medium ${mover.up ? "text-emerald-600" : "text-rose-600"}`}
                >
                  {mover.change}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function MarketsSection() {
  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <MarketCard title="Stocks" rows={STOCKS} />
      <MarketCard title="Crypto" rows={CRYPTOS} />
    </section>
  );
}

function MarketCard({ title, rows }: { title: string; rows: MarketRow[] }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
        {title}
      </div>
      <div className="divide-y divide-slate-100">
        {rows.map((row) => (
          <div
            key={row.symbol}
            className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-slate-50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                {row.symbol.slice(0, 3)}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-800">{row.symbol}</div>
                <div className="truncate text-[11px] text-slate-400">{row.name}</div>
              </div>
            </div>
            <Sparkline points={row.spark} up={row.up} />
            <div className="shrink-0 text-right">
              <div className="font-mono text-sm font-semibold text-slate-800">{row.price}</div>
              <div
                className={`text-[11px] font-medium ${row.up ? "text-emerald-600" : "text-rose-600"}`}
              >
                {row.change}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RangeTabs({ value, onChange }: { value: TimeRange; onChange: (r: TimeRange) => void }) {
  return (
    <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
      {TIME_RANGES.map((range) => (
        <button
          key={range}
          type="button"
          onClick={() => onChange(range)}
          className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
            value === range
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          {range}
        </button>
      ))}
    </div>
  );
}

/* --------------------------- auth components --------------------------- */

function LoginWidget({
  busyProvider,
  error,
  onStart,
  onClose,
}: {
  busyProvider: string | null;
  error: string | null;
  onStart: (provider: string) => void;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/30 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-sm flex-col rounded-2xl border border-slate-200 bg-white p-7 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
        >
          <X size={15} />
        </button>

        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-indigo-500">
            <div className="h-4 w-4 rounded-full bg-white" />
          </div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Sign in to superFinance
          </h2>
          <p className="mt-1 text-xs text-slate-500">Choose how you want to continue</p>
        </div>

        {error ? (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700">
            {error}
          </div>
        ) : null}

        <div className="flex flex-col gap-2.5">
          {PROVIDERS.map((provider) => {
            const isBusy = busyProvider === provider.value;
            const Icon = provider.icon;
            return (
              <button
                key={provider.value}
                type="button"
                disabled={busyProvider !== null}
                onClick={() => onStart(provider.value)}
                className={`flex w-full items-center justify-center gap-2.5 rounded-xl py-2.5 text-sm font-medium shadow-sm transition-all ${
                  isBusy
                    ? "animate-pulse border border-indigo-200 bg-indigo-50 text-indigo-700"
                    : provider.dark
                      ? "bg-slate-900 text-white hover:bg-black disabled:opacity-50"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
                }`}
              >
                {isBusy ? (
                  "Authenticating..."
                ) : (
                  <>
                    {Icon ? (
                      <Icon className="h-3.5 w-3.5 text-slate-500" />
                    ) : (
                      <div className={`h-3.5 w-3.5 rounded-full ${provider.dotClass ?? ""}`} />
                    )}
                    Continue with {provider.label}
                  </>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-5 border-t border-slate-100 pt-4 text-center text-[10px] font-medium text-slate-400">
          powered by Swig
        </div>
      </div>
    </div>
  );
}

function WalletMenu({
  session,
  onLogout,
}: {
  session: EmbeddedSession;
  onLogout: () => void;
}) {
  const { config } = useDogfood();
  const [open, setOpen] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [roles, setRoles] = useState<OnChainRole[] | null>(null);
  const [rolesError, setRolesError] = useState<string | null>(null);

  const closeMenu = () => {
    setOpen(false);
    setShowDetails(false);
  };

  // Load the full details + on-chain roles only when the user expands details.
  useEffect(() => {
    if (!open || !showDetails) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setRolesError(null);
      fetchSwigRoles(config.rpcUrl, session.swigPubkey)
        .then((result) => {
          if (!cancelled) setRoles(result);
        })
        .catch((error: unknown) => {
          if (!cancelled) {
            setRolesError(error instanceof Error ? error.message : "Failed to read roles");
          }
        });
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, showDetails, config.rpcUrl, session.swigPubkey]);

  const details: Array<{ label: string; value: string; mono?: boolean }> = [
    { label: "Wallet address", value: session.walletAddress, mono: true },
    { label: "Swig address", value: session.swigPubkey, mono: true },
    { label: "Login role ID", value: String(session.roleId), mono: true },
    { label: "Auth flow", value: session.authFlow, mono: true },
  ];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 font-mono text-xs font-medium text-slate-800 shadow-sm transition-colors hover:bg-slate-200"
      >
        <div className="flex h-4 w-4 items-center justify-center rounded-full bg-indigo-500 text-white">
          <Wallet size={8} />
        </div>
        {truncate(session.walletAddress)}
        <ChevronDown
          size={12}
          className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <>
          {/* click-away catcher */}
          <div className="fixed inset-0 z-30" onClick={closeMenu} />
          <div className="absolute right-0 top-full z-40 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-2xl">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500 text-white">
                <Wallet size={14} />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-800">Swig wallet</div>
                <div
                  className="truncate font-mono text-[11px] text-slate-400"
                  title={session.walletAddress}
                >
                  {truncate(session.walletAddress, 10, 8)}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowDetails((current) => !current)}
              className="mt-3 flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
            >
              {showDetails ? "Hide details" : "More details"}
              <ChevronDown
                size={13}
                className={`text-slate-400 transition-transform ${showDetails ? "rotate-180" : ""}`}
              />
            </button>

            {showDetails ? (
              <>
                <dl className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
                  {details.map((detail) => (
                    <div key={detail.label}>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {detail.label}
                      </dt>
                      <dd
                        className={`break-all text-xs text-slate-700 ${detail.mono ? "font-mono" : ""}`}
                      >
                        {detail.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-3 border-t border-slate-100 pt-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      On-chain roles
                    </span>
                    {roles ? (
                      <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                        {roles.length}
                      </span>
                    ) : null}
                  </div>
                  {rolesError ? (
                    <p className="text-[11px] text-amber-700">{rolesError}</p>
                  ) : roles === null ? (
                    <div className="flex items-center gap-1.5 py-1 text-[11px] text-slate-400">
                      <Loader2 size={11} className="animate-spin" /> Reading roles…
                    </div>
                  ) : roles.length === 0 ? (
                    <p className="text-[11px] text-slate-400">No roles found.</p>
                  ) : (
                    <div className="max-h-40 space-y-1.5 overflow-y-auto">
                      {roles.map((role) => (
                        <div key={role.id} className="rounded-lg bg-slate-50 px-2.5 py-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                              {role.id}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-700">
                              {role.authorityType}
                            </span>
                          </div>
                          <div
                            className="mt-1 break-all font-mono text-[10px] text-slate-400"
                            title={role.address}
                          >
                            {role.address}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : null}

            <button
              type="button"
              onClick={onLogout}
              className="mt-4 w-full rounded-lg border border-red-200 bg-red-50 py-2 text-xs font-bold text-red-600 transition-colors hover:bg-red-100"
            >
              Log out
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

function SettingsDrawer({ onClose }: { onClose: () => void }) {
  const { config, environment, setConfig, applyEnvironment } = useDogfood();

  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-slate-900/30" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-sm flex-col gap-4 overflow-y-auto border-l border-slate-200 bg-white p-5 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
              Dogfood settings
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Swig environment for this harness — not part of the superFinance UI.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex gap-2">
          {(Object.keys(SWIG_ENVIRONMENT_PRESETS) as SwigEnvironmentPreset[]).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => applyEnvironment(preset)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                environment === preset
                  ? "bg-slate-900 text-white"
                  : "border border-slate-300 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {SWIG_ENVIRONMENT_PRESETS[preset].label}
            </button>
          ))}
          <span className="ml-auto self-center font-mono text-[11px] text-slate-400">
            {environment}
          </span>
        </div>

        {(
          [
            { key: "clientId", label: "Client ID" },
            { key: "backendUrl", label: "Backend URL" },
            { key: "isolatedHostUrl", label: "Isolated host URL" },
            { key: "rpcUrl", label: "Solana RPC URL" },
          ] as const
        ).map((field) => (
          <label key={field.key} className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
            {field.label}
            <input
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={config[field.key]}
              onChange={(event) => setConfig({ ...config, [field.key]: event.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm font-normal text-slate-900"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
