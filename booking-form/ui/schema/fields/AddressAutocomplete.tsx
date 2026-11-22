"use client";

// ─── Address autocomplete (Photon / OpenStreetMap) ──────────────────────────
// Behaviour ported from the legacy BookingForm.tsx searchAddress logic.

import { useCallback, useEffect, useRef, useState } from "react";
import { FaMapMarkerAlt } from "react-icons/fa";
import type { FieldComponentProps } from "./common";
import { errorKeyFor, FieldError, inputClass } from "./common";
import type { InternalFormState } from "./common";

export type AddressSuggestion = { label: string; raw: Record<string, unknown> };

export function useAddressSearch() {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const search = useCallback((query: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.length < 3) { setSuggestions([]); setShowSuggestions(false); return; }
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5`);
        const data = await res.json();
        const results = (data.features || []).map((f: Record<string, unknown>) => {
          const p = f.properties as Record<string, string | undefined>;
          const parts = [p.name, p.housenumber && p.street ? `${p.housenumber} ${p.street}` : p.street, p.city || p.town || p.village, p.state, p.postcode, p.country].filter(Boolean);
          return { label: parts.join(", "), raw: p };
        });
        setSuggestions(results);
        setShowSuggestions(results.length > 0);
        console.log(`[SchemaForm] Address search returned ${results.length} results`);
      } catch (err) {
        console.error("[SchemaForm] Address search failed:", err);
        setSuggestions([]);
      }
    }, 300);
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return { suggestions, showSuggestions, setShowSuggestions, search, containerRef };
}

type AddressInputProps = {
  value: string;
  onChange: (value: string) => void;
  onSelect: (label: string) => void;
  hasError: boolean;
  placeholder?: string;
  dataField: string;
};

/** Reusable address input with Photon suggestions dropdown. */
export function AddressInput({ value, onChange, onSelect, hasError, placeholder, dataField }: AddressInputProps) {
  const { suggestions, showSuggestions, setShowSuggestions, search, containerRef } = useAddressSearch();
  return (
    <div className="relative" ref={containerRef}>
      <input
        data-field={dataField}
        type="text"
        value={value.trim() === "" ? "" : value}
        onChange={(e) => { onChange(e.target.value); search(e.target.value); }}
        onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
        className={inputClass(hasError)}
        placeholder={placeholder || "Start typing an address..."}
        autoComplete="off"
      />
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-border rounded-lg shadow-lg overflow-hidden">
          {suggestions.map((s, i) => (
            <button
              key={i}
              type="button"
              name={`schema_address_suggestion_${i}`}
              className="w-full text-left px-4 py-3 text-sm text-text-primary hover:bg-surface transition flex items-start gap-2 border-b border-border last:border-0"
              onClick={() => { onSelect(s.label); setShowSuggestions(false); console.log("[SchemaForm] Address selected:", s.label); }}
            >
              <FaMapMarkerAlt className="text-text-secondary mt-0.5 flex-shrink-0" /><span>{s.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Standalone address-autocomplete field type. */
export function AddressAutocompleteField({ field, ctx }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const error = ctx.errors[key];
  const stateKey = field.id as keyof InternalFormState;
  const value = (ctx.form[stateKey] as string) ?? "";
  return (
    <div id={`field-${key}`}>
      {field.label && <label className="block text-sm font-medium text-text-primary mb-1">{field.label}</label>}
      <AddressInput
        value={value}
        onChange={(v) => { ctx.setField(stateKey, v); ctx.clearError(key); }}
        onSelect={(label) => { ctx.setField(stateKey, label); ctx.clearError(key); }}
        hasError={!!error}
        placeholder={field.placeholder}
        dataField={field.id}
      />
      <FieldError message={error} />
    </div>
  );
}
