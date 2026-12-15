"use client";

import React, { type ReactNode } from "react";
import { TokenGateLocked } from "@/components/economy/TokenGateLocked";
import { useTokenGate } from "@/components/economy/useTokenGate";

interface TokenGateProps {
  /** The shop item slug to check/purchase */
  shopItemSlug: string;
  /** Content shown when user has access */
  children: ReactNode;
  /** Human-readable feature name for the unlock prompt */
  featureName?: string;
  /** If true, show blurred preview of content when locked */
  showPreview?: boolean;
  /** Called after successful purchase */
  onUnlocked?: () => void;
}

/**
 * TokenGate — Wraps premium features with token-based access.
 *
 * Access is granted when the user has purchased the item with ESMS tokens.
 * Otherwise it shows an unlock prompt with the price the server quotes for
 * this user (`GET /api/economy/purchase` → `item.liveCost`), which is the
 * price a purchase charges. There is no price prop on purpose: a price written
 * into the page is how the gate came to show 10/10 while charging more.
 */
export function TokenGate({
  shopItemSlug,
  children,
  featureName,
  showPreview = false,
  onUnlocked,
}: TokenGateProps): React.ReactElement | null {
  const gate = useTokenGate(shopItemSlug, onUnlocked);

  // Loading or already has access
  if (gate.checking) return null;
  if (gate.unlocked) return <>{children}</>;

  return (
    <TokenGateLocked
      featureName={featureName ?? "this feature"}
      showPreview={showPreview}
      price={gate.price}
      error={gate.error}
      purchasing={gate.purchasing}
      onPurchase={gate.purchase}
    >
      {children}
    </TokenGateLocked>
  );
}

export default TokenGate;
