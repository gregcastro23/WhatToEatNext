import { useCallback, useState } from "react";
import type { ShopPurchaseResponseWire } from "@/lib/validation/shopResponseSchemas";
import { createOrderBook } from "./shopOrderBook";
import {
  challengeSigner,
  describeOutcome,
  failureNotice,
  requestPurchase,
  settlePurchase,
  signRedeemChallenge,
  type BuyPhase,
  type Eip1193Like,
  type PurchaseNotice,
} from "./shopPurchaseClient";
import type { ShopItem } from "./shopModel";

/** The Privy wallet that signs: its address and an EIP-1193 provider. */
export interface ShopSigner {
  address: string;
  getEthereumProvider: () => Promise<Eip1193Like>;
}

export interface ShopPurchaseDeps {
  privyAuthenticated: boolean;
  login: () => void;
  signer: ShopSigner | undefined;
  explorerBaseUrl: string | null;
  /** Re-read catalog and balances after any attempt. */
  onSettled: () => void;
}

export interface BuyingState {
  slug: string;
  title: string;
  phase: BuyPhase;
}

export interface ShopPurchaseState {
  buying: BuyingState | null;
  notice: PurchaseNotice | null;
  buy: (item: ShopItem) => Promise<void>;
  dismissNotice: () => void;
  /** Whether the slug's order may already be paid (see shopOrderBook.ts). */
  isResumable: (slug: string) => boolean;
}

/** What step 2 needs from the hook: who signs, and where progress goes. */
interface SigningContext {
  privyAuthenticated: boolean;
  login: () => void;
  signer: ShopSigner | undefined;
  explorerBaseUrl: string | null;
  mark: (phase: BuyPhase) => void;
}

/** Step 1's answer, with the order it belongs to. */
interface FirstStep {
  item: ShopItem;
  first: ShopPurchaseResponseWire;
  nonce: string | undefined;
}

function plainError(text: string): PurchaseNotice {
  return { kind: "err", text, txUrl: null, retrySlug: null };
}

function withNonce(nonce: string | undefined): { nonce?: string } {
  return nonce === undefined ? {} : { nonce };
}

/**
 * Step 2: check the signer, sign the EIP-712 challenge, then settle. Every
 * early return comes before a signature exists, so nothing was spent.
 */
async function signAndSettle(step: FirstStep, ctx: SigningContext): Promise<PurchaseNotice> {
  const { item, first, nonce } = step;
  const { challenge, deadline } = first;
  if (!challenge || deadline === undefined) return plainError("Purchase failed. Nothing was spent; try again.");
  if (!ctx.privyAuthenticated) {
    ctx.login();
    return plainError("Unlock signing with Privy, then tap Burn again. Nothing was spent.");
  }
  const { signer } = ctx;
  if (!signer) return plainError("Your Privy wallet isn't ready yet. Try again in a moment.");
  if (signer.address.toLowerCase() !== challengeSigner(challenge).toLowerCase()) {
    return plainError("Your Privy wallet doesn't match your linked wallet. Relink it on the Account page.");
  }
  ctx.mark("signing");
  const signature = await signRedeemChallenge(await signer.getEthereumProvider(), signer.address, challenge);
  ctx.mark("burning");
  const second = await settlePurchase({ itemId: item.slug, ...withNonce(nonce), signature, deadline });
  return describeOutcome(item, second, ctx.explorerBaseUrl) ?? plainError("Purchase failed. Try again.");
}

/**
 * One purchase at a time, through the two-step burn protocol. Nonces and
 * retries live in the order book (shopOrderBook.ts), so "Retry" resumes the
 * same order rather than starting a new one.
 */
export function useShopPurchase(deps: ShopPurchaseDeps): ShopPurchaseState {
  const { privyAuthenticated, login, signer, explorerBaseUrl, onSettled } = deps;
  const [buying, setBuying] = useState<BuyingState | null>(null);
  const [notice, setNotice] = useState<PurchaseNotice | null>(null);
  const [orders] = useState(createOrderBook);

  const buy = useCallback(
    async (item: ShopItem): Promise<void> => {
      const nonce = orders.nonceFor(item);
      // A box, not state: the catch block needs the phase the failure happened in.
      const step: { phase: BuyPhase } = { phase: orders.isResumable(item.slug) ? "reconciling" : "preparing" };
      const mark = (phase: BuyPhase): void => {
        step.phase = phase;
        setBuying({ slug: item.slug, title: item.title, phase });
      };
      const finish = (next: PurchaseNotice): void => {
        setNotice(orders.settle(item.slug, next));
      };
      setNotice(null);
      mark(step.phase);
      try {
        const first = await requestPurchase({ itemId: item.slug, ...withNonce(nonce) });
        const signing: SigningContext = { privyAuthenticated, login, signer, explorerBaseUrl, mark };
        finish(describeOutcome(item, first, explorerBaseUrl) ?? (await signAndSettle({ item, first, nonce }, signing)));
      } catch (err) {
        finish(failureNotice(err, step.phase, item.slug));
      } finally {
        setBuying(null);
        onSettled();
      }
    },
    [explorerBaseUrl, login, onSettled, orders, privyAuthenticated, signer],
  );

  const dismissNotice = useCallback((): void => setNotice(null), []);

  return { buying, notice, buy, dismissNotice, isResumable: orders.isResumable };
}
