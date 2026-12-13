import {
  AVAILABILITY_FILTERS,
  CATEGORY_FILTERS,
  type AvailabilityFilter,
  type CategoryFilter,
} from "./shopModel";
import type { JSX } from "react";

interface FilterPillProps {
  label: string;
  count: number;
  active: boolean;
  onSelect: () => void;
}

function FilterPill({ label, count, active, onSelect }: FilterPillProps): JSX.Element {
  const tone = active
    ? "border-violet-300 bg-violet-500/25 text-violet-50"
    : "border-white/15 text-slate-300 hover:border-violet-400/60 hover:text-slate-100";
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`${label}, ${count} ${count === 1 ? "item" : "items"}`}
      disabled={count === 0 && !active}
      onClick={onSelect}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[13px] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:cursor-not-allowed disabled:opacity-40 ${tone}`}
    >
      {label}
      <span aria-hidden="true" className="font-mono text-[11px] text-slate-400">
        {count}
      </span>
    </button>
  );
}

interface ShopCategoryFilterProps {
  category: CategoryFilter;
  availability: AvailabilityFilter;
  categoryCounts: Readonly<Record<CategoryFilter, number>>;
  availabilityCounts: Readonly<Record<AvailabilityFilter, number>>;
  onCategory: (next: CategoryFilter) => void;
  onAvailability: (next: AvailabilityFilter) => void;
}

/** Category pills and an availability toggle, each with a live item count. */
export function ShopCategoryFilter(props: ShopCategoryFilterProps): JSX.Element {
  const { category, availability, categoryCounts, availabilityCounts, onCategory, onAvailability } = props;
  return (
    <div className="mb-5 flex flex-col gap-3">
      <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
        {CATEGORY_FILTERS.map(({ id, label }) => (
          <FilterPill
            key={id}
            label={label}
            count={categoryCounts[id]}
            active={category === id}
            onSelect={() => onCategory(id)}
          />
        ))}
      </div>
      <div role="group" aria-label="Filter by availability" className="flex flex-wrap gap-2">
        {AVAILABILITY_FILTERS.map(({ id, label }) => (
          <FilterPill
            key={id}
            label={label}
            count={availabilityCounts[id]}
            active={availability === id}
            onSelect={() => onAvailability(id)}
          />
        ))}
      </div>
    </div>
  );
}
