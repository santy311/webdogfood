/**
 * Dogfood role definitions: each role is a policy registered with the
 * organization. Adding a role = the isolated host asking the user to
 * approve `Add "{policy.name}" to your Swig?`, then executing role-add.
 * The policy's signer authority (fetched via GetPolicy) is what appears
 * on-chain, so active state is matched against it.
 *
 * Policy ids below are the LOCAL stack seeds (wallet_policy_templates).
 */

export type SwigRoleDefinition = {
  key: string;
  name: string;
  description: string;
  policyId: string;
};

export const SWIG_ROLES: SwigRoleDefinition[] = [
  {
    key: "trading",
    name: "Trading",
    description: "Lets an automated agent execute trades from your wallet within policy limits.",
    policyId: "clocaldogfoodtrading0001",
  },
  {
    key: "auto-invest",
    name: "Auto-Invest",
    description: "Allows scheduled recurring buys without manual approval each time.",
    policyId: "clocaldogfoodautoinvest1",
  },
];
