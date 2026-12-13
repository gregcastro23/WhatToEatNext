/**
 * @jest-environment node
 *
 * The client half of settlement safety: which server answers and thrown
 * errors offer a Retry (and so keep the order's nonce), which say nothing was
 * spent, and the signing call's shape and runtime guard.
 */
import { describe, expect, it, jest } from "@jest/globals";
import { describeOutcome, failureNotice, signRedeemChallenge, type Eip1193Like } from "../shopPurchaseClient";
import type { SignChallengeWire } from "@/lib/validation/shopResponseSchemas";

const ITEM = { slug: "streak-freeze", title: "Streak Freeze" };
const EXPLORER = "https://sepolia.basescan.org";
const TX = `0x${"ab".repeat(32)}`;

const CHALLENGE: SignChallengeWire = {
  domain: { name: "EsmsToken", version: "1", chainId: 84532, verifyingContract: "0x00000000000000000000000000000000000000e5" },
  types: { RedeemAuthorization: [{ name: "from", type: "address" }] },
  primaryType: "RedeemAuthorization",
  message: { from: "0x1234567890123456789012345678901234567890" },
};

describe("describeOutcome", () => {
  it("returns null for a sign challenge, so the caller goes on to sign", () => {
    expect(describeOutcome(ITEM, { mode: "sign", orderId: "0x01" }, EXPLORER)).toBeNull();
  });

  it("links the burn on success and offers no retry", () => {
    expect(describeOutcome(ITEM, { ok: true, txHash: TX }, EXPLORER)).toEqual({
      kind: "ok",
      text: "Streak Freeze acquired. ESMS burned on-chain.",
      txUrl: `${EXPLORER}/tx/${TX}`,
      retrySlug: null,
    });
    expect(describeOutcome(ITEM, { ok: true, reconciled: true }, EXPLORER)?.text).toBe(
      "Streak Freeze unlocked. Your earlier burn was reconciled.",
    );
  });

  it("offers a retry of the same order when the burn landed but the unlock did not record", () => {
    const notice = describeOutcome(ITEM, { ok: false, entitlementPending: true, retryable: true, txHash: TX }, EXPLORER);
    expect(notice).toMatchObject({ kind: "pending", retrySlug: "streak-freeze", txUrl: `${EXPLORER}/tx/${TX}` });
  });

  it("offers a retry for an unconfirmed burn, never for a refusal", () => {
    expect(describeOutcome(ITEM, { code: "burn_unconfirmed", retryable: true }, null)).toMatchObject({
      kind: "err",
      retrySlug: "streak-freeze",
      txUrl: null,
    });
    expect(describeOutcome(ITEM, { code: "item_not_fulfillable", error: "raw" }, null)).toEqual({
      kind: "err",
      text: "This item can't be bought on-chain yet. Nothing was spent.",
      txUrl: null,
      retrySlug: null,
    });
  });
});

describe("failureNotice", () => {
  it("reads a declined signature as nothing spent", () => {
    expect(failureNotice(new Error("User rejected the request."), "signing", "s")).toEqual({
      kind: "err",
      text: "Signature declined. Nothing was spent.",
      txUrl: null,
      retrySlug: null,
    });
  });

  it("reads a lost connection mid-burn as unknown, with a retry of the same order", () => {
    expect(failureNotice(new TypeError("fetch failed"), "burning", "s")).toMatchObject({ kind: "pending", retrySlug: "s" });
    expect(failureNotice(new TypeError("fetch failed"), "reconciling", "s")).toMatchObject({ kind: "pending", retrySlug: "s" });
  });

  it("never reads an error after the signature as a decline, whatever its message says", () => {
    // WebKit rejects an interrupted fetch with "TypeError: cancelled", and the burn may still land.
    const interrupted = new TypeError("cancelled");
    expect(failureNotice(interrupted, "burning", "s")).toMatchObject({ kind: "pending", retrySlug: "s" });
    expect(failureNotice(interrupted, "burning", "s").text).not.toContain("Nothing was spent");
    expect(failureNotice(new Error("User rejected the request."), "reconciling", "s")).toMatchObject({
      kind: "pending",
      retrySlug: "s",
    });
  });

  it("reads a failure before signing as nothing spent", () => {
    expect(failureNotice(new TypeError("fetch failed"), "preparing", "s")).toMatchObject({ kind: "err", retrySlug: null });
  });
});

describe("signRedeemChallenge", () => {
  it("asks for eth_signTypedData_v4 with the EIP712Domain type beside the challenge's", async () => {
    const request = jest.fn<Eip1193Like["request"]>().mockResolvedValue("0xabcdef");
    await expect(signRedeemChallenge({ request }, "0xabc", CHALLENGE)).resolves.toBe("0xabcdef");
    expect(request).toHaveBeenCalledWith({ method: "eth_signTypedData_v4", params: ["0xabc", expect.any(String)] });
    const [firstCall] = request.mock.calls;
    const [args] = firstCall ?? [];
    const typed: unknown = JSON.parse(String(args?.params?.[1]));
    expect(typed).toMatchObject({
      primaryType: "RedeemAuthorization",
      types: { EIP712Domain: expect.any(Array), RedeemAuthorization: expect.any(Array) },
    });
  });

  it("refuses a non-hex wallet answer instead of asserting it", async () => {
    const request = jest.fn<Eip1193Like["request"]>().mockResolvedValue(null);
    await expect(signRedeemChallenge({ request }, "0xabc", CHALLENGE)).rejects.toThrow("The wallet returned no signature.");
  });
});
