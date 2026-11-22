// ─── schemaToConfig ─────────────────────────────────────────────────────────
// Translates a FormSchemaDoc back into the legacy BookingConfig shape so the
// SchemaForm can reuse the existing pricing helpers (calculateTotal etc.)
// and guarantee identical pricing maths to the legacy BookingForm.

import type { BookingConfig, BookingAddOn, BookingFormSection, TaskSectionTypeConfig } from "../types";
import { DEFAULT_BOOKING_CONFIG } from "../defaults";
import type { FormSchemaDoc, SchemaAddOn, SchemaTaskSectionType } from "./schemaTypes";

function toAddOn(a: SchemaAddOn): BookingAddOn {
  return {
    id: a.id,
    name: a.name,
    icon: a.icon || "FaPlus",
    description: a.description || "",
    pricePP: a.pricePPPence ?? 0,
    priceFlat: a.priceFlatPence,
    pricingType: a.pricingType || "per-person",
    enabled: a.enabled !== false,
  };
}

function toTaskSectionType(t: SchemaTaskSectionType): TaskSectionTypeConfig {
  return {
    id: t.id,
    label: t.label,
    description: t.description,
    enabled: t.enabled !== false,
    // Legacy config stores the surcharge as pounds string
    pricePounds: ((t.pricePence || 0) / 100).toFixed(2),
  };
}

export function schemaToConfig(schema: FormSchemaDoc): BookingConfig {
  const pricing = schema.pricing || ({} as FormSchemaDoc["pricing"]);
  const options = schema.options || {};
  const addOns = (pricing.addOns || []).map(toAddOn);
  const medals = addOns.find((a) => a.id === "medals");
  const photoPrints = addOns.find((a) => a.id === "photo-prints");

  const bookingSections: BookingFormSection[] = (schema.steps || []).map((step) => ({
    id: step.id,
    title: step.title,
    icon: step.icon || "",
    enabled: step.enabled !== false,
    order: step.order,
  }));

  return {
    pricePerPerson: pricing.pricePerPersonPence ?? DEFAULT_BOOKING_CONFIG.pricePerPerson,
    minPlayers: pricing.minPlayers ?? DEFAULT_BOOKING_CONFIG.minPlayers,
    minReserve: pricing.minReservePence ?? DEFAULT_BOOKING_CONFIG.minReserve,
    miscBespokePrice: pricing.miscBespokePence ?? DEFAULT_BOOKING_CONFIG.miscBespokePrice,
    bespokeSectonPrice: pricing.bespokeSectionPence ?? DEFAULT_BOOKING_CONFIG.bespokeSectonPrice,
    medalsPricePP: medals?.pricePP ?? DEFAULT_BOOKING_CONFIG.medalsPricePP,
    photoPrintsPricePP: photoPrints?.pricePP ?? DEFAULT_BOOKING_CONFIG.photoPrintsPricePP,
    travelCharges: pricing.travelZones || DEFAULT_BOOKING_CONFIG.travelCharges,
    durations: options.durations || DEFAULT_BOOKING_CONFIG.durations,
    durationMode: schema.durationMode || "auto",
    durationDescription: schema.durationDescription,
    durationBreakdown: options.durationBreakdown || DEFAULT_BOOKING_CONFIG.durationBreakdown,
    groupTypes: options.groupTypes || DEFAULT_BOOKING_CONFIG.groupTypes,
    styles: options.styles || DEFAULT_BOOKING_CONFIG.styles,
    drinkStyles: options.drinkStyles || DEFAULT_BOOKING_CONFIG.drinkStyles,
    firstPlacePrizes: options.firstPlacePrizes || DEFAULT_BOOKING_CONFIG.firstPlacePrizes,
    miscThemes: options.miscThemes || DEFAULT_BOOKING_CONFIG.miscThemes,
    whatsIncluded: options.whatsIncluded || DEFAULT_BOOKING_CONFIG.whatsIncluded,
    bookingSections,
    addOns,
    taskSectionTypes: (options.taskSectionTypes || []).map(toTaskSectionType),
    eventFormat: schema.eventFormat || "in-person",
    showPublicMeetingSpace: schema.showPublicMeetingSpace !== false,
    virtualPlatforms: (options.virtualPlatforms || DEFAULT_BOOKING_CONFIG.virtualPlatforms) as BookingConfig["virtualPlatforms"],
    messagePlaceholder: schema.messagePlaceholder,
    formLayout: schema.layout === "single-page" ? "single-page" : "multi-step",
  };
}
