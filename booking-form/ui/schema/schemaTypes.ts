// ─── Schema-driven form document types ──────────────────────────────────────
// Mirrors the authoritative schema format defined in
// events-manager/form_schema.py (DEFAULT_BOOKING_SCHEMA).

export type SchemaRuleOp = "eq" | "neq" | "in" | "truthy" | "falsy" | "gte" | "lte";

export type SchemaRule =
  | { field: string; op: SchemaRuleOp; value?: unknown }
  | { all: SchemaRule[] }
  | { any: SchemaRule[] };

export type SchemaFieldType =
  | "text" | "email" | "tel" | "number" | "textarea" | "select"
  | "pill-group" | "card-group" | "checkbox" | "checkbox-card"
  | "qty-stepper" | "address-autocomplete"
  | "calendar-slots" | "task-sections" | "event-format" | "duration-cards"
  | "time-blocking" | "add-ons";

export type SchemaValidation = {
  required?: boolean;
  requiredWhen?: SchemaRule;
  min?: number;
  minItems?: number;
  message?: string;
  emptyMessage?: string;
  incompleteMessage?: string;
};

export type SchemaFieldLayout = {
  row?: string;
  cols?: number;
};

export type SchemaField = {
  id: string;
  type: SchemaFieldType;
  label?: string;
  labelIcon?: string;
  inputIcon?: string;
  placeholder?: string;
  placeholderOption?: string;
  placeholderRef?: string;
  description?: string;
  rows?: number;
  min?: number;
  max?: number;
  default?: unknown;
  optionsRef?: string;
  typesRef?: string;
  miscThemesRef?: string;
  modesRef?: string;
  bufferRef?: string;
  breakdownRef?: string;
  addOnsRef?: string;
  labelRef?: string;
  labelHtmlRef?: string;
  bufferLabel?: string;
  lockedHint?: string;
  breakdownIntroTemplate?: string;
  emptyHint?: string;
  maxItems?: number;
  grid?: { base?: number; sm?: number };
  helper?: string;
  helperTemplate?: string;
  errorKey?: string;
  layout?: SchemaFieldLayout;
  visibleWhen?: SchemaRule;
  validation?: SchemaValidation;
};

export type SchemaWidget = {
  type: string;
  title?: string;
  optionsRef?: string;
  showBasePricing?: boolean;
  basePricingTemplate?: string;
  basePricingSubTemplate?: string;
  text?: string;
};

export type SchemaStep = {
  id: string;
  title: string;
  /** Optional in-form heading override (e.g. "Duration *"); step indicator keeps title. */
  heading?: string;
  icon?: string;
  enabled: boolean;
  order: number;
  fields?: SchemaField[];
  widgets?: SchemaWidget[];
  trailingFields?: SchemaField[];
};

export type SchemaTravelZone = { label: string; pence: number; canInstantBook: boolean };

export type SchemaAddOn = {
  id: string;
  name: string;
  icon?: string;
  description?: string;
  pricePPPence?: number;
  priceFlatPence?: number;
  pricingType?: "per-person" | "flat";
  enabled?: boolean;
};

export type SchemaPricing = {
  pricePerPersonPence: number;
  minPlayers: number;
  minReservePence: number;
  miscBespokePence: number;
  bespokeSectionPence: number;
  travelZones: Record<string, SchemaTravelZone>;
  addOns: SchemaAddOn[];
};

export type SchemaOption = { value: string; label: string; description?: string };

export type SchemaTaskSectionType = {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
  pricePence: number;
  intro?: string;
};

export type SchemaDuration = {
  value: string;
  label: string;
  gameTime: string;
  total: string;
  minSections: number;
};

export type SchemaDurationBreakdownItem = {
  label: string;
  description: string;
  durationMinutes: number;
};

export type SchemaOptions = {
  groupTypes?: SchemaOption[];
  styles?: SchemaOption[];
  drinkStyles?: SchemaOption[];
  firstPlacePrizes?: SchemaOption[];
  miscThemes?: SchemaOption[];
  virtualPlatforms?: SchemaOption[];
  durations?: SchemaDuration[];
  durationBreakdown?: SchemaDurationBreakdownItem[];
  taskSectionTypes?: SchemaTaskSectionType[];
  whatsIncluded?: string[];
  timeBlockingModes?: SchemaOption[];
  bufferMinutes?: SchemaOption[];
  [key: string]: unknown;
};

export type SchemaMeta = {
  contactEmail?: string;
  publicEventPath?: string;
  showModeToggle?: boolean;
  showEventSelector?: boolean;
  modeToggle?: { privateLabel?: string; publicLabel?: string };
  introBanner?: { title?: string; body?: string };
  checkAvailability?: { title?: string; subtitle?: string; targetField?: string };
  submit?: {
    enquiryLabel?: string;
    checkoutLabelTemplate?: string;
    checkoutLabelNoTotal?: string;
    submittingEnquiry?: string;
    submittingCheckout?: string;
    secureNote?: string;
    enquiryNote?: string;
  };
  fallbackContact?: { text?: string; linkLabel?: string };
  navigation?: { backLabel?: string; nextLabel?: string };
  [key: string]: unknown;
};

export type SchemaTheme = {
  tokens?: Record<string, string>;
  customCss?: string;
};

export type FormSchemaDoc = {
  schemaVersion: number;
  formId: string;
  layout: "multi-step" | "single-page";
  meta: SchemaMeta;
  pricing: SchemaPricing;
  options: SchemaOptions;
  eventFormat?: "in-person" | "virtual" | "customer-choice";
  showPublicMeetingSpace?: boolean;
  durationMode?: "auto" | "manual";
  durationDescription?: string;
  messagePlaceholder?: string;
  steps: SchemaStep[];
  theme?: SchemaTheme;
};

export type FormSchemaResponse = {
  formId: string;
  version: number;
  schema: FormSchemaDoc;
};
