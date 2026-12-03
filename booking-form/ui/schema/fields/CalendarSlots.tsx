"use client";

// ─── calendar-slots composite field ─────────────────────────────────────────
// Time slots shown immediately as pill buttons. Calendar shown below for
// date selection. Error shown at the bottom near Continue.

import { FaCalendarAlt } from "react-icons/fa";
import type { SchemaDuration } from "../schemaTypes";
import type { FieldComponentProps } from "./common";
import { errorKeyFor } from "./common";

const DEFAULT_TIMES = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30",
  "15:00", "15:30", "16:00", "16:30", "17:00", "17:30", "18:00",
];

function computeEnd(start: string, durationMins: number): string {
  const [h, m] = start.split(":").map(Number);
  const total = h * 60 + m + durationMins;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function CalendarSlotsField({ field, ctx }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const { form, errors, schema, SharedCalendar, calEvents, durationMinutes, calendarApiBaseUrl, handleDateSelect, handleTimeSlotSelect } = ctx;
  const durations = ((schema?.options as Record<string, unknown>)?.["durations"] as SchemaDuration[]) || [];
  const selectedDurTotal = durations.find((d) => d.value === form.duration)?.total || `${form.duration} hours`;
  const times = ((schema?.options as Record<string, unknown>)?.["times"] as string[]) || DEFAULT_TIMES;
  const durMins = durationMinutes || 120;

  const handleTimeClick = (t: string) => {
    const end = computeEnd(t, durMins);
    const label = `${t} - ${end}`;
    // Preserve any already-selected date
    handleTimeSlotSelect(form.eventDate || "", t, end, label);
  };

  return (
    <div id={`field-${key}`}>
      {field.description && (
        <p className="text-sm text-text-secondary mb-4">
          {field.description}
          {form.duration && parseFloat(form.duration) > 2 && ` Showing slots for ${selectedDurTotal}.`}
        </p>
      )}

      {/* Time slots - always visible */}
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary mb-2">Pick a time</p>
        <div className="flex flex-wrap gap-2">
          {times.map((t) => {
            const end = computeEnd(t, durMins);
            const isSelected = form.slotStartTime === t;
            return (
              <button
                key={t}
                type="button"
                name={`slot_${t.replace(":", "")}`}
                onClick={() => handleTimeClick(t)}
                className={`whitespace-nowrap px-3 py-2 rounded-lg text-sm font-medium border transition-all ${
                  isSelected
                    ? "bg-cta text-white border-cta shadow-sm"
                    : "bg-white border-border text-text-secondary hover:border-cta/50 hover:text-text-primary"
                }`}
              >
                {t} - {end}
              </button>
            );
          })}
        </div>
      </div>

      {/* Calendar for date selection */}
      {SharedCalendar && (
        <SharedCalendar
          events={calEvents}
          fetchAvailability={false}
          availabilityDuration={0}
          durationMinutes={0}
          apiBaseUrl={calendarApiBaseUrl || ""}
          onSlotClick={(date: string) => { handleDateSelect(date); }}
          onSelectTimeSlot={() => {}}
          theme="light"
          selectedEventId={null}
        />
      )}

      {/* Selection preview */}
      {(form.eventDate || form.eventTime) && (
        <div className="mt-3 p-3 bg-surface rounded-lg border border-cta/30 flex items-center gap-2">
          <FaCalendarAlt className="text-cta shrink-0" />
          <span className="font-semibold text-text-primary text-sm">
            {form.eventDate
              ? new Date(form.eventDate + "T12:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
              : "No date selected"}
            {form.eventTime && ` at ${form.eventTime}`}
          </span>
        </div>
      )}

      {/* Error at the bottom, closest to Continue */}
      {errors[key] && (
        <p className="text-sm text-red-600 mt-3">{errors[key]}</p>
      )}
    </div>
  );
}
