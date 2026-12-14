/**
 * Proof that a shop order was PAID on-chain, not merely redeemed.
 *
 * `EsmsToken.redeem` lets any holder redeem any order id with any amounts, even
 * zero, so `redeemedOrders(orderId) == true` proves nothing about payment. A
 * grant needs the contract's {Redeemed} event for the order, with the buyer's
 * wallet as the burner and exactly the item's ids and amounts.
 *
 * Finding that event without scanning a block range: on 2026-12-13
 * sepolia.base.org refused eth_getLogs over more than 200 blocks ("limited to
 * a 200 range"), Alchemy documents 10 blocks on its free tier, and Base
 * Sepolia made a block every 200 ms (blocks 71,285,000 → 71,385,000 span
 * 20,000 s). `redeemedOrders` is monotonic: false until the block whose
 * transaction redeemed the order, true from then on. A search over historical
 * state finds that block in about 2·log2(depth) reads, and only that ONE
 * block's logs are read.
 */

import {
  BaseError,
  ContractFunctionRevertedError,
  ContractFunctionZeroDataError,
  getAbiItem,
  isAddressEqual,
  parseEventLogs,
  type Address,
  type Hex,
  type Log,
} from "viem";
import { ESMS_ABI, ESMS_IDS, esmsContractAddress, esmsPublicClient } from "./contract";

/** What paying for one shop order looks like on-chain. */
export interface RedeemExpectation {
  orderId: Hex;
  /** The buyer's wallet: the burner the event must name. */
  from: Address;
  /** `toOnchainAmounts` of the item's cost, in ESMS_IDS order. */
  values: readonly bigint[];
}

/** One decoded {Redeemed} event: who burned, and which ids and amounts. */
interface RedeemedEvent {
  from: Address;
  ids: readonly bigint[];
  amounts: readonly bigint[];
}

/** The ESMS contract's {Redeemed} events for `orderId` among `logs`. */
function redeemedEventsFor(logs: readonly Log[], contract: Address, orderId: Hex): RedeemedEvent[] {
  return parseEventLogs({ abi: ESMS_ABI, eventName: "Redeemed", logs: [...logs] })
    .filter(({ address, args }) => isAddressEqual(address, contract) && args.orderId.toLowerCase() === orderId.toLowerCase())
    .map(({ args }) => args);
}

function sameValues(actual: readonly bigint[], expected: readonly bigint[]): boolean {
  return actual.length === expected.length && actual.every((value, i) => value === expected[i]);
}

/**
 * The event pays when it burned from the buyer's wallet, ids [0, 1, 2, 3] and
 * the item's amounts. Any other layout (a permutation, a repeated id, a missing
 * axis) does not match, so it never grants.
 */
function pays(event: RedeemedEvent, expected: RedeemExpectation): boolean {
  return isAddressEqual(event.from, expected.from) && sameValues(event.ids, ESMS_IDS) && sameValues(event.amounts, expected.values);
}

/** True when `logs` hold the ESMS contract's {Redeemed} event that pays for exactly this order. */
export function paysForOrder(logs: readonly Log[], contract: Address, expected: RedeemExpectation): boolean {
  return redeemedEventsFor(logs, contract, expected.orderId).some((event) => pays(event, expected));
}

/** The chain reads a redeem proof needs. Injected, so the search is tested without an RPC. */
export interface RedeemChainReader {
  /** The ESMS contract the event must come from. */
  readonly contract: Address;
  headBlock: () => Promise<bigint>;
  /**
   * `redeemedOrders(orderId)` as of the end of `block`; null when the contract
   * could not answer there (no code at that block yet).
   */
  redeemedAt: (orderId: Hex, block: bigint) => Promise<boolean | null>;
  /** The contract's {Redeemed} logs for `orderId` in exactly `block`. */
  redeemedLogs: (orderId: Hex, block: bigint) => Promise<readonly Log[]>;
}

/**
 * Steps back from `head` (1, 2, 4, … blocks) to a block where the order is not
 * redeemed yet: `[notYet, redeemed]`. A recent burn, the usual retry, costs few
 * reads. Block -1 stands for "before genesis".
 */
async function bracketRedeem(reader: RedeemChainReader, orderId: Hex, head: bigint): Promise<[bigint, bigint]> {
  let redeemed = head;
  for (let step = 1n; ; step *= 2n) {
    const probe = step < head ? head - step : 0n;
    if ((await reader.redeemedAt(orderId, probe)) !== true) return [probe, redeemed];
    if (probe === 0n) return [-1n, 0n];
    redeemed = probe;
  }
}

