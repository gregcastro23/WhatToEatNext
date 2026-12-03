import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "The Alchm Vessel — ESMS Treasury & On-Chain Vault",
  description:
    "View your Spirit, Essence, Matter, and Substance holdings, cross-app inflow streams, daily Cosmic Yield, and on-chain ESMS vault.",
  alternates: { canonical: "/vessel" },
};

export default function VesselLayout({ children }: { children: ReactNode }) {
  return children;
}
