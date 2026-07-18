"use client";

import {
  SwigEmbeddedError,
  type EmbeddedSession,
} from "@swig-wallet/expo-idp-sdk/web/react";
import { Bot, CalendarClock, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useSwigWeb } from "@swig-wallet/expo-idp-sdk/web/react";
import { useDogfood } from "../swig/dogfood";
import { fetchSwigRoles, type OnChainRole } from "../swig/onchain-roles";
import { SWIG_ROLES, type SwigRoleDefinition } from "../swig/roles";

const ROLE_ICONS: Record<string, typeof Bot> = {
  trading: Bot,
  "auto-invest": CalendarClock,
};

type RoleStatus = {
  definition: SwigRoleDefinition;
  /** The policy's signer authority pubkey (from GetPolicy). */
  policyAuthority: string | null;
  /** Set when a matching authority exists on the swig. */
  active: { roleId: number } | null;
};

/**
 * Policy-based Swig roles via the embedded isolated host. Add/remove send a
 * postMessage request; the IH renders the consent screen in its own iframe
 * (the provider shows it as a modal) and executes with its credential.
 * Role state is read from the chain and matched to each policy's authority.
 */
export function RolesCard({ session }: { session: EmbeddedSession }) {
  const { addRole, removeRole } = useSwigWeb();
  const { restClient, config } = useDogfood();

  const [roles, setRoles] = useState<RoleStatus[] | null>(null);
  const [onChainRoles, setOnChainRoles] = useState<OnChainRole[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyRole, setBusyRole] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionInfo, setActionInfo] = useState<string | null>(null);

  const refreshRoles = useCallback(async () => {
    const [chainResult, ...policyResults] = await Promise.allSettled([
      fetchSwigRoles(config.rpcUrl, session.swigPubkey),
      ...SWIG_ROLES.map((role) =>
        restClient.getPolicy({ policyId: role.policyId, clientId: config.clientId }),
      ),
    ]);

    const chainRoles = chainResult.status === "fulfilled" ? chainResult.value : null;
    const errors: string[] = [];
    if (chainResult.status === "rejected") {
      errors.push(
        chainResult.reason instanceof Error
          ? chainResult.reason.message
          : "Failed to fetch swig from chain",
      );
    }

    setRoles(
      SWIG_ROLES.map((definition, index) => {
        const policyResult = policyResults[index];
        const policyAuthority =
          policyResult.status === "fulfilled"
            ? (policyResult.value.authority?.publicKey ?? null)
            : null;
        if (policyResult.status === "rejected") {
          errors.push(`${definition.name}: policy lookup failed`);
        }
        const match =
          policyAuthority && chainRoles
            ? chainRoles.find((role) => role.address === policyAuthority)
            : undefined;
        return {
          definition,
          policyAuthority,
          active: match ? { roleId: match.id } : null,
        };
      }),
    );
    setOnChainRoles(chainRoles);
    setLoadError(errors.length > 0 ? errors.join("; ") : null);
  }, [restClient, config.rpcUrl, config.clientId, session.swigPubkey]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void refreshRoles();
    }, 0);
    return () => clearTimeout(timer);
  }, [refreshRoles]);

  const runOperation = async (
    role: RoleStatus,
    operation: () => Promise<{ status: string; signature?: string }>,
    successText: string,
  ) => {
    setBusyRole(role.definition.key);
    setActionError(null);
    setActionInfo(null);
    try {
      await operation();
      setActionInfo(successText);
      await refreshRoles();
    } catch (error) {
      if (error instanceof SwigEmbeddedError && error.code === "user_rejected") {
        setActionInfo(null); // The user said no — that's a feature, not an error.
      } else {
        setActionError(error instanceof Error ? error.message : "Role operation failed");
      }
    } finally {
      setBusyRole(null);
    }
  };

  const handleAdd = (role: RoleStatus) => {
    void runOperation(
      role,
      () => addRole(role.definition.policyId),
      `${role.definition.name} role added`,
    );
  };

  const handleRemove = (role: RoleStatus) => {
    if (!role.active) return;
    const roleId = role.active.roleId;
    void runOperation(
      role,
      () => removeRole(roleId, role.definition.name),
      `${role.definition.name} role removed`,
    );
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
        Roles
      </div>
      <p className="mb-4 text-xs text-slate-500">
        Grant scoped access to your Swig wallet. You approve every change inside the Swig
        isolated host — this app never touches your credentials.
      </p>

      {loadError ? (
        <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {loadError}
        </div>
      ) : null}

      {actionError ? (
        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {actionError}
        </div>
      ) : null}

      {actionInfo ? (
        <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {actionInfo}
        </div>
      ) : null}

      {roles === null ? (
        <div className="flex items-center gap-2 py-4 text-xs text-slate-400">
          <Loader2 size={14} className="animate-spin" /> Checking roles…
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {roles.map((role) => {
            const Icon = ROLE_ICONS[role.definition.key] ?? Bot;
            const isBusy = busyRole === role.definition.key;
            return (
              <div key={role.definition.key} className="flex items-center gap-4 py-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-500">
                  <Icon size={17} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800">
                      {role.definition.name}
                    </span>
                    {role.active ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        Active · role {role.active.roleId}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-400">
                    {role.definition.description}
                  </p>
                </div>
                {role.active ? (
                  <button
                    type="button"
                    disabled={busyRole !== null}
                    onClick={() => handleRemove(role)}
                    className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100 disabled:opacity-50"
                  >
                    {isBusy ? "Awaiting approval…" : "Remove"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyRole !== null || !role.policyAuthority}
                    onClick={() => handleAdd(role)}
                    className="shrink-0 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {isBusy ? "Awaiting approval…" : "Add role"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {onChainRoles ? (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            On-chain roles · {onChainRoles.length}
          </div>
          <div className="space-y-1.5">
            {onChainRoles.map((role) => (
              <div
                key={role.id}
                className="flex items-center gap-2 font-mono text-[11px] text-slate-500"
              >
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-600">
                  {role.id}
                </span>
                <span className="shrink-0">{role.authorityType}</span>
                <span className="truncate text-slate-400" title={role.address}>
                  {role.address}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
