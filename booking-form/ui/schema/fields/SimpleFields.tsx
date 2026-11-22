"use client";

// ─── Simple schema field components ─────────────────────────────────────────
// text / email / tel / number / textarea / select / pill-group / checkbox /
// checkbox-card / card-group / qty-stepper.
// All Tailwind class strings are literals (never composed from schema data)
// for purge safety.

import { FaCheck } from "react-icons/fa";
import type { FieldComponentProps } from "./common";
import { errorKeyFor, FieldError, getIcon, inputClass } from "./common";
import type { InternalFormState } from "./common";

// Literal grid class lookup (purge safety - never build class names from data)
const GRID_CLASSES: Record<string, string> = {
  "1": "grid grid-cols-1 gap-2",
  "2": "grid grid-cols-2 gap-2",
  "3": "grid grid-cols-3 gap-2",
  "4": "grid grid-cols-4 gap-2",
  "1-2": "grid grid-cols-1 sm:grid-cols-2 gap-2",
  "1-3": "grid grid-cols-1 sm:grid-cols-3 gap-2",
  "1-4": "grid grid-cols-1 sm:grid-cols-4 gap-2",
  "2-3": "grid grid-cols-2 sm:grid-cols-3 gap-2",
  "2-4": "grid grid-cols-2 sm:grid-cols-4 gap-2",
  "2-6": "grid grid-cols-2 sm:grid-cols-6 gap-2",
};

function gridClass(grid?: { base?: number; sm?: number }): string {
  const base = grid?.base ?? 1;
  const sm = grid?.sm;
  const key = sm ? `${base}-${sm}` : `${base}`;
  return GRID_CLASSES[key] || GRID_CLASSES["1"];
}

function FieldLabel({ label, labelIcon }: { label?: string; labelIcon?: string }) {
  if (!label) return null;
  const Icon = getIcon(labelIcon);
  return (
    <label className="block text-sm font-medium text-text-primary mb-1">
      {Icon && <Icon className="inline mr-1 text-text-secondary" />}
      {label}
    </label>
  );
}

export function TextField({ field, ctx, suppressError }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const error = ctx.errors[key];
  const stateKey = field.id as keyof InternalFormState;
  const value = (ctx.form[stateKey] as string) ?? "";
  const type = field.type === "email" ? "email" : field.type === "tel" ? "tel" : "text";
  return (
    <div id={`field-${key}`}>
      <FieldLabel label={field.label} labelIcon={field.labelIcon} />
      <input
        data-field={field.id}
        type={type}
        value={value}
        onChange={(e) => { ctx.setField(stateKey, e.target.value); ctx.clearError(key); }}
        className={inputClass(!!error)}
        placeholder={field.placeholder}
      />
      {error && !suppressError
        ? <FieldError message={error} />
        : (field.helper && !value ? <p className="text-xs text-cta mt-1">{field.helper}</p> : null)}
    </div>
  );
}

export function NumberField({ field, ctx }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const error = ctx.errors[key];
  const stateKey = field.id as keyof InternalFormState;
  const value = (ctx.form[stateKey] as string) ?? "";
  const num = parseInt(value) || 0;
  const InputIcon = getIcon(field.inputIcon);
  // Mirrors the legacy group-size helper: shown while below the minimum player count
  const showHelper = !!field.helperTemplate && num > 0 && num < ctx.pricing.minPlayers;
  return (
    <div id={`field-${key}`}>
      <FieldLabel label={field.label} labelIcon={field.labelIcon} />
      <div className="relative">
        {InputIcon && <InputIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />}
        <input
          data-field={field.id}
          type="number"
          min={field.min}
          max={field.max}
          value={value}
          onChange={(e) => { ctx.setField(stateKey, e.target.value); ctx.clearError(key); }}
          className={InputIcon
            ? `w-full pl-10 pr-4 py-3 rounded-lg border ${error ? "border-red-500 ring-2 ring-red-200" : "border-border"} focus:ring-2 focus:ring-cta focus:border-cta transition`
            : inputClass(!!error)}
          placeholder={field.placeholder}
        />
      </div>
      {error
        ? <FieldError message={error} />
        : showHelper && <p className="text-xs text-info mt-1">{ctx.renderTemplate(field.helperTemplate || "")}</p>}
    </div>
  );
}

