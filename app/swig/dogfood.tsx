"use client";

import { createSwigWebClient, type SwigWebSdk } from "@swig-wallet/expo-idp-sdk/web";
import { SwigWebProvider } from "@swig-wallet/expo-idp-sdk/web/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/**
 * Dogfood-only config layer: environment switching + a REST client for
 * developer-portal reads (getPolicy). Everything else — the isolated-host
 * iframe, session, consent modal, login, roles — is owned by the SDK's
 * <SwigWebProvider> below, which this component simply configures.
 */

export const SWIG_ENVIRONMENT_PRESETS = {
  local: {
    label: "Local",
    clientId: "demo-client-001",
    backendUrl: "http://localhost:8080",
    isolatedHostUrl: "http://localhost:5174",
    rpcUrl: "http://localhost:8899",
  },
  prod: {
    label: "Prod",
    clientId: "831a650c-2230-4d3f-bf8e-3585c916c003",
    backendUrl: "https://backend.prod.infra.onswig.com",
    isolatedHostUrl: "https://swig-dev-portal-isolated-host.vercel.app",
    rpcUrl: "https://api.devnet.solana.com",
  },
} as const;

export type SwigEnvironmentPreset = keyof typeof SWIG_ENVIRONMENT_PRESETS;
export type SwigEnvironment = SwigEnvironmentPreset | "custom";

export type DogfoodConfig = {
  clientId: string;
  backendUrl: string;
  isolatedHostUrl: string;
  rpcUrl: string;
};

const DEFAULT_ENVIRONMENT: SwigEnvironmentPreset = "local";
const CONFIG_STORAGE_KEY = "swig.dogfood.config.v3";

const defaultConfig = (): DogfoodConfig => ({ ...pickUrls(DEFAULT_ENVIRONMENT) });

const pickUrls = (preset: SwigEnvironmentPreset): DogfoodConfig => {
  const p = SWIG_ENVIRONMENT_PRESETS[preset];
  return {
    clientId: p.clientId,
    backendUrl: p.backendUrl,
    isolatedHostUrl: p.isolatedHostUrl,
    rpcUrl: p.rpcUrl,
  };
};

const normalizeUrl = (value: string) => value.trim().replace(/\/+$/, "");

export const getSwigEnvironment = (config: DogfoodConfig): SwigEnvironment => {
  for (const [key, preset] of Object.entries(SWIG_ENVIRONMENT_PRESETS)) {
    if (
      normalizeUrl(preset.backendUrl) === normalizeUrl(config.backendUrl) &&
      normalizeUrl(preset.isolatedHostUrl) === normalizeUrl(config.isolatedHostUrl)
    ) {
      return key as SwigEnvironmentPreset;
    }
  }
  return "custom";
};

const loadStoredConfig = (): DogfoodConfig | null => {
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DogfoodConfig>;
    if (!parsed.clientId || !parsed.backendUrl || !parsed.isolatedHostUrl || !parsed.rpcUrl) {
      return null;
    }
    return parsed as DogfoodConfig;
  } catch {
    return null;
  }
};

type DogfoodContextValue = {
  config: DogfoodConfig;
  environment: SwigEnvironment;
  /** REST client for developer-portal reads (getPolicy). */
  restClient: SwigWebSdk;
  setConfig: (config: DogfoodConfig) => void;
  applyEnvironment: (preset: SwigEnvironmentPreset) => void;
};

const DogfoodContext = createContext<DogfoodContextValue | undefined>(undefined);

export function DogfoodProvider({ children }: { children: ReactNode }) {
  const [config, setConfigState] = useState<DogfoodConfig>(defaultConfig);

  useEffect(() => {
    const stored = loadStoredConfig();
    if (stored) {
      const timer = setTimeout(() => setConfigState(stored), 0);
      return () => clearTimeout(timer);
    }
  }, []);

  const restClient = useMemo(
    () =>
      createSwigWebClient({
        baseUrl: normalizeUrl(config.backendUrl),
        isolatedHostUrl: normalizeUrl(config.isolatedHostUrl),
      }),
    [config.backendUrl, config.isolatedHostUrl],
  );

  const setConfig = useCallback((next: DogfoodConfig) => {
    setConfigState(next);
    try {
      window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // localStorage unavailable; config just won't persist.
    }
  }, []);

  const applyEnvironment = useCallback(
    (preset: SwigEnvironmentPreset) => setConfig(pickUrls(preset)),
    [setConfig],
  );

  const value = useMemo<DogfoodContextValue>(
    () => ({
      config,
      environment: getSwigEnvironment(config),
      restClient,
      setConfig,
      applyEnvironment,
    }),
    [config, restClient, setConfig, applyEnvironment],
  );

  return (
    <DogfoodContext.Provider value={value}>
      {/* The SDK owns the isolated-host iframe, session, consent modal, and all
          embedded RPC. Reconfigures when the dogfood config changes. */}
      <SwigWebProvider
        clientId={config.clientId}
        isolatedHostUrl={config.isolatedHostUrl}
      >
        {children}
      </SwigWebProvider>
    </DogfoodContext.Provider>
  );
}

export const useDogfood = (): DogfoodContextValue => {
  const context = useContext(DogfoodContext);
  if (!context) {
    throw new Error("useDogfood must be used within a DogfoodProvider");
  }
  return context;
};
