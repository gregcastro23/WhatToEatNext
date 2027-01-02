import type { Metadata } from "next";
import type { JSX, ReactNode } from "react";

/**
 * Dedicated canonical for the Vas Hermeticum Vessel Experiments bench.
 * Leaf segment with no child routes so no sibling can inherit it.
 */
export const metadata: Metadata = {
  title: "Vas Hermeticum · Vessel Experiments",
  description:
    "Run an electional Vas Hermeticum cooking experiment — tune temperature, IF97 pressure, and cookware mass by ESMS catalyst, stamp the exact inception chart on ignition, and record your Lab Book dossier.",
  alternates: { canonical: "/kitchen-lab/experiments" },
};

export default function VesselExperimentsLayout({
  children,
}: {
  readonly children: ReactNode;
}): JSX.Element {
  return <>{children}</>;
}
