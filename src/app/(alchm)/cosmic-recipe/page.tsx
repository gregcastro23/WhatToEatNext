import Link from 'next/link';
import CosmicRecipeGenerator from '@/components/recipe/CosmicRecipeGenerator';
import type { Metadata } from 'next';
import type { JSX } from 'react';

export const metadata: Metadata = {
  title: 'Cosmic Recipe Generator',
  description:
    'Generate personalized cosmic recipes aligned with your astrological profile and elemental balance.',
  alternates: { canonical: "/cosmic-recipe" },
};

type SearchParamsRecord = Record<string, string | string[] | undefined>;

function readParam(params: SearchParamsRecord, key: string): string | undefined {
  const raw = params[key];
  if (typeof raw === 'string' && raw.trim().length > 0) return raw.trim();
  if (Array.isArray(raw) && typeof raw[0] === 'string' && raw[0].trim().length > 0) {
    return raw[0].trim();
  }
  return undefined;
}

export default async function CosmicRecipePage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}): Promise<JSX.Element> {
  const params = await searchParams;
  const initialPrompt = readParam(params, 'prompt');
  const initialIngredients = readParam(params, 'ingredients');
  const initialExperimentId = readParam(params, 'experimentId');

  return (
    <div className="min-h-screen bg-[#08080e] text-white py-12">
      <div className="max-w-4xl mx-auto px-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-purple-600 font-bold">
            Alchm Kitchen
          </p>
          <h1 className="text-lg font-semibold text-white text-white/80">
            Cosmic Recipe Generator
          </h1>
        </div>
        <nav className="flex items-center gap-2">
          <Link
            href="/recipe-builder"
            className="px-3 py-1.5 rounded-lg bg-white glass-card-premium text-purple-700 dark:text-purple-300 text-xs font-semibold border border-purple-200 dark:border-purple-700 hover:bg-purple-50 dark:hover:bg-white/10 transition-colors"
          >
            Recipe Builder
          </Link>
          <Link
            href="/recipes"
            className="px-3 py-1.5 rounded-lg bg-white glass-card-premium text-purple-700 dark:text-purple-300 text-xs font-medium border border-purple-200 dark:border-purple-700 hover:bg-purple-50 dark:hover:bg-white/10 transition-colors"
          >
            Recipes
          </Link>
          <Link
            href="/"
            className="px-3 py-1.5 rounded-lg glass-card-premium text-white/80 hover:text-white text-xs transition-colors"
          >
            Home
          </Link>
        </nav>
      </div>
      <CosmicRecipeGenerator
        {...(initialPrompt !== undefined ? { initialPrompt } : {})}
        {...(initialIngredients !== undefined ? { initialIngredients } : {})}
        {...(initialExperimentId !== undefined ? { initialExperimentId } : {})}
      />
    </div>
  );
}
