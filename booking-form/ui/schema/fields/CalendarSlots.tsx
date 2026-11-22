"use client";

// ─── calendar-slots composite field ─────────────────────────────────────────
// Ported from the legacy BookingForm.tsx date-time section. Reuses the
// SharedCalendar component exactly as the legacy form does (dynamically
// imported from @lozzalingo/calendar by the SchemaForm shell).

import { FaCalendarAlt } from "react-icons/fa";
import type { SchemaDuration } from "../schemaTypes";
import type { FieldComponentProps } from "./common";
import { errorKeyFor } from "./common";

export function CalendarSlotsField({ field, ctx }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const { form, errors, SharedCalendar, calEvents, durationMinutes, calendarApiBaseUrl, handleDateSelect, handleTimeSlotSelect } = ctx;
  const durations = ((ctx.schema.options as Record<string, unknown>)["durations"] as SchemaDuration[]) || [];
  const selectedDurTotal = durations.find((d) => d.value === form.duration)?.total || `${form.duration} hours`;

  return (
    <div id={`field-${key}`}>
      {field.description && (
        <p className="text-sm text-text-secondary mb-4">
          {field.description}
          {form.duration && parseFloat(form.duration) > 2 && ` Showing slots for ${selectedDurTotal}.`}
        </p>
      )}
      {errors[key] && <p className="text-sm text-red-600 mb-3">{errors[key]}</p>}
      {form.eventDate && (
        <div className="mb-4 p-3 bg-surface rounded-lg border border-border flex items-center gap-2">
          <FaCalendarAlt className="text-cta" />
          <span className="font-semibold text-text-primary">
            {new Date(form.eventDate + "T12:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            {form.eventTime && ` at ${form.eventTime}`}
          </span>
        </div>
      )}
      {SharedCalendar && (
        <SharedCalendar
          events={calEvents}
          fetchAvailability={false}
          availabilityDuration={durationMinutes || 120}
          durationMinutes={durationMinutes || 120}
          apiBaseUrl={calendarApiBaseUrl || ""}
          onSlotClick={(date: string) => { handleDateSelect(date); }}
          onSelectTimeSlot={handleTimeSlotSelect}
          theme="light"
          selectedEventId={null}
        />
      )}
    </div>
  );
}
