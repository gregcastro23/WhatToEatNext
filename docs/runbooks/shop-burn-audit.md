# Shop burn audit: contract read failures

The hourly `chain-reconcile` job checks whether a one-time shop item was burned
on-chain but never granted in Postgres (`src/services/shopBurnHeal.ts`). It
checks wallet-linked users' ungranted items that a live reader honours
(`FULFILLABLE_SHOP_SLUGS`). A successful `redeemedOrders(bytes32)` read at the
chain head returns an ABI-encoded boolean, including `false` for an order that
was not burned. An empty `0x` response means the audit could not verify that
order.

`redeemedOrders` alone proves nothing about payment: `EsmsToken.redeem` lets any
holder redeem any order id with any amounts. For a redeemed order the job finds
the block where it became redeemed, by a binary search over historical state
(the RPC must serve archive reads). It then reads that block's `Redeemed` event,
and grants only when the event pays for the order: burned from the user's linked
wallet, ids `[0, 1, 2, 3]`, and exactly the item's amounts. The run details
count what it found:

- `healed`: the burn pays for the order, and the grant was written.
- `unpaid`: the order is redeemed, but by another address or for other amounts.
  Nothing is granted, and this is not counted as an audit read/write failure on
  the cron heartbeat, but it raises a `DEGRADED` `chain-shop` alert (with a
  24-hour reminder cooldown) until resolved or cleared. The error log line
  `a one-time shop order is redeemed on-chain, but not by a burn that pays for
  it` names the user, slug, order id and block. That user's one-time order id
  is now used up, so they cannot buy the item through `/shop`. Inspect the event
  in the explorer before anyone decides on a manual grant.
- `deferred`: redeemed orders beyond the per-run search cap
  (`MAX_BURN_SEARCHES_PER_RUN`). They are checked on a later run.
- `failures` with `The order's burn could not be verified`: the search or the
  log read failed. The RPC may not serve historical state.

## Triage

1. Open `/admin/chain`. The **ESMS contract** card checks the configured RPC
   chain ID, deployed code at `ESMS_CONTRACT_ADDRESS`, and the
   `redeemedOrders(bytes32)` call. The address link opens the explorer for the
   configured chain.
2. Open `/admin/jobs` and inspect `chain-reconcile`. A blocked or partially
   failed audit records a failed heartbeat with the shop preflight result and
   first error in its run details.
3. If the card says `rpc-chain-mismatch`, point the configured RPC URL at the
   chain selected by `NEXT_PUBLIC_ESMS_CHAIN`.
4. If it says `contract-missing`, verify that `ESMS_CONTRACT_ADDRESS` is deployed
   on that chain. The address and chain must be changed together. Base Sepolia
   is `eip155:84532`; Base mainnet is `eip155:8453`.
5. If it says `read-failed` while code exists, check the proxy implementation
   and ABI for `redeemedOrders(bytes32)` and the RPC provider's response.

The chain and contract settings are on the Vercel frontend service. A change to
`NEXT_PUBLIC_ESMS_CHAIN` also needs a new deployment because that value is built
into the wallet client. Sensitive production values may be hidden as
`[SENSITIVE]` by `vercel env pull`; use the production settings and the live
admin check to verify the actual values.

## Verify recovery

After correcting the setting and deploying, wait for the next hourly run (or
invoke the authorized cron through the normal operator workflow). Confirm the
contract card reads **ready**, the job records a successful run, and its shop
details show `preflight: ready` with zero failures. The alert changes from
Degraded to Healthy once. An unconfigured audit does not claim recovery.

Do not grant purchases from the alert alone. The proof of payment is the
order's `Redeemed` event, with its burner and amounts, not `redeemedOrders`. The
job grants only after reading that event, through the same grant as
`POST /api/economy/shop/purchase`. It uses the order's deterministic
`transaction_group_id`, so the route and the job never write two rows for one
order.
