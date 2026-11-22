// ─── Field registry ─────────────────────────────────────────────────────────
// Maps schema field types to React components. Composite types reuse the
// behaviour extracted from the legacy BookingForm.tsx monolith; options and
// copy come from the schema.

import type { SchemaFieldType } from "../schemaTypes";
import type { FieldComponentProps } from "./common";
import {
  TextField, NumberField, TextareaField, SelectField, PillGroupField,
  CheckboxField, CheckboxCardField, CardGroupField, QtyStepperField,
} from "./SimpleFields";
import { AddressAutocompleteField } from "./AddressAutocomplete";
import { CalendarSlotsField } from "./CalendarSlots";
import { TaskSectionsField } from "./TaskSections";
import { EventFormatField } from "./EventFormat";
import { DurationCardsField } from "./DurationCards";
import { TimeBlockingField } from "./TimeBlocking";
import { AddOnsField } from "./AddOns";

export const fieldRegistry: Record<SchemaFieldType, React.ComponentType<FieldComponentProps>> = {
  "text": TextField,
  "email": TextField,
  "tel": TextField,
  "number": NumberField,
  "textarea": TextareaField,
  "select": SelectField,
  "pill-group": PillGroupField,
  "card-group": CardGroupField,
  "checkbox": CheckboxField,
  "checkbox-card": CheckboxCardField,
  "qty-stepper": QtyStepperField,
  "address-autocomplete": AddressAutocompleteField,
  "calendar-slots": CalendarSlotsField,
  "task-sections": TaskSectionsField,
  "event-format": EventFormatField,
  "duration-cards": DurationCardsField,
  "time-blocking": TimeBlockingField,
  "add-ons": AddOnsField,
};
