// On-chain role reads live in the app, not the SDK — this mirrors the native
// app (swig-expo-privy-app App.tsx), which fetches the swig's roles directly
// with @solana/web3.js + @swig-wallet/classic. Keeping web3.js here (loaded
// lazily) is what lets the SDK bundle stay free of it.

export type OnChainRole = {
  id: number;
  /** Human-readable authority type (see AUTHORITY_TYPE_NAMES). */
  authorityType: string;
  address: string;
};

const AUTHORITY_TYPE_NAMES: Record<number, string> = {
  0: "None",
  1: "Ed25519",
  2: "Ed25519Session",
  3: "Secp256k1",
  4: "Secp256k1Session",
  5: "Secp256r1",
  6: "Secp256r1Session",
  7: "ProgramExec",
  8: "ProgramExecSession",
};

/**
 * Reads a swig's roles directly from the chain. The heavy Solana deps are
 * imported lazily so they only load when the roles panel actually fetches.
 */
export async function fetchSwigRoles(
  rpcUrl: string,
  swigPubkey: string,
): Promise<OnChainRole[]> {
  const [{ Connection, PublicKey }, { fetchSwig }] = await Promise.all([
    import("@solana/web3.js"),
    import("@swig-wallet/classic"),
  ]);
  const connection = new Connection(rpcUrl, "confirmed");
  const swig = await fetchSwig(connection, new PublicKey(swigPubkey));
  return swig.roles.map((role) => ({
    id: role.id,
    authorityType:
      AUTHORITY_TYPE_NAMES[role.authorityType as number] ?? String(role.authorityType),
    address: role.authority.addressString,
  }));
}
