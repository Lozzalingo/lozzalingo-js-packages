// ─── buildBookingPayload ────────────────────────────────────────────────────
// Produces EXACTLY the legacy BookingPayload shape that BookingForm.tsx
// builds in handleSubmit. Byte-for-byte identical keys and encodings:
// - customerName joined "first last" and trimmed
// - groupType "other" encoded as "other: detail"
// - taskSections JSON.stringify'd
// - venueAddress "__public__" sentinel becomes "Public Meeting Space"
// - bufferHours only included when timeBlocking is "buffer"
// - selectedAddOns flattened to an array of selected ids

import type { BookingPayload, TaskSection, NormalizedProduct } from "../types";

export type SchemaFormState = {
  firstName: string;
  lastName: string;
  companyName: string;
  email: string;
  phone: string;
  groupSize: string;
  groupType: string;
  otherGroupType: string;
  style: string;
  drinkStyle: string;
  firstPlacePrize: string;
  duration: string;
  timeBlocking: string;
  bufferHours: string;
  wantsMedals: boolean;
  wantsPhotoPrints: boolean;
  eventDate: string;
  eventTime: string;
  slotStartTime: string;
  slotEndTime: string;
  message: string;
  virtualPlatform: string;
  venueAddress: string;
};

export type SubmitMapperHelpers = {
  selectedProduct?: NormalizedProduct;
  taskSections: TaskSection[];
  selectedAddOns: Record<string, boolean>;
  priceInPence: number;
  travelChargePence: number;
  effectiveFormat: "in-person" | "virtual";
  getImageUrl: (filename?: string | null) => string;
};

export type SchemaBookingPayload = BookingPayload & { selectedAddOns: string[] };

export function buildBookingPayload(
  form: SchemaFormState,
  helpers: SubmitMapperHelpers
): SchemaBookingPayload {
  const { selectedProduct, taskSections, selectedAddOns, priceInPence, travelChargePence, effectiveFormat, getImageUrl } = helpers;
  const groupSizeNum = parseInt(form.groupSize) || 0;
  const customerName = `${form.firstName} ${form.lastName}`.trim();
  const locationSection = taskSections.find((s) => s.type === "location");

  return {
    eventTitle: selectedProduct?.name || "Booking",
    imageUrl: getImageUrl(selectedProduct?.coverImage) || undefined,
    customerEmail: form.email,
    customerName,
    customerPhone: form.phone,
    companyName: form.companyName || undefined,
    groupSize: groupSizeNum,
    eventDate: form.eventDate || undefined,
    priceInPence,
    message: form.message || undefined,
    productSlug: selectedProduct?.slug,
    groupType: form.groupType === "other" ? `other: ${form.otherGroupType}` : form.groupType,
    style: form.style,
    drinkStyle: form.drinkStyle,
    firstPlacePrize: form.firstPlacePrize,
    taskSections: JSON.stringify(taskSections),
    duration: form.duration,
    eventTime: form.eventTime || undefined,
    slotStartTime: form.slotStartTime || undefined,
    slotEndTime: form.slotEndTime || undefined,
    wantsMedals: form.wantsMedals,
    wantsPhotoPrints: form.wantsPhotoPrints,
    selectedAddOns: Object.entries(selectedAddOns).filter(([, v]) => v).map(([k]) => k),
    timeBlocking: form.timeBlocking || undefined,
    bufferHours: form.timeBlocking === "buffer" ? form.bufferHours : undefined,
    travelChargePence,
    locationSlug: locationSection?.locationSlug || undefined,
    eventFormat: effectiveFormat,
    virtualPlatform: form.virtualPlatform || undefined,
    venueAddress: form.venueAddress === "__public__" ? "Public Meeting Space" : (form.venueAddress?.trim() || undefined),
  };
}
