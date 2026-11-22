"use client";

// ─── add-ons composite field ────────────────────────────────────────────────
// Ported from the legacy BookingForm.tsx add-ons section. The add-on list
// comes from the schema (addOnsRef "pricing.addOns").

import { FaCheck, FaPlus } from "react-icons/fa";
import { formatPence } from "../../pricing";
import type { SchemaAddOn } from "../schemaTypes";
import type { FieldComponentProps } from "./common";
import { errorKeyFor, getIcon } from "./common";

export function AddOnsField({ field, ctx }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const { selectedAddOns, setSelectedAddOns, updateForm } = ctx;
  const ref = field.addOnsRef || "pricing.addOns";
  const addOns: SchemaAddOn[] = ref === "pricing.addOns"
    ? (ctx.schema.pricing?.addOns || [])
    : ((ctx.schema.options as Record<string, unknown>)[ref] as SchemaAddOn[]) || [];
  const enabledAddOns = addOns.filter((a) => a.enabled !== false);

  return (
    <div id={`field-${key}`} className="space-y-3">
      {enabledAddOns.map((addon) => {
        const checked = selectedAddOns[addon.id] || false;
        const toggle = (v: boolean) => {
          setSelectedAddOns((prev) => ({ ...prev, [addon.id]: v }));
          // Keep legacy payload fields in sync for backward compat
          if (addon.id === "medals") updateForm({ wantsMedals: v });
          if (addon.id === "photo-prints") updateForm({ wantsPhotoPrints: v });
        };
        const Icon = getIcon(addon.icon) || FaPlus;
        const isFlat = addon.pricingType === "flat";
        const displayPrice = isFlat ? (addon.priceFlatPence ?? 0) : (addon.pricePPPence ?? 0);
        return (
          <label key={addon.id} className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${checked ? "border-cta bg-orange-50" : "border-border bg-white hover:border-cta/50"}`}>
            <input data-field={`addon-${addon.id}`} type="checkbox" checked={checked} onChange={(e) => toggle(e.target.checked)} className="sr-only" />
            <div className={`w-5 h-5 mt-0.5 rounded border-2 flex items-center justify-center flex-shrink-0 transition ${checked ? "border-cta bg-cta" : "border-border"}`}>{checked && <FaCheck className="text-white text-[10px]" />}</div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Icon className="text-highlight" /><span className="font-semibold text-text-primary">{addon.name}</span></div>
                <span className="font-bold text-cta">+{formatPence(displayPrice)} {!isFlat && <span className="text-sm font-normal text-text-secondary">/ person</span>}</span>
              </div>
              <p className="text-sm text-text-secondary mt-1">{addon.description}</p>
            </div>
          </label>
        );
      })}
    </div>
  );
}
