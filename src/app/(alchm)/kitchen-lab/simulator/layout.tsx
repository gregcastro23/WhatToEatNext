import type { Metadata } from "next";
import type { JSX, ReactNode } from "react";

export const metadata: Metadata = {
  title: "Pan Simulator — Cook With What You Have",
  description:
    "Interactive pan-first cooking simulator over 1,213 canonical recipes: choose a cooking method, build from fat and aromatics, add or subtract freely, exclude missing items, and fork toward real dishes with live thermal and alchemical readouts.",
  alternates: { canonical: "/kitchen-lab/simulator" },
};

export default function PanSimulatorLayout({
  children,
}: {
  children: ReactNode;
}): JSX.Element {
  return <>{children}</>;
}
