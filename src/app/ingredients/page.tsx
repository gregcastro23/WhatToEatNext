/**
 * Alchemical Pantry — ingredient discovery & Amazon sourcing.
 *
 * Server component: it imports the full ingredient catalog on the server,
 * projects it down to the fields the UI actually uses (see
 * `getSlimIngredients`), and hands that slim array to the client island. This
 * keeps the static prerender (and SEO) while keeping the 2.6 MB catalog out of
 * the client JS bundle — the data now rides in the RSC/HTML payload as props
 * instead of being imported into a `"use client"` module.
 */

import { getSlimIngredients } from "@/lib/ingredients/slimIngredients";
import { IngredientsExplorer } from "./IngredientsExplorer";
import type { Metadata } from "next";
import type { JSX } from "react";

const DESCRIPTION =
  "Explore 900+ curated culinary ingredients ranked by live elemental and planetary transits, with flavor profiles, cooking methods, pairings, substitutions, and Amazon Fresh sourcing.";

export const metadata: Metadata = {
  title: "Alchemical Pantry & Ingredient Explorer | Alchm",
  description: DESCRIPTION,
  alternates: { canonical: "/ingredients" },
  openGraph: {
    title: "Alchemical Pantry & Ingredient Explorer",
    description: DESCRIPTION,
    url: "/ingredients",
    type: "website",
  },
};

export default function IngredientsPage(): JSX.Element {
  return <IngredientsExplorer ingredients={getSlimIngredients()} />;
}