export function TextareaField({ field, ctx }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const stateKey = field.id as keyof InternalFormState;
  const value = (ctx.form[stateKey] as string) ?? "";
  const placeholder = field.placeholderRef
    ? ((ctx.schema as unknown as Record<string, unknown>)[field.placeholderRef] as string) || field.placeholder
    : field.placeholder;
  return (
    <div id={`field-${key}`}>
      <FieldLabel label={field.label} labelIcon={field.labelIcon} />
      <textarea
        data-field={field.id}
        rows={field.rows || 4}
        value={value}
        onChange={(e) => { ctx.setField(stateKey, e.target.value); ctx.clearError(key); }}
        className="w-full px-4 py-3 rounded-lg border border-border focus:ring-2 focus:ring-cta focus:border-cta transition resize-none"
        placeholder={placeholder || "Anything else we should know?"}
      />
      <FieldError message={ctx.errors[key]} />
    </div>
  );
}

export function SelectField({ field, ctx }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const error = ctx.errors[key];
  const stateKey = field.id as keyof InternalFormState;
  const value = (ctx.form[stateKey] as string) ?? "";
  const isProducts = field.optionsRef === "products";
  const options = isProducts ? [] : ctx.resolveOptions(field.optionsRef);
  return (
    <div id={`field-${key}`}>
      <FieldLabel label={field.label} labelIcon={field.labelIcon} />
      <select
        data-field={field.id}
        value={value}
        onChange={(e) => { ctx.setField(stateKey, e.target.value); ctx.clearError(key); }}
        className={`${inputClass(!!error)} bg-white`}
      >
        <option value="">{field.placeholderOption || "Select..."}</option>
        {isProducts
          ? (ctx.loadingProducts
            ? <option disabled>Loading...</option>
            : ctx.products.map((p) => <option key={p.id} value={p.id}>{p.name}{p.duration ? ` (${p.duration})` : ""}</option>))
          : options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <FieldError message={error} />
    </div>
  );
}

export function PillGroupField({ field, ctx }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const error = ctx.errors[key];
  const stateKey = field.id as keyof InternalFormState;
  const value = (ctx.form[stateKey] as string) ?? "";
  const options = ctx.resolveOptions(field.optionsRef);
  return (
    <div id={`field-${key}`}>
      {field.label && <label className="block text-sm font-medium text-text-primary mb-2">{field.label}</label>}
      <div className={`${gridClass(field.grid)} ${error ? "ring-2 ring-red-200 rounded-lg" : ""}`}>
        {options.map((opt) => (
          <label key={opt.value} className={`py-2.5 px-3 rounded-lg text-sm font-medium transition border text-center cursor-pointer ${value === opt.value ? "bg-cta text-white border-cta" : "bg-white text-text-secondary border-border hover:border-cta/50"}`}>
            <input
              data-field={field.id}
              type="radio"
              name={field.id}
              value={opt.value}
              checked={value === opt.value}
              onChange={(e) => { ctx.setField(stateKey, e.target.value); ctx.clearError(key); }}
              className="sr-only"
            />
            {opt.label}
          </label>
        ))}
      </div>
      <FieldError message={error} />
    </div>
  );
}

export function CheckboxField({ field, ctx }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const stateKey = field.id as keyof InternalFormState;
  const checked = Boolean(ctx.form[stateKey]);
  return (
    <div id={`field-${key}`}>
      <label className="flex items-start gap-3 cursor-pointer">
        <input
          data-field={field.id}
          type="checkbox"
          checked={checked}
          onChange={(e) => { ctx.setField(stateKey, e.target.checked); ctx.clearError(key); }}
          className="mt-1 w-4 h-4 rounded border-border text-cta focus:ring-cta"
        />
        <span className="text-sm text-text-primary">{field.label}</span>
      </label>
      <FieldError message={ctx.errors[key]} />
    </div>
  );
}

export function CheckboxCardField({ field, ctx }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const stateKey = field.id as keyof InternalFormState;
  const checked = Boolean(ctx.form[stateKey]);
  return (
    <div id={`field-${key}`}>
      <label className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${checked ? "border-cta bg-orange-50" : "border-border bg-white hover:border-cta/50"}`}>
        <input
          data-field={field.id}
          type="checkbox"
          checked={checked}
          onChange={(e) => { ctx.setField(stateKey, e.target.checked); ctx.clearError(key); }}
          className="sr-only"
        />
        <div className={`w-5 h-5 mt-0.5 rounded border-2 flex items-center justify-center flex-shrink-0 transition ${checked ? "border-cta bg-cta" : "border-border"}`}>
          {checked && <FaCheck className="text-white text-[10px]" />}
        </div>
        <div className="flex-1">
          <span className="font-semibold text-text-primary">{field.label}</span>
          {field.description && <p className="text-sm text-text-secondary mt-1">{field.description}</p>}
        </div>
      </label>
      <FieldError message={ctx.errors[key]} />
    </div>
  );
}

export function CardGroupField({ field, ctx }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const error = ctx.errors[key];
  const stateKey = field.id as keyof InternalFormState;
  const value = (ctx.form[stateKey] as string) ?? "";
  const options = ctx.resolveOptions(field.optionsRef);
  return (
    <div id={`field-${key}`}>
      {field.label && <label className="block text-sm font-medium text-text-primary mb-2">{field.label}</label>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {options.map((opt) => (
          <label key={opt.value} className={`block p-4 rounded-xl border-2 text-center transition-all cursor-pointer ${value === opt.value ? "border-cta bg-orange-50" : "border-border bg-white hover:border-cta/50"}`}>
            <input
              data-field={field.id}
              type="radio"
              name={field.id}
              value={opt.value}
              checked={value === opt.value}
              onChange={(e) => { ctx.setField(stateKey, e.target.value); ctx.clearError(key); }}
              className="sr-only"
            />
            <span className="block text-sm font-bold text-text-primary">{opt.label}</span>
            {opt.description && <span className="block text-xs text-text-secondary mt-1">{opt.description}</span>}
          </label>
        ))}
      </div>
      <FieldError message={error} />
    </div>
  );
}

export function QtyStepperField({ field, ctx }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const stateKey = field.id as keyof InternalFormState;
  const raw = ctx.form[stateKey];
  const value = parseInt(String(raw ?? "")) || (typeof field.default === "number" ? field.default : 1);
  const min = field.min ?? 1;
  const max = field.max ?? 99;
  const setValue = (v: number) => {
    const clamped = Math.max(min, Math.min(max, v));
    ctx.setField(stateKey, String(clamped));
    ctx.clearError(key);
  };
  return (
    <div id={`field-${key}`}>
      <FieldLabel label={field.label} labelIcon={field.labelIcon} />
      <div className="flex items-center gap-3">
        <button type="button" name={`schema_qty_decrease_${field.id}`} onClick={() => setValue(value - 1)} disabled={value <= min} className="w-10 h-10 rounded-lg border border-border text-text-primary font-bold hover:border-cta/50 transition disabled:opacity-40 disabled:cursor-not-allowed">-</button>
        <span className="w-10 text-center font-bold text-text-primary">{value}</span>
        <button type="button" name={`schema_qty_increase_${field.id}`} onClick={() => setValue(value + 1)} disabled={value >= max} className="w-10 h-10 rounded-lg border border-border text-text-primary font-bold hover:border-cta/50 transition disabled:opacity-40 disabled:cursor-not-allowed">+</button>
      </div>
      <FieldError message={ctx.errors[key]} />
    </div>
  );
}
