import type { Metadata } from "next";
import type { ReactNode } from "react";

/**
 * Route metadata and self-canonical for `/kitchen-lab/butcher`.
 * Keeps canonical isolated to this leaf segment (`canonicals.test.ts`).
 */
export const metadata: Metadata = {
  title: "Butcher Shop",
  description:
    "Explore 52 cuts in 3D, practice portioning, plan purchase weights and costs, and compare measured butcher batch yields.",
  alternates: { canonical: "/kitchen-lab/butcher" },
};

export default function KitchenLabButcherLayout({
  children,
}: {
  children: ReactNode;
}): ReactNode {
  return children;
}
