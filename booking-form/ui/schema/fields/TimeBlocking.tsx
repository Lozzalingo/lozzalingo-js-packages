"use client";

// ─── time-blocking composite field ──────────────────────────────────────────
// Ported from the legacy BookingForm.tsx time-blocking section. Modes and
// buffer options come from the schema (modesRef / bufferRef).

import type { SchemaOption } from "../schemaTypes";
import type { FieldComponentProps } from "./common";
import { errorKeyFor } from "./common";

export function TimeBlockingField({ field, ctx }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const { form, updateForm } = ctx;
  const options = ctx.schema.options as Record<string, unknown>;
  const modes = (options[field.modesRef || "timeBlockingModes"] as SchemaOption[]) || [];
  const bufferOptions = (options[field.bufferRef || "bufferMinutes"] as SchemaOption[]) || [];

  return (
    <div id={`field-${key}`}>
      {field.description && <p className="text-sm text-text-secondary mb-4">{field.description}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {modes.map((mode) => (
          <label key={mode.value} className={`block p-4 rounded-xl border-2 text-center transition-all cursor-pointer ${form.timeBlocking === mode.value ? "border-cta bg-orange-50" : "border-border bg-white hover:border-cta/50"}`}>
            <input data-field="time-blocking" type="radio" name="timeBlocking" value={mode.value} checked={form.timeBlocking === mode.value} onChange={(e) => updateForm({ timeBlocking: e.target.value })} className="sr-only" />
            <span className="block text-sm font-bold text-text-primary">{mode.label}</span>
            <span className="block text-xs text-text-secondary mt-1">{mode.description}</span>
          </label>
        ))}
      </div>
      {form.timeBlocking === "buffer" && (
        <div className="mt-4 animate-fade-in">
          <label className="block text-sm font-medium text-text-primary mb-2">{field.bufferLabel || "Buffer (mins)"}</label>
          <select data-field="buffer-hours" value={form.bufferHours} onChange={(e) => updateForm({ bufferHours: e.target.value })} className="w-full px-4 py-3 rounded-lg border border-border focus:ring-2 focus:ring-cta focus:border-cta transition bg-white">
            {bufferOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      )}
    </div>
  );
}
