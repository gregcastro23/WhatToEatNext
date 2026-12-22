/**
 * @jest-environment node
 *
 * The /shop grant and nonced order SQL over real PostgreSQL, in a disposable
 * schema (migrations 111–113). Verifies single-row convergence for one-time
 * and repeatable orders, wallet/price snapshot healing after re-link/reprice,
 * and persisted mismatch suppression so subsequent runs heal other open orders
 * without re-searching a stored mismatch.
 */
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Client } from "pg";
import { encodeAbiParameters, encodeEventTopics, formatLog, getAddress, parseEther, type Address, type Hex, type Log } from "viem";
import { grantShopEntitlement } from "@/lib/economy/shopEntitlement";
import { newShopOrderNonce, orderTransactionGroupId, shopOrderId } from "@/lib/economy/shopOrder";
import { ESMS_ABI, ESMS_IDS } from "@/lib/esms-chain/contract";
import type { RedeemChainReader } from "@/lib/esms-chain/redeemProof";
import { healBurnedPurchases } from "@/services/shopBurnHeal";

jest.mock("server-only", () => ({}));
const mockExecute = jest.fn();
jest.mock("@/lib/database", () => ({ executeQuery: (...args: unknown[]) => mockExecute(...args) }));
jest.mock("@/lib/logger", () => ({ _logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn(), debug: jest.fn() } }));
jest.mock("@/lib/esms-chain/contract", () => ({
  ...jest.requireActual("@/lib/esms-chain/contract"),
  esmsOnchainConfigured: () => true,
  probeEsmsContract: () => Promise.resolve({ status: "ready", message: "ready" }),
}));
const mockReader = jest.fn();
jest.mock("@/lib/esms-chain/redeemProof", () => ({
  ...jest.requireActual("@/lib/esms-chain/redeemProof"),
  esmsRedeemReader: () => mockReader(),
}));

const databaseUrl = process.env.SHOP_GRANT_TEST_DATABASE_URL;
const suite = databaseUrl ? describe : describe.skip;

function disposableUrl(raw: string | undefined): string {
  if (!raw) throw new Error("SHOP_GRANT_TEST_DATABASE_URL is required");
  const url = new URL(raw);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ||
    !/^\/(?:phase45_test|cosmic_refund_test)(?:_[a-z0-9]+)*$/i.test(url.pathname) ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    throw new Error("The shop grant proof requires a disposable loopback test database; no database was contacted");
  }
  return raw;
}

function requiredStatement(sql: string, pattern: RegExp): string {
  const statement = sql.match(pattern)?.[0];
  if (!statement) throw new Error("Required production fixture DDL not found");
  return statement;
}

const CONTRACT = getAddress("0x124eca1bb1e106d3614a22a256f9a412ffeead8f");
const STRANGER = getAddress(`0x${"66".repeat(20)}`);
const HEAD = 71_385_297n;
const SLUG = "unlock-restaurant-creator";
const UNLOCK_PRICE = [0n, parseEther("10"), parseEther("10"), 0n];
const THEME_PRICE = [0n, 0n, parseEther("50"), 0n];

interface Burn {
  block: bigint;
  logs: Log[];
}
const burns = new Map<Hex, Burn>();

function topicsOf(from: Address, orderId: Hex): [Hex, ...Hex[]] {
  const [signature, ...indexed] = encodeEventTopics({ abi: ESMS_ABI, eventName: "Redeemed", args: { from, orderId } });
  return [signature, ...indexed.flatMap((topic) => (typeof topic === "string" ? [topic] : []))];
}

function recordChainBurn(orderId: Hex, from: Address, amounts: readonly bigint[]): void {
  const block = HEAD - 900n;
  const log = formatLog({
    address: CONTRACT,
    topics: topicsOf(from, orderId),
    data: encodeAbiParameters([{ type: "uint256[]" }, { type: "uint256[]" }], [ESMS_IDS, amounts]),
    blockHash: `0x${"cd".repeat(32)}`,
    blockNumber: `0x${block.toString(16)}`,
    transactionHash: `0x${"ab".repeat(32)}`,
    transactionIndex: "0x0",
    logIndex: "0x0",
    removed: false,
  });
  burns.set(orderId, { block, logs: [log] });
}

const chain: RedeemChainReader = {
  contract: CONTRACT,
  headBlock: () => Promise.resolve(HEAD),
  redeemedAt: (orderId, block) => Promise.resolve(block >= (burns.get(orderId)?.block ?? HEAD + 1n)),
  redeemedLogs: (orderId, block) => Promise.resolve(burns.get(orderId)?.block === block ? (burns.get(orderId)?.logs ?? []) : []),
};

