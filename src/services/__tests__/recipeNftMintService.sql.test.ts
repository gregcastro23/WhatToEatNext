/**
 * @jest-environment node
 *
 * `recordMint` uses its status parameter twice, as a VARCHAR column value and as text in a
 * comparison. PostgreSQL refuses that ("inconsistent types deduced for parameter $13"), and
 * only a real database says so, so this pins the cast where the real-database suite is skipped.
 */
import { recipeNftMintService, type RecordMintInput } from "@/services/recipeNftMintService";

const mockExecuteQuery = jest.fn();
jest.mock("@/lib/database", () => ({ executeQuery: (...args: unknown[]) => mockExecuteQuery(...args) }));
jest.mock("@/lib/logger", () => ({
  _logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));

const hash = (byte: string): `0x${string}` => `0x${byte.repeat(32)}`;
const INPUT: RecordMintInput = {
  userId: "user-1",
  recipeId: "recipe-1",
  title: "Soup",
  provenance: { creator: "user-1", source: "generated", parentRecipeId: null, createdAt: "2026-12-01T00:00:00Z" },
  commitments: { contentHash: hash("aa"), computationHash: hash("bb"), ingredientCatalogRoot: hash("cc") },
  engineVersion: 1,
  aggregationMode: "test",
  aSharp: 20,
  cost: { spirit: 5, essence: 5, matter: 5, substance: 5 },
  transactionGroupId: null,
  chainResult: { status: "pending_chain" },
};

describe("recipeNftMintService.recordMint", () => {
  it("casts the status parameter to text wherever it is used", async () => {
    mockExecuteQuery.mockResolvedValue({ rows: [{ id: "mint-1" }] });

    await recipeNftMintService.recordMint(INPUT);

    const [sql] = mockExecuteQuery.mock.calls[0] ?? [];
    expect(String(sql)).toContain("$13::text,");
    expect(String(sql)).toContain("CASE WHEN $13::text = 'minted'");
    expect(String(sql)).not.toMatch(/\$13(?!::text)/);
  });
});
