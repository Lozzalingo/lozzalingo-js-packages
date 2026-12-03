"use client";

// ─── Shared field infrastructure for the SchemaForm renderer ────────────────

import {
  FaCalendarAlt, FaUsers, FaLock, FaCheck,
  FaEnvelope, FaPhone, FaBuilding, FaUser, FaTheaterMasks,
  FaClock, FaMedal, FaCamera, FaStar, FaMapMarkerAlt, FaPuzzlePiece,
  FaPlus, FaTimes, FaInfoCircle, FaArrowDown, FaVideo, FaLaptop,
} from "react-icons/fa";
import type {
  BookingConfig, TaskSection, TaskSectionTypeConfig,
  NormalizedProduct, NormalizedLocation, CalEvent, EventFormat,
} from "../../types";
import type { FormSchemaDoc, SchemaField, SchemaOption } from "../schemaTypes";
import type { SchemaFormState } from "../submitMapper";

export type IconComponent = React.ComponentType<{ className?: string }>;

/** Named icon registry so schemas can reference icons by string. */
export const ICONS: Record<string, IconComponent> = {
  FaCalendarAlt, FaUsers, FaLock, FaCheck,
  FaEnvelope, FaPhone, FaBuilding, FaUser, FaTheaterMasks,
  FaClock, FaMedal, FaCamera, FaStar, FaMapMarkerAlt, FaPuzzlePiece,
  FaPlus, FaTimes, FaInfoCircle, FaArrowDown, FaVideo, FaLaptop,
};

export function getIcon(name?: string): IconComponent | null {
  if (!name) return null;
  return ICONS[name] || null;
}

export type InternalFormState = SchemaFormState & { productId: string };

export type SchemaFormCtx = {
  schema: FormSchemaDoc;
  config: BookingConfig;
  form: InternalFormState;
  setField: (key: keyof InternalFormState, value: unknown) => void;
  updateForm: (patch: Partial<InternalFormState>) => void;
  errors: Record<string, string>;
  clearError: (key: string) => void;
  resolveOptions: (ref?: string) => SchemaOption[];
  renderTemplate: (tpl: string, extraVars?: Record<string, string | number>) => string;

  products: NormalizedProduct[];
  selectedProduct: NormalizedProduct | undefined;
  /** True when the selected product is a virtual event (name/slug contains "virtual") */
  isVirtualProduct: boolean;
  /** True when the selected product is an office hunt (name/slug contains "office") */
  isOfficeProduct: boolean;
  loadingProducts: boolean;
  locations: NormalizedLocation[];

  taskSections: TaskSection[];
  setTaskSections: React.Dispatch<React.SetStateAction<TaskSection[]>>;
  selectedAddOns: Record<string, boolean>;
  setSelectedAddOns: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  customerFormatChoice: "in-person" | "virtual";
  setCustomerFormatChoice: (v: "in-person" | "virtual") => void;

  pricing: { pricePerPerson: number; minPlayers: number; minReserve: number };
  effectiveFormat: "in-person" | "virtual";
  resolvedEventFormat: EventFormat;
  resolvedShowPublicMeetingSpace: boolean;
  canInstantBook: boolean;
  activeTaskSectionTypes: TaskSectionTypeConfig[];
  durationMode: "auto" | "manual";
  sectionCount: number;

  calEvents: CalEvent[];
  durationMinutes: number;
  calendarApiBaseUrl?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  SharedCalendar: React.ComponentType<any> | null;
  handleDateSelect: (date: string) => void;
  handleTimeSlotSelect: (date: string, startTime: string, endTime: string, label: string) => void;
};

export type FieldComponentProps = {
  field: SchemaField;
  ctx: SchemaFormCtx;
  /** When fields share an errorKey in a row, only the last one renders the message. */
  suppressError?: boolean;
};

/** The key used in the errors map (and the scroll target id `field-${key}`). */
export function errorKeyFor(field: SchemaField): string {
  return field.errorKey || field.id;
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-red-600 mt-1">{message}</p>;
}

export const inputClass = (hasError: boolean) =>
  `w-full px-4 py-3 rounded-lg border ${hasError ? "border-red-500 ring-2 ring-red-200" : "border-border"} focus:ring-2 focus:ring-cta focus:border-cta transition`;
