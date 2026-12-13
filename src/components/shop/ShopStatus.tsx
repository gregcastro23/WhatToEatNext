import { ExternalLink, Loader2 } from "lucide-react";
import { PHASE_LABEL, type PurchaseNotice } from "./shopPurchaseClient";
import { SHOP_SECONDARY_BUTTON } from "./shopStyles";
import type { BuyingState } from "./useShopPurchase";
import type { JSX } from "react";

const NOTICE_TONE: Readonly<Record<PurchaseNotice["kind"], string>> = {
  ok: "border-emerald-400/30 bg-emerald-400/10 text-emerald-100",
  pending: "border-amber-300/35 bg-amber-400/10 text-amber-100",
  err: "border-red-400/30 bg-red-500/10 text-red-100",
};

interface ShopStatusProps {
  buying: BuyingState | null;
  notice: PurchaseNotice | null;
  onRetry: (slug: string) => void;
  onDismiss: () => void;
}

/**
 * The purchase lifecycle, announced politely to assistive tech:
 * Preparing → Awaiting signature → Burning on-chain → (Reconciling
 * entitlement on a retry), then the outcome. The region stays mounted, even
 * when empty, so screen readers pick up every change.
 */
export function ShopStatus({ buying, notice, onRetry, onDismiss }: ShopStatusProps): JSX.Element {
  const retrySlug = notice ? notice.retrySlug : null;
  return (
    <div role="status" aria-live="polite" aria-atomic="true">
      {buying ? (
        <p className="mb-5 mt-0 flex items-center gap-2 rounded-lg border border-violet-400/30 bg-violet-500/10 px-4 py-3 text-[13px] text-violet-100">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {PHASE_LABEL[buying.phase]}: {buying.title}…
        </p>
      ) : null}
      {notice ? (
        <div className={`mb-5 flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3 text-[13px] ${NOTICE_TONE[notice.kind]}`}>
          <span className="min-w-0 flex-1">{notice.text}</span>
          {notice.txUrl ? (
            <a
              href={notice.txUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-xs text-violet-200 hover:text-violet-100"
            >
              view burn <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          ) : null}
          {retrySlug !== null ? (
            <button type="button" onClick={() => onRetry(retrySlug)} className={SHOP_SECONDARY_BUTTON}>
              Retry
            </button>
          ) : null}
          <button type="button" onClick={onDismiss} className="text-xs text-slate-300 underline-offset-4 hover:underline">
            Dismiss
          </button>
        </div>
      ) : null}
    </div>
  );
}
