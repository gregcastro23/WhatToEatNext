import { Eye, FlaskConical } from "lucide-react";
import Link from "next/link";
import { accentClass } from "@/components/cooking-methods/primitives";
import type { JSX } from "react";

export default function BakingMethodCard(): JSX.Element {
  return (
    <article className={`${accentClass("ember")} ma-panel ma-panel-hover rounded-lg p-5 md:p-6`}>
      <h4 className="mb-2 font-grimoire text-xl text-ma-fg md:text-2xl">Baking</h4>
      <p className="mb-4 font-mono text-sm leading-relaxed text-ma-fg-dim">
        Use oven heat to set dough or batter and brown its surface. Compare how
        temperature, airflow and pan geometry affect a loaf, sponge or cookie.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link
          href="/cooking-methods/baking"
          aria-label="View method Baking"
          className="ma-label inline-flex items-center gap-2 rounded border border-[var(--ma-accent)]/50 px-4 py-2.5 text-[var(--ma-accent-soft)] hover:underline"
        >
          <Eye className="h-4 w-4" aria-hidden />
          View method
        </Link>
        <Link
          href="/kitchen-lab/baking?tab=oven"
          className="ma-label inline-flex items-center gap-2 rounded border border-ma-line px-4 py-2.5 text-ma-fg-dim hover:underline"
        >
          <FlaskConical className="h-4 w-4" aria-hidden />
          Open Baking Lab
        </Link>
      </div>
    </article>
  );
}