/** The block whose transactions redeemed `orderId`, given that it is redeemed at `head`. */
export async function findRedeemBlock(reader: RedeemChainReader, orderId: Hex, head: bigint): Promise<bigint> {
  let [notYet, redeemed] = await bracketRedeem(reader, orderId, head);
  while (redeemed - notYet > 1n) {
    const mid = notYet + (redeemed - notYet) / 2n;
    if ((await reader.redeemedAt(orderId, mid)) === true) redeemed = mid;
    else notYet = mid;
  }
  return redeemed;
}

/**
 * - `unredeemed`: the order id is still free on-chain.
 * - `paid`: its {Redeemed} event pays for exactly this order.
 * - `mismatch`: its {Redeemed} event names another wallet or other amounts.
 * - `unverified`: it was redeemed, and its event could not be found or read.
 */
export type RedeemProof =
  | { state: "unredeemed" }
  | { state: "paid" | "mismatch"; block: bigint }
  | { state: "unverified"; reason: string };

/** The proof for an order already known to be redeemed. */
export type RedeemedOrderProof = Exclude<RedeemProof, { state: "unredeemed" }>;

/** Whether `orderId` is redeemed as of `head`. Throws when the contract cannot answer there. */
export async function isRedeemedAt(reader: RedeemChainReader, orderId: Hex, head: bigint): Promise<boolean> {
  const redeemed = await reader.redeemedAt(orderId, head);
  if (redeemed === null) throw new Error("ESMS redeemedOrders returned no data at the chain head");
  return redeemed;
}

/**
 * For an order redeemed as of `head`: whether its {Redeemed} event pays for it.
 * `mismatch` needs the order's own event as evidence. The contract emits that
 * event in the transaction that sets `redeemedOrders`, so a located block
 * without it means the search read inconsistent state (a pruned node, a
 * reorg): that, and any failed read, is `unverified`, never a grant.
 */
export async function proveRedeemedOrder(
  reader: RedeemChainReader,
  expected: RedeemExpectation,
  head: bigint,
): Promise<RedeemedOrderProof> {
  try {
    const block = await findRedeemBlock(reader, expected.orderId, head);
    const logs = await reader.redeemedLogs(expected.orderId, block);
    const events = redeemedEventsFor(logs, reader.contract, expected.orderId);
    if (events.length === 0) {
      return { state: "unverified", reason: `No Redeemed event for the order in block ${block.toString()}, where it became redeemed` };
    }
    return { state: events.some((event) => pays(event, expected)) ? "paid" : "mismatch", block };
  } catch (err) {
    return { state: "unverified", reason: err instanceof Error ? err.message : String(err) };
  }
}

/** Whether `expected` was paid on-chain. Throws when the order's state at the chain head cannot be read. */
export async function proveRedeem(reader: RedeemChainReader, expected: RedeemExpectation): Promise<RedeemProof> {
  const head = await reader.headBlock();
  if (!(await isRedeemedAt(reader, expected.orderId, head))) return { state: "unredeemed" };
  return proveRedeemedOrder(reader, expected, head);
}

/**
 * A read that found no contract at that block: the call returned no data, or
 * reverted because the function did not exist there. Nothing was redeemed yet.
 */
function noContractThere(err: unknown): boolean {
  return (
    err instanceof BaseError &&
    err.walk((e) => e instanceof ContractFunctionZeroDataError || e instanceof ContractFunctionRevertedError) !== null
  );
}

/** The configured ESMS contract, read over the server RPC. */
export function esmsRedeemReader(): RedeemChainReader {
  const client = esmsPublicClient();
  const contract = esmsContractAddress();
  const event = getAbiItem({ abi: ESMS_ABI, name: "Redeemed" });
  const reader: RedeemChainReader = {
    contract,
    headBlock: () => client.getBlockNumber(),
    redeemedAt: async (orderId, block) => {
      try {
        return await client.readContract({
          address: contract,
          abi: ESMS_ABI,
          functionName: "redeemedOrders",
          args: [orderId],
          blockNumber: block,
        });
      } catch (err) {
        if (noContractThere(err)) return null;
        throw err;
      }
    },
    redeemedLogs: async (orderId, block) => {
      // Bound to a const first: returned directly, the contextual `Log[]` return
      // type made tsc infer no event, and `args` failed to typecheck (TS2322).
      const logs = await client.getLogs({ address: contract, event, args: { orderId }, fromBlock: block, toBlock: block });
      return logs;
    },
  };
  return reader;
}
