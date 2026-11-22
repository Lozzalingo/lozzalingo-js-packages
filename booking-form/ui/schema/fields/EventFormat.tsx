"use client";

// ─── event-format composite field ───────────────────────────────────────────
// Ported from the legacy BookingForm.tsx event-format block: customer choice
// toggle (when admin sets "customer-choice"), virtual platform picker, and
// in-person venue options with the "__public__" public meeting space
// sentinel plus address autocomplete.

import { FaMapMarkerAlt, FaVideo, FaLaptop, FaBuilding } from "react-icons/fa";
import type { VirtualPlatform } from "../../types";
import type { FieldComponentProps } from "./common";
import { AddressInput } from "./AddressAutocomplete";

export function EventFormatField({ ctx }: FieldComponentProps) {
  const {
    form, updateForm, errors, clearError,
    resolvedEventFormat, effectiveFormat, resolvedShowPublicMeetingSpace,
    customerFormatChoice, setCustomerFormatChoice, resolveOptions,
  } = ctx;
  const virtualPlatforms = resolveOptions("virtualPlatforms");

  return (
    <div id="field-event-format" className="space-y-3">
      {/* Customer choice toggle - only when admin sets "customer-choice" */}
      {resolvedEventFormat === "customer-choice" && (
        <div>
          <label className="block text-sm font-medium text-text-primary mb-2">How would you like to attend? *</label>
          <div className="grid grid-cols-2 gap-2">
            <label className={`flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition border text-center cursor-pointer ${customerFormatChoice === "in-person" ? "bg-cta text-white border-cta" : "bg-white text-text-secondary border-border hover:border-cta/50"}`}>
              <input data-field="customer-format" type="radio" name="customerFormat" value="in-person" checked={customerFormatChoice === "in-person"} onChange={() => { setCustomerFormatChoice("in-person"); updateForm({ virtualPlatform: "", venueAddress: " " }); clearError("virtual-platform"); clearError("venue-address"); }} className="sr-only" />
              <FaMapMarkerAlt className="text-sm" />In Person
            </label>
            <label className={`flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition border text-center cursor-pointer ${customerFormatChoice === "virtual" ? "bg-cta text-white border-cta" : "bg-white text-text-secondary border-border hover:border-cta/50"}`}>
              <input data-field="customer-format" type="radio" name="customerFormat" value="virtual" checked={customerFormatChoice === "virtual"} onChange={() => { setCustomerFormatChoice("virtual"); updateForm({ venueAddress: "", virtualPlatform: "" }); clearError("virtual-platform"); clearError("venue-address"); }} className="sr-only" />
              <FaVideo className="text-sm" />Virtual
            </label>
          </div>
        </div>
      )}
      {/* Virtual: platform picker */}
      {effectiveFormat === "virtual" && (
        <div id="field-virtual-platform">
          {resolvedEventFormat !== "customer-choice" && (
            <div className="flex items-center gap-2 mb-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <FaVideo className="text-blue-600 flex-shrink-0" />
              <span className="text-sm font-medium text-blue-800">This is a virtual event</span>
            </div>
          )}
          <label className="block text-sm font-medium text-text-primary mb-2">Which platform will you be using? *</label>
          <div className={`grid grid-cols-2 gap-2 ${errors["virtual-platform"] ? "ring-2 ring-red-200 rounded-lg" : ""}`}>
            {virtualPlatforms.map((vp) => (
              <label key={vp.value} className={`flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition border text-center cursor-pointer ${form.virtualPlatform === vp.value ? "bg-cta text-white border-cta" : "bg-white text-text-secondary border-border hover:border-cta/50"}`}>
                <input data-field="virtual-platform" type="radio" name="virtualPlatform" value={vp.value} checked={form.virtualPlatform === vp.value} onChange={(e) => { updateForm({ virtualPlatform: e.target.value as VirtualPlatform }); clearError("virtual-platform"); }} className="sr-only" />
                <FaLaptop className="text-sm" />{vp.label}
              </label>
            ))}
          </div>
          {errors["virtual-platform"] && <p className="text-sm text-red-600 mt-1">{errors["virtual-platform"]}</p>}
        </div>
      )}
      {/* In-person: venue options */}
      {effectiveFormat === "in-person" && (
        <div id="field-venue-address">
          <label className="block text-sm font-medium text-text-primary mb-2">{resolvedShowPublicMeetingSpace ? "Where will you be meeting? *" : "Venue Address *"}</label>
          {/* Two-option picker: only when public meeting space is enabled */}
          {resolvedShowPublicMeetingSpace && (
            <div className={`grid grid-cols-2 gap-2 ${errors["venue-address"] ? "ring-2 ring-red-200 rounded-lg" : ""}`}>
              <label className={`flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition border text-center cursor-pointer ${form.venueAddress !== "__public__" ? "bg-cta text-white border-cta" : "bg-white text-text-secondary border-border hover:border-cta/50"}`}>
                <input data-field="venue-type" type="radio" name="venueType" checked={form.venueAddress !== "__public__"} onChange={() => { updateForm({ venueAddress: " " }); clearError("venue-address"); }} className="sr-only" />
                <FaBuilding className="text-sm" />Our Own Venue
              </label>
              <label className={`flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition border text-center cursor-pointer ${form.venueAddress === "__public__" ? "bg-cta text-white border-cta" : "bg-white text-text-secondary border-border hover:border-cta/50"}`}>
                <input data-field="venue-type" type="radio" name="venueType" checked={form.venueAddress === "__public__"} onChange={() => { updateForm({ venueAddress: "__public__" }); clearError("venue-address"); }} className="sr-only" />
                <FaMapMarkerAlt className="text-sm" />Public Meeting Space
              </label>
            </div>
          )}
          {/* Address input: show when "Our Own Venue" is selected, or always when no public option */}
          {(form.venueAddress !== "__public__" && (resolvedShowPublicMeetingSpace ? form.venueAddress !== "" : true)) && (
            <div className={resolvedShowPublicMeetingSpace ? "mt-3 animate-fade-in" : ""}>
              {resolvedShowPublicMeetingSpace && <label className="block text-sm font-medium text-text-primary mb-1"><FaMapMarkerAlt className="inline mr-1 text-text-secondary" />Venue Address *</label>}
              <AddressInput
                value={form.venueAddress}
                onChange={(v) => { updateForm({ venueAddress: v }); clearError("venue-address"); }}
                onSelect={(label) => { updateForm({ venueAddress: label }); clearError("venue-address"); }}
                hasError={!!errors["venue-address"]}
                dataField="venue-address"
              />
            </div>
          )}
          {errors["venue-address"] && <p className="text-sm text-red-600 mt-1">{errors["venue-address"]}</p>}
        </div>
      )}
    </div>
  );
}
