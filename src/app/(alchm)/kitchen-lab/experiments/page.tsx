import Link from "next/link";
import { VesselExperimentSession } from "@/components/home/experiment/VesselExperimentSession";
import { readCatalystAxis } from "@/lib/api/parsers/vesselExperimentPrimitives";
import type { JSX } from "react";

type SearchParamsRecord = Record<string, string | string[] | undefined>;

export interface VesselExperimentsPageProps {
  readonly searchParams?: Promise<SearchParamsRecord>;
}

function QuickNavLink({
  href,
  label,
}: {
  readonly href: string;
  readonly label: string;
}): JSX.Element {
  return (
    <Link
      href={href}
      className="t-mono rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-[10px] uppercase tracking-[0.1em] text-white/80 transition hover:border-amber-400/40 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-amber-400 focus-visible:outline-offset-2"
    >
      {label}
    </Link>
  );
}

export default async function VesselExperimentsPage({
  searchParams,
}: VesselExperimentsPageProps): Promise<JSX.Element> {
  const params = searchParams ? await searchParams : {};
  const rawAxis = Array.isArray(params.axis) ? params.axis[0] : params.axis;
  const initialAxis = readCatalystAxis(rawAxis);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="t-tag text-amber-300/90">
              VAS HERMETICUM · ELECTIONAL COOKING EXPERIMENT
            </p>
            <h1 className="t-display mt-1 text-2xl text-white sm:text-3xl">
              Vessel Experiments · Sealed to Tonight&apos;s Chart
            </h1>
          </div>
          <nav
            aria-label="Experiment navigation"
            className="flex flex-wrap items-center gap-2"
          >
            <QuickNavLink href="/" label="← Home" />
            <QuickNavLink
              href="/kitchen-lab/lab-book#vessel-experiments"
              label="Lab Book Archive →"
            />
            <QuickNavLink href="/kitchen-lab/alchm" label="Full Cauldron Lab →" />
            <QuickNavLink href="/kitchen-lab/simulator" label="Pan Simulator →" />
          </nav>
        </div>
        <p className="max-w-3xl text-sm leading-relaxed text-white/70">
          Choose an ESMS catalyst preset, dial in temperature, IF97 pressure,
          and vessel mass, and stamp the exact Inception Chart when you ignite
          the burner. Signed-in runs persist to your Lab Book and can be shared
          or handed off straight into the Pan Simulator.
        </p>
      </header>

      <VesselExperimentSession
        {...(initialAxis !== undefined ? { initialAxis } : {})}
      />
    </div>
  );
}
