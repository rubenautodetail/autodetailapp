"use client";

import { AddOn } from "@/contexts";
import { getAddOnSummary, isPopularAddOn } from "@/lib/booking/serviceSummaries";

interface AddOnSelectorProps {
  addOns: AddOn[];
  selectedAddOns: AddOn[];
  onAddOnToggle: (addOn: AddOn, selected: boolean) => void;
  locale?: "en" | "es";
  /** Shown under the heading when the list applies to one vehicle only. */
  forLabel?: string;
}

const formatPrice = (value: number) => {
  const n = Number(value) || 0;
  return Number.isInteger(n) ? `+$${n}` : `+$${n.toFixed(2)}`;
};

/**
 * Optional extras as a plain list: one row per extra with name, short summary,
 * price and duration. The whole row is the button; "Add" turns into "Added".
 */
export default function AddOnSelector({
  addOns,
  selectedAddOns,
  onAddOnToggle,
  locale = "en",
  forLabel,
}: AddOnSelectorProps) {
  const isEs = locale === "es";
  const isSelected = (addOnId: string | number) => selectedAddOns.some((a) => a.id === addOnId);

  if (addOns.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <h3 className={`text-xl font-bold text-white ${forLabel ? "mb-1" : "mb-2"}`}>
        {isEs ? "Extras opcionales" : "Optional extras"}
      </h3>
      {forLabel && (
        <p className="mb-2 text-sm font-semibold text-[#D0B078]" aria-live="polite">{forLabel}</p>
      )}

      <ul className="flex flex-col gap-2.5">
        {addOns.map((addOn) => {
          const selected = isSelected(addOn.id);
          const summary = getAddOnSummary(addOn.name, locale);

          return (
            <li
              key={addOn.id}
              className={`rounded-[16px] border p-4 transition-colors ${
                selected
                  ? "border-[#D0B078] bg-[#D0B078]/10 ring-1 ring-[#D0B078]"
                  : "border-[#2C355E] bg-[#1A2142] hover:border-[#D0B078]/60"
              }`}
            >
              <div
                role="button"
                tabIndex={0}
                aria-pressed={selected}
                onClick={() => onAddOnToggle(addOn, !selected)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onAddOnToggle(addOn, !selected);
                  }
                }}
                className="flex cursor-pointer items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`block text-base font-bold leading-tight ${selected ? "text-[#D0B078]" : "text-white"}`}>
                      {addOn.name}
                    </span>
                    {isPopularAddOn(addOn.name) && (
                      <span className="rounded-full bg-[#D0B078] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#131835]">
                        Popular
                      </span>
                    )}
                  </div>
                  {summary && (
                    <p className="mt-1 text-sm leading-snug text-[#A5B0D1]">{summary}</p>
                  )}
                  <p className="mt-1.5 text-xs text-[#A5B0D1]">
                    <span className="text-sm font-semibold text-[#D0B078]">{formatPrice(addOn.price)}</span>
                    {addOn.duration ? ` · ${addOn.duration} min` : ""}
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-[10px] border border-[#D0B078] px-4 py-2 text-sm font-semibold ${
                    selected ? "bg-[#D0B078] text-[#131835]" : "text-[#D0B078]"
                  }`}
                >
                  {selected
                    ? isEs ? "Agregado ✓" : "Added ✓"
                    : isEs ? "Agregar" : "Add"}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
