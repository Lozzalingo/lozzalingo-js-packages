"use client";

// ─── duration-cards composite field ─────────────────────────────────────────
// Ported from the legacy BookingForm.tsx duration section. Durations and the
// breakdown come from the schema (optionsRef / breakdownRef).

import type { SchemaDuration, SchemaDurationBreakdownItem } from "../schemaTypes";
import type { FieldComponentProps } from "./common";
import { errorKeyFor } from "./common";

export function DurationCardsField({ field, ctx }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const { form, updateForm, errors, clearError, durationMode, sectionCount } = ctx;
  const options = ctx.schema.options as Record<string, unknown>;
  const durations = (options[field.optionsRef || "durations"] as SchemaDuration[]) || [];
  const breakdownItems = (options[field.breakdownRef || "durationBreakdown"] as SchemaDurationBreakdownItem[]) || [];
  const descText = ctx.schema.durationDescription || "Choose how long you'd like your event to be.";

  const selectedDur = durations.find((d) => d.value === form.duration);
  const totalMinutes = selectedDur ? parseFloat(selectedDur.value) * 60 : 0;
  const fixedMinutes = breakdownItems.reduce((sum, item) => sum + item.durationMinutes, 0);
  const gameTimeMinutes = Math.max(0, totalMinutes - fixedMinutes);

  const formatMins = (mins: number) => {
    if (mins >= 60) {
      const h = mins / 60;
      return h % 1 === 0 ? `${h}h` : `${h.toFixed(1)}h`;
    }
    return `${mins}m`;
  };

  const breakdownIntro = field.breakdownIntroTemplate
    ? field.breakdownIntroTemplate.replace("{total}", selectedDur?.total || "")
    : `Here's how your ${selectedDur?.total} breaks down:`;

  return (
    <div id={`field-${key}`}>
      {durationMode === "auto" ? (
        <p className="text-sm text-text-secondary mb-4">{sectionCount === 0 ? "Defaults to 2 hours. Add task sections above to unlock longer durations." : `You have ${sectionCount} task section${sectionCount > 1 ? "s" : ""} - ${sectionCount === 1 ? "1 hour" : sectionCount === 2 ? "up to 1.5 hours" : "up to 2 hours"} of game time available.`}</p>
      ) : (
        <p className="text-sm text-text-secondary mb-4">{descText}</p>
      )}
      <div className={`grid grid-cols-1 gap-2 mb-5 ${durations.length <= 3 ? "sm:grid-cols-3" : durations.length <= 4 ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
        {durations.map((d) => {
          const isSelected = form.duration === d.value;
          const isLocked = durationMode === "auto" && sectionCount < d.minSections;
          return (
            <div key={d.value} className="relative group">
              <label className={`block p-4 rounded-xl border-2 text-center transition-all ${isLocked ? "opacity-40 cursor-not-allowed border-gray-200 bg-gray-50" : isSelected ? "border-cta bg-orange-50 cursor-pointer" : "border-border bg-white hover:border-cta/50 cursor-pointer"}`}>
                <input data-field="duration" type="radio" name="duration" value={d.value} checked={isSelected} onChange={(e) => { if (!isLocked) { updateForm({ duration: e.target.value, eventDate: "", eventTime: "", slotStartTime: "", slotEndTime: "" }); clearError(key); } }} className="sr-only" disabled={isLocked} />
                <span className="block text-xl font-bold text-text-primary">{d.total}</span>
                <span className="block text-xs text-text-secondary mt-1">{d.gameTime} game time</span>
              </label>
              {isLocked && (<div className="absolute inset-0 flex items-end justify-center pb-1 pointer-events-none"><span className="hidden group-hover:block text-[10px] text-cta bg-white border border-cta/20 rounded px-2 py-0.5 shadow-sm whitespace-nowrap">{field.lockedHint || "Add more task sections to unlock"}</span></div>)}
            </div>
          );
        })}
      </div>
      {errors[key] && <p className="text-sm text-red-600 mb-3">{errors[key]}</p>}
      {form.duration && breakdownItems.length > 0 && (
        <div className="p-5 bg-surface rounded-xl border border-border animate-fade-in">
          <p className="text-sm text-text-secondary mb-3">{breakdownIntro}</p>
          <div className="space-y-3">
            {breakdownItems.map((item, i) => {
              const mins = item.durationMinutes === 0 ? gameTimeMinutes : item.durationMinutes;
              return (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-cta/10 flex items-center justify-center flex-shrink-0"><span className="text-cta font-bold text-[10px]">{formatMins(mins)}</span></div>
                  <div><p className="font-medium text-text-primary">{item.label}</p><p className="text-sm text-text-secondary">{item.description}</p></div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