suite("the /shop grant SQL on disposable PostgreSQL", () => {
  let client: Client | undefined;
  let schema = "";

  function db(): Client {
    if (!client) throw new Error("Disposable database is not initialized");
    return client;
  }

  beforeAll(async () => {
    const connectionString = disposableUrl(databaseUrl);
    schema = `shop_grant_${randomUUID().replaceAll("-", "")}`;
    client = new Client({ connectionString, ssl: false });
    await client.connect();
    await client.query(`CREATE SCHEMA "${schema}"`);
    await client.query(`SET search_path TO "${schema}", public`);
    const init = join(process.cwd(), "database", "init");
    const core = await readFile(join(init, "01-schema.sql"), "utf8");
    await client.query(requiredStatement(core, /CREATE TYPE user_role AS ENUM[^;]+;/));
    await client.query(requiredStatement(core, /CREATE TABLE users \([\s\S]*?\n\);/));
    for (const migration of [
      "17-token-economy-schema.sql",
      "53-add-wallet-address.sql",
      "82-shop-items-is-one-time-not-null.sql",
      "111-unlock-restaurant-creator-one-time.sql",
      "112-user-purchases-unique-transaction-group.sql",
      "113-esms-shop-orders.sql",
    ]) {
      await client.query(await readFile(join(init, migration), "utf8"));
    }
    const isolation = await client.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = $1 AND c.oid IN (
          to_regclass('users'), to_regclass('shop_items'),
          to_regclass('user_purchases'), to_regclass('esms_shop_orders')
        )`,
      [schema],
    );
    expect(isolation.rows).toEqual([{ count: 4 }]);
    mockExecute.mockImplementation((sql: string, params?: unknown[]) => db().query(sql, params));
    mockReader.mockReturnValue(chain);
  });

  afterAll(async () => {
    if (!client) return;
    try {
      if (schema) await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await client.end();
    }
  });

  beforeEach(async () => {
    burns.clear();
    await db().query("DELETE FROM esms_shop_orders");
    await db().query("DELETE FROM user_purchases");
    await db().query("DELETE FROM users");
    await db().query("UPDATE shop_items SET is_one_time = true, cost_essence = 10, cost_matter = 10 WHERE slug = $1", [SLUG]);
  });

  async function user(name: string, wallet: Address | null): Promise<string> {
    const res = await db().query<{ id: string }>(
      "INSERT INTO users (email, password_hash, wallet_address) VALUES ($1, 'unused', $2) RETURNING id",
      [`${name}@shop-grant.test`, wallet],
    );
    const [row] = res.rows;
    if (!row) throw new Error("user insert returned no row");
    return row.id;
  }

  async function itemId(slug: string): Promise<string> {
    const res = await db().query<{ id: string }>("SELECT id FROM shop_items WHERE slug = $1", [slug]);
    const [row] = res.rows;
    if (!row) throw new Error(`no seeded item ${slug}`);
    return row.id;
  }

  async function seedOrder(params: {
    userId: string;
    slug: string;
    wallet: Address;
    isOneTime?: boolean;
    essence?: string;
    matter?: string;
  }): Promise<Hex> {
    const nonce = newShopOrderNonce();
    const orderId = shopOrderId(params.userId, params.slug, nonce);
    await db().query(
      `INSERT INTO esms_shop_orders (
         order_id, user_id, shop_item_id, item_slug, is_one_time, nonce,
         wallet_address, cost_spirit, cost_essence, cost_matter, cost_substance
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, 0, $8, $9, 0)`,
      [
        orderId,
        params.userId,
        await itemId(params.slug),
        params.slug,
        params.isOneTime ?? true,
        nonce,
        params.wallet,
        params.essence ?? "10.0000",
        params.matter ?? "10.0000",
      ],
    );
    return orderId;
  }

  async function burn(userId: string, orderWallet: Address, burner: Address, amounts: readonly bigint[] = UNLOCK_PRICE, slug = SLUG): Promise<Hex> {
    const orderId = await seedOrder({ userId, slug, wallet: orderWallet });
    recordChainBurn(orderId, burner, amounts);
    return orderId;
  }

  async function purchases(userId: string): Promise<Array<{ slug: string; transaction_group_id: string }>> {
    const res = await db().query<{ slug: string; transaction_group_id: string }>(
      `SELECT si.slug, up.transaction_group_id FROM user_purchases up JOIN shop_items si ON si.id = up.shop_item_id
        WHERE up.user_id = $1 ORDER BY up.id`,
      [userId],
    );
    return res.rows;
  }

  const wallet = (n: number): Address => getAddress(`0x${n.toString(16).padStart(2, "0").repeat(20)}`);

  it("the route's grant, then the heal: one row, keyed to the order", async () => {
    const buyer = await user("route-first", wallet(1));
    const orderId = await burn(buyer, wallet(1), wallet(1));
    await grantShopEntitlement({ userId: buyer, itemId: await itemId(SLUG), orderId, isOneTime: true });
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ pairsChecked: 0, healed: 0, failures: 0 });
    expect(await purchases(buyer)).toEqual([{ slug: SLUG, transaction_group_id: orderTransactionGroupId(orderId) }]);
  });

  it("the heal, then the route's grant: one row, keyed to the order", async () => {
    const buyer = await user("heal-first", wallet(1));
    const orderId = await burn(buyer, wallet(1), wallet(1));
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ pairsChecked: 1, healed: 1, failures: 0 });
    await grantShopEntitlement({ userId: buyer, itemId: await itemId(SLUG), orderId, isOneTime: true });
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ pairsChecked: 0, healed: 0 });
    expect(await purchases(buyer)).toEqual([{ slug: SLUG, transaction_group_id: orderTransactionGroupId(orderId) }]);
  });

  it("persists a mismatch on run 1 so run 2 heals the other open order without re-searching the mismatch", async () => {
    const robbed = await user("robbed", wallet(1));
    const honest = await user("honest", wallet(2));
    const badOrder = await burn(robbed, wallet(1), STRANGER);
    const goodOrder = await burn(honest, wallet(2), wallet(2));

    const first = await healBurnedPurchases(40);
    expect(first).toMatchObject({ pairsChecked: 2, deferred: 1, failures: 0 });
    expect(first.healed + first.unpaid).toBe(1);

    const second = await healBurnedPurchases(40);
    expect(second).toMatchObject({ failures: 0, deferred: 0 });
    // After two runs, the honest buyer is healed and the robbed order is persisted as mismatch.
    expect(await purchases(robbed)).toEqual([]);
    expect(await purchases(honest)).toEqual([{ slug: SLUG, transaction_group_id: orderTransactionGroupId(goodOrder) }]);
    const status = await db().query<{ status: string }>("SELECT status FROM esms_shop_orders WHERE order_id = $1", [badOrder]);
    expect(status.rows).toEqual([{ status: "mismatch" }]);
  });

  it("heals from the order's snapshotted wallet and price even after re-link and price change", async () => {
    const buyer = await user("snapshot", wallet(1));
    const orderId = await burn(buyer, wallet(1), wallet(1));
    await db().query("UPDATE users SET wallet_address = $2 WHERE id = $1", [buyer, wallet(9)]);
    await db().query("UPDATE shop_items SET cost_essence = 99, cost_matter = 99 WHERE slug = $1", [SLUG]);

    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ pairsChecked: 1, healed: 1, unpaid: 0, failures: 0 });
    expect(await purchases(buyer)).toEqual([{ slug: SLUG, transaction_group_id: orderTransactionGroupId(orderId) }]);
  });

  it("skips non-fulfillable slugs even if an order row exists", async () => {
    const buyer = await user("unread", wallet(1));
    await burn(buyer, wallet(1), wallet(1), THEME_PRICE, "theme-fire");
    await expect(healBurnedPurchases(40)).resolves.toMatchObject({ pairsChecked: 0, healed: 0, failures: 0 });
    expect(await purchases(buyer)).toEqual([]);
  });

  it("grants a repeatable item once per order", async () => {
    const buyer = await user("repeat", wallet(1));
    const item = await itemId("streak-freeze");
    const first = shopOrderId(buyer, "streak-freeze", "nonce-first-0001");
    const second = shopOrderId(buyer, "streak-freeze", "nonce-second-0002");
    await grantShopEntitlement({ userId: buyer, itemId: item, orderId: first, isOneTime: false });
    await grantShopEntitlement({ userId: buyer, itemId: item, orderId: first, isOneTime: false });
    await grantShopEntitlement({ userId: buyer, itemId: item, orderId: second, isOneTime: false });
    expect(await purchases(buyer)).toEqual([
      { slug: "streak-freeze", transaction_group_id: orderTransactionGroupId(first) },
      { slug: "streak-freeze", transaction_group_id: orderTransactionGroupId(second) },
    ]);
  });

  it("enforces unique transaction_group_id at the index level while concurrent grants converge to one row", async () => {
    const buyer = await user("concurrent", wallet(1));
    const item = await itemId(SLUG);
    const orderId = await burn(buyer, wallet(1), wallet(1));
    await Promise.all([
      grantShopEntitlement({ userId: buyer, itemId: item, orderId, isOneTime: true }),
      grantShopEntitlement({ userId: buyer, itemId: item, orderId, isOneTime: true }),
    ]);
    expect(await purchases(buyer)).toEqual([{ slug: SLUG, transaction_group_id: orderTransactionGroupId(orderId) }]);
    await expect(
      db().query(
        "INSERT INTO user_purchases (user_id, shop_item_id, transaction_group_id) VALUES ($1::uuid, $2::uuid, $3::uuid)",
        [buyer, item, orderTransactionGroupId(orderId)],
      ),
    ).rejects.toMatchObject({ code: "23505" });
  });
});
