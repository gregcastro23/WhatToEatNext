/**
 * Retired agent addresses.
 *
 * `moon-agent-<0..359>` duplicated the `planetary-moon-<sign>-<deg>` agents and
 * is being merged into them (docs/physics/SYNTHESIS_MODEL.md §18g). Nothing may
 * create an account for one of these addresses again. An account that still
 * exists keeps working until the merge removes it.
 *
 * Do not redirect the address to the twin instead: provisioning writes the
 * agent's name, and a twin renamed that way breaks its stored Monica.
 */
import { canonicalizeAgentEmail } from "./canonicalizeAgentEmail";
import type { PoolClient } from "pg";

const RETIRED_MOON_AGENT_RE =
  /^moon-agent-([0-9]|[1-9][0-9]|[12][0-9]{2}|3[0-5][0-9])@agentic\.alchm\.kitchen$/;

export function isRetiredAgentEmail(email: string): boolean {
  return RETIRED_MOON_AGENT_RE.test(canonicalizeAgentEmail(email));
}

/** Thrown instead of creating an account for a retired address. */
export class RetiredAgentAddressError extends Error {
  constructor(readonly agentEmail: string) {
    super(`${agentEmail} is a retired agent address; no account can be created for it`);
    this.name = "RetiredAgentAddressError";
  }
}

/**
 * Call inside the transaction that is about to write the account: refuses a
 * retired address that has none, and holds one that exists, so that it cannot be
 * removed and then re-created by that write. The lock is the one the write takes,
 * so concurrent requests queue; a shared lock would deadlock them on upgrade.
 */
export async function assertNotCreatingRetiredAgent(
  client: Pick<PoolClient, "query">,
  email: string,
): Promise<void> {
  if (!isRetiredAgentEmail(email)) return;
  const existing = await client.query("SELECT 1 FROM users WHERE email = $1 FOR NO KEY UPDATE", [email]);
  if (existing.rows.length === 0) throw new RetiredAgentAddressError(email);
}
