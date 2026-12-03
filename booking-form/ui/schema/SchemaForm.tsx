"use client";

// ─── SchemaForm ─────────────────────────────────────────────────────────────
// Generic schema-driven form renderer. Renders the multi-step booking form
// chrome (visually matching the legacy BookingForm.tsx) from a FormSchemaDoc
// served by the Events Manager. Field rendering is delegated to the
// fieldRegistry; pricing display reuses calculateTotal via schemaToConfig so
// the maths is identical to the legacy form. Submission produces the exact
// legacy BookingPayload via buildBookingPayload.
//
// Console log prefix: [SchemaForm]

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { FaCalendarAlt, FaCheck, FaLock, FaArrowDown } from "react-icons/fa";
import type {
  BookingFormApi, NormalizedProduct, NormalizedLocation, CalEvent, EventFormat,
} from "../types";
import { formatPence, calculateTotal, getTaskSectionPricePence } from "../pricing";
import type { FormSchemaDoc, SchemaField, SchemaStep, SchemaWidget } from "./schemaTypes";
import { ruleMatches, type RuleValues } from "./rules";
import { useFormSchema } from "./useFormSchema";
import { schemaToConfig } from "./schemaToConfig";
import { buildBookingPayload } from "./submitMapper";
import SchemaTheme from "./theme";
import { fieldRegistry } from "./fields/registry";
import { errorKeyFor, getIcon, type InternalFormState, type SchemaFormCtx } from "./fields/common";
import { taskSectionsComplete } from "./fields/TaskSections";

export type SchemaFormProps = {
  /** Same BookingFormApi adapter the legacy form uses. */
  api: BookingFormApi;
  /** Base URL of the Events Manager proxy (default "/em"). */
  apiBaseUrl?: string;
  getImageUrl?: (filename?: string | null) => string;
  contactEmail?: string;
  calendarApiBaseUrl?: string;
  preselectedProductSlug?: string;
  preselectedLocationSlug?: string;
  /** Pre-fetched schema document (e.g. from useFormSchema in the site wrapper). */
  schema?: FormSchemaDoc | null;
};

const EMPTY_FORM: InternalFormState = {
  firstName: "", lastName: "", companyName: "", email: "", phone: "",
  groupSize: "", productId: "", groupType: "", otherGroupType: "", style: "",
  drinkStyle: "", firstPlacePrize: "",
  duration: "2", timeBlocking: "", bufferHours: "60",
  wantsMedals: false, wantsPhotoPrints: false,
  eventDate: "", eventTime: "", slotStartTime: "", slotEndTime: "", message: "",
  virtualPlatform: "", venueAddress: " ",
};

export default function SchemaForm({
  api,
  apiBaseUrl = "/em",
  getImageUrl = () => "",
  contactEmail = "info@example.com",
  calendarApiBaseUrl,
  preselectedProductSlug,
  preselectedLocationSlug,
  schema: schemaProp,
}: SchemaFormProps) {
  const router = useRouter();

  // ─── Schema loading (skipped when the caller passes one in) ───────────────
  const fetched = useFormSchema(apiBaseUrl, { enabled: !schemaProp });
  const schema = schemaProp || fetched.schema;

  // ─── Form state ───────────────────────────────────────────────────────────
  const [form, setForm] = useState<InternalFormState>(EMPTY_FORM);
  const [taskSections, setTaskSections] = useState<SchemaFormCtx["taskSections"]>([]);
  const [selectedAddOns, setSelectedAddOns] = useState<Record<string, boolean>>({});
  const [customerFormatChoice, setCustomerFormatChoice] = useState<"in-person" | "virtual">("in-person");
  const [products, setProducts] = useState<NormalizedProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [locations, setLocations] = useState<NormalizedLocation[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitMessage, setSubmitMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [calendarEvents, setCalendarEvents] = useState<CalEvent[]>([]);
  const [blockedCalendarEvents, setBlockedCalendarEvents] = useState<CalEvent[]>([]);
  const formRef = useRef<HTMLDivElement>(null);

  // SharedCalendar - dynamically imported to avoid a hard dep on @lozzalingo/calendar
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [SharedCalendar, setSharedCalendar] = useState<React.ComponentType<any> | null>(null);
  useEffect(() => {
    // @ts-ignore - calendar package may not be available in all consuming apps
    import("@lozzalingo/calendar/ui/SharedCalendar")
      .then((mod) => setSharedCalendar(() => mod.default))
      .catch(() => console.warn("[SchemaForm] SharedCalendar not available - calendar field will not render"));
  }, []);

  // ─── Data loading ─────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log("[SchemaForm] Fetching products and locations");
        const [prods, locs] = await Promise.all([api.fetchProducts(), api.fetchLocations()]);
        setProducts(prods);
        if (preselectedProductSlug) {
          const f = prods.find((p) => p.slug === preselectedProductSlug);
          if (f) setForm((prev) => ({ ...prev, productId: f.id }));
        }
        setLocations(locs);
        if (preselectedLocationSlug && locs.some((l) => l.slug === preselectedLocationSlug)) {
          console.log(`[SchemaForm] Pre-selecting location: ${preselectedLocationSlug}`);
          setTaskSections([{ type: "location", locationSlug: preselectedLocationSlug }]);
        }
      } catch (err) { console.error("[SchemaForm] Failed to load data:", err); }
      finally { setLoadingProducts(false); }
    };
    fetchData();
  }, [preselectedProductSlug, preselectedLocationSlug]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (api.fetchCalendarBookings) {
      api.fetchCalendarBookings()
        .then((events) => { setCalendarEvents(events); console.log(`[SchemaForm] Loaded ${events.length} calendar events`); })
        .catch((err) => console.error("[SchemaForm] Failed to fetch calendar events:", err));
    }
    if (api.fetchBlockedEvents) {
      api.fetchBlockedEvents()
        .then((events) => { setBlockedCalendarEvents(events); console.log(`[SchemaForm] Loaded ${events.length} blocked events`); })
        .catch((err) => console.error("[SchemaForm] Failed to fetch blocked events:", err));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Derived config and pricing ───────────────────────────────────────────
  const config = useMemo(() => (schema ? schemaToConfig(schema) : null), [schema]);
  const selectedProduct = products.find((p) => p.id === form.productId);
  const groupSizeNum = parseInt(form.groupSize) || 0;
  const isVirtualProduct = !!(selectedProduct?.name?.toLowerCase().includes("virtual") || selectedProduct?.slug?.includes("virtual"));
  const isOfficeProduct = !!(selectedProduct?.name?.toLowerCase().includes("office") || selectedProduct?.slug?.includes("office"));

  const resolvedEventFormat: EventFormat = schema?.eventFormat || "in-person";
  const resolvedShowPublicMeetingSpace = schema?.showPublicMeetingSpace !== false;
  const effectiveFormat: "in-person" | "virtual" =
    resolvedEventFormat === "customer-choice" ? customerFormatChoice : (resolvedEventFormat === "virtual" ? "virtual" : "in-person");

  // Reset event format fields when product changes; auto-set format for virtual/office products
  useEffect(() => {
    if (!selectedProduct) return;
    const nameL = selectedProduct.name?.toLowerCase() || "";
    const slugL = selectedProduct.slug?.toLowerCase() || "";
    if (nameL.includes("virtual") || slugL.includes("virtual")) {
      setCustomerFormatChoice("virtual");
      setForm((prev) => ({ ...prev, virtualPlatform: "", venueAddress: "" }));
    } else {
      setCustomerFormatChoice("in-person");
      setForm((prev) => ({ ...prev, virtualPlatform: "", venueAddress: " " }));
    }
    setTaskSections([]);
  }, [selectedProduct?.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  // Travel charge from the location task section (legacy behaviour)
  const locationSection = taskSections.find((s) => s.type === "location");
  const isCustomRoute = locationSection?.locationSlug === "custom-route";
  const selectedLocation = locationSection && !isCustomRoute ? locations.find((l) => l.slug === locationSection.locationSlug) : null;
  const locationTravelZone = isCustomRoute ? "custom" : (selectedLocation?.travelZone || (() => {
    if (!selectedLocation) return "london";
    if (selectedLocation.region === "London") return "london";
    if (selectedLocation.country === "UK" || selectedLocation.region === "UK") return "medium";
    if (selectedLocation.country && selectedLocation.country !== "UK") return "international";
    return "london";
  })());
  const travelChargeInfo = isCustomRoute
    ? { label: "Custom location", pence: 0, canInstantBook: false }
    : (config?.travelCharges[locationTravelZone] || config?.travelCharges.london || { label: "London", pence: 0, canInstantBook: true });
  const travelChargePence = travelChargeInfo.pence;
  const canInstantBook = travelChargeInfo.canInstantBook;

  const activeTaskSectionTypes = config?.taskSectionTypes || [];
  const totalPence = config && groupSizeNum > 0
    ? calculateTotal(groupSizeNum, taskSections, form.wantsMedals, form.wantsPhotoPrints, travelChargePence, config, activeTaskSectionTypes, undefined, selectedAddOns)
    : 0;
  const durationMinutes = form.duration ? parseFloat(form.duration) * 60 : 0;
  const sectionCount = taskSections.length;
  const durationMode = (schema?.durationMode || "auto") as "auto" | "manual";
  const durations = config?.durations || [];

  // Auto duration reset (legacy behaviour)
  useEffect(() => {
    if (durationMode === "auto" && form.duration) {
      const dur = durations.find((d) => d.value === form.duration);
      if (dur && sectionCount < dur.minSections) setForm((prev) => ({ ...prev, duration: "" }));
    }
  }, [sectionCount, form.duration, durations, durationMode]);

  // Calendar events with preview (legacy behaviour)
  const calEvents = useMemo<CalEvent[]>(() => {
    const events = [...calendarEvents, ...blockedCalendarEvents];
    if (form.slotStartTime && form.slotEndTime && form.eventDate) {
      events.push({
        id: "selected-slot-preview",
        title: "Your Booking",
        subtitle: selectedProduct?.name || undefined,
        startTime: form.slotStartTime,
        endTime: form.slotEndTime,
        type: "selected",
      });
    }
    return events;
  }, [calendarEvents, blockedCalendarEvents, form.slotStartTime, form.slotEndTime, form.eventDate, selectedProduct?.name]);

  // ─── Helpers ──────────────────────────────────────────────────────────────
  const pricing = useMemo(() => ({
    pricePerPerson: config?.pricePerPerson ?? 0,
    minPlayers: config?.minPlayers ?? 0,
    minReserve: config?.minReserve ?? 0,
  }), [config]);

  const clearError = useCallback((key: string) => {
    setFormErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const setField = useCallback((key: keyof InternalFormState, value: unknown) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const updateForm = useCallback((patch: Partial<InternalFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  }, []);

  const renderTemplate = useCallback((tpl: string, extraVars?: Record<string, string | number>) => {
    const vars: Record<string, string> = {
      pricePerPerson: formatPence(pricing.pricePerPerson),
      minReserve: formatPence(pricing.minReserve),
      minPlayers: String(pricing.minPlayers),
      total: formatPence(totalPence),
    };
    for (const [k, v] of Object.entries(extraVars || {})) vars[k] = String(v);
    return tpl.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? vars[name] : match));
  }, [pricing, totalPence]);

  const resolveOptions = useCallback((ref?: string) => {
    if (!ref || !schema) return [];
    const source = ref.startsWith("pricing.")
      ? (schema.pricing as unknown as Record<string, unknown>)[ref.slice("pricing.".length)]
      : (schema.options as Record<string, unknown>)[ref];
    return Array.isArray(source) ? source : [];
  }, [schema]);

  const handleDateSelect = useCallback((date: string) => {
    setForm((prev) => ({ ...prev, eventDate: date }));
    clearError("date-time");
  }, [clearError]);

  const handleTimeSlotSelect = useCallback((date: string, startTime: string, endTime: string, label: string) => {
    setForm((prev) => ({ ...prev, eventDate: date, eventTime: label, slotStartTime: startTime, slotEndTime: endTime }));
    clearError("date-time");
  }, [clearError]);

  const scrollToFirstError = (errors: Record<string, string>) => {
    const firstKey = Object.keys(errors)[0];
    if (!firstKey) return;
    const el = document.getElementById(`field-${firstKey}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      const focusable = el.querySelector<HTMLElement>("input, select, textarea");
      if (focusable) setTimeout(() => focusable.focus(), 400);
    }
  };

  // ─── Rule values and validation ───────────────────────────────────────────
  const ruleValues: RuleValues = useMemo(() => ({
    ...form,
    taskSections,
    selectedAddOns: Object.entries(selectedAddOns).filter(([, v]) => v).map(([k]) => k),
    "date-time": form.eventDate,
    __canInstantBook: canInstantBook,
  }), [form, taskSections, selectedAddOns, canInstantBook]);

  const isFieldVisible = (field: SchemaField): boolean =>
    !field.visibleWhen || ruleMatches(field.visibleWhen, ruleValues);

  const fieldValue = (field: SchemaField): unknown => {
    if (field.type === "task-sections") return taskSections;
    if (field.type === "add-ons") return selectedAddOns;
    if (field.type === "calendar-slots") return form.eventDate;
    return form[field.id as keyof InternalFormState];
  };

  const isFieldRequired = (field: SchemaField): boolean => {
    const v = field.validation;
    if (!v) return false;
    if (v.requiredWhen !== undefined) return ruleMatches(v.requiredWhen, ruleValues);
    return Boolean(v.required);
  };

  const validateField = (field: SchemaField, errors: Record<string, string>) => {
    if (!isFieldVisible(field)) return;
    const v = field.validation;
    const key = errorKeyFor(field);
    const message = v?.message || `Please complete ${field.label || field.id}.`;

    if (field.type === "task-sections") {
      const minItems = v?.minItems ?? 0;
      if (taskSections.length < minItems) errors[key] = v?.emptyMessage || message;
      else if (!taskSectionsComplete(taskSections)) errors[key] = v?.incompleteMessage || message;
      return;
    }
    if (field.type === "calendar-slots") {
      if (isFieldRequired(field) && (!form.eventDate || !form.eventTime)) errors[key] = message;
      return;
    }
    if (field.type === "event-format") {
      // Mirrors the legacy event-format validation exactly
      if (effectiveFormat === "virtual" && !form.virtualPlatform) errors["virtual-platform"] = "Please choose a platform.";
      if (effectiveFormat === "in-person") {
        if (resolvedShowPublicMeetingSpace) {
          if (!form.venueAddress || form.venueAddress === "") errors["venue-address"] = "Please choose a venue option.";
          else if (form.venueAddress !== "__public__" && !form.venueAddress.trim()) errors["venue-address"] = "Please enter your venue address.";
        } else if (!form.venueAddress?.trim()) {
          errors["venue-address"] = "Please enter your venue address.";
        }
      }
      return;
    }
    if (!v) return;
    const value = fieldValue(field);
    if (isFieldRequired(field)) {
      const empty = value === null || value === undefined || value === "" || value === false
        || (Array.isArray(value) && value.length === 0);
      if (empty) { if (!errors[key]) errors[key] = message; return; }
    }
    if (v.min !== undefined && value !== null && value !== undefined && value !== "") {
      const num = Number(value);
      if (Number.isNaN(num) || num < v.min) { if (!errors[key]) errors[key] = message; }
    }
  };

  const enabledSteps = useMemo<SchemaStep[]>(() => {
    if (!schema) return [];
    return [...schema.steps].filter((s) => s.enabled !== false).sort((a, b) => a.order - b.order);
  }, [schema]);
  const totalSteps = enabledSteps.length;
  const isMultiStep = schema?.layout !== "single-page";

  const stepFields = (step: SchemaStep): SchemaField[] =>
    [...(step.fields || []), ...(step.trailingFields || [])];

  const validateStep = (step: SchemaStep): Record<string, string> => {
    const errors: Record<string, string> = {};
    for (const field of stepFields(step)) validateField(field, errors);
    return errors;
  };

  const validateAll = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    for (const step of enabledSteps) {
      for (const field of stepFields(step)) validateField(field, errors);
    }
    return errors;
  };

  // ─── Navigation ───────────────────────────────────────────────────────────
  const handleNextStep = () => {
    const step = enabledSteps[currentStep];
    if (step) {
      const errors = validateStep(step);
      if (Object.keys(errors).length > 0) {
        console.log(`[SchemaForm] Step validation failed for "${step.id}":`, Object.keys(errors));
        setFormErrors(errors);
        scrollToFirstError(errors);
        return;
      }
      setFormErrors({});
    }
    if (currentStep < totalSteps - 1) {
      setCurrentStep(currentStep + 1);
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      console.log(`[SchemaForm] Step ${currentStep + 1} -> ${currentStep + 2} of ${totalSteps}`);
    }
  };
  const handlePrevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // ─── Submission ───────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSubmitting(true); setSubmitMessage(null);
    try {
      const errors = validateAll();
      if (Object.keys(errors).length > 0) {
        console.log("[SchemaForm] Validation failed:", Object.keys(errors));
        setFormErrors(errors);
        scrollToFirstError(errors);
        setSubmitting(false);
        return;
      }
      setFormErrors({});
      const priceInPence = config
        ? calculateTotal(groupSizeNum, taskSections, form.wantsMedals, form.wantsPhotoPrints, travelChargePence, config, activeTaskSectionTypes, undefined, selectedAddOns)
        : 0;
      const payload = buildBookingPayload(form, {
        selectedProduct,
        taskSections,
        selectedAddOns,
        priceInPence,
        travelChargePence,
        effectiveFormat,
        getImageUrl,
      });

      if (!canInstantBook) {
        console.log("[SchemaForm] Submitting enquiry:", payload);
        const result = await api.submitEnquiry({ ...payload, status: "ENQUIRY" });
        if (result.success) { setSubmitMessage({ type: "success", text: result.message || "Enquiry submitted! We will be in touch shortly." }); }
        else { setSubmitMessage({ type: "error", text: result.message || "Something went wrong." }); }
      } else {
        console.log("[SchemaForm] Submitting checkout:", { product: selectedProduct?.name, groupSize: groupSizeNum, total: priceInPence });
        const result = await api.submitCheckout(payload);
        if (result.url) { window.location.href = result.url; return; }
        else { setSubmitMessage({ type: "error", text: result.error || "Something went wrong." }); }
      }
    } catch (err: unknown) {
      console.error("[SchemaForm] Network error:", err);
      setSubmitMessage({ type: "error", text: `Could not reach our server. Email us at ${contactEmail}.` });
    }
    finally { setSubmitting(false); }
  };

  // ─── Loading / error states ───────────────────────────────────────────────
  if (!schema || !config) {
    if (fetched.error && !schemaProp) {
      // Site wrappers normally fall back to the legacy form before mounting
      // SchemaForm; this is a last-resort message.
      return (
        <div className="p-5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
          The booking form could not be loaded. Please email us at{" "}
          <a href={`mailto:${contactEmail}`} {...{ name: "schema_form_error_email" }} className="font-semibold underline">{contactEmail}</a>.
        </div>
      );
    }
    return (
      <div className="p-5 bg-surface rounded-xl border border-border text-sm text-text-secondary animate-pulse">
        Loading booking form...
      </div>
    );
  }

  const meta = schema.meta || {};
  const publicEventPath = meta.publicEventPath ?? null;
  const showModeToggle = meta.showModeToggle !== false;

  const handleModeSwitch = (mode: "private" | "public") => {
    if (mode === "public" && publicEventPath) { router.push(publicEventPath); return; }
  };

  // ─── Field context ────────────────────────────────────────────────────────
  const ctx: SchemaFormCtx = {
    schema,
    config,
    form,
    setField,
    updateForm,
    errors: formErrors,
    clearError,
    resolveOptions,
    renderTemplate,
    products,
    selectedProduct,
    isVirtualProduct,
    isOfficeProduct,
    loadingProducts,
    locations,
    taskSections,
    setTaskSections,
    selectedAddOns,
    setSelectedAddOns,
    customerFormatChoice,
    setCustomerFormatChoice,
    pricing,
    effectiveFormat,
    resolvedEventFormat,
    resolvedShowPublicMeetingSpace,
    canInstantBook,
    activeTaskSectionTypes,
    durationMode,
    sectionCount,
    calEvents,
    durationMinutes,
    calendarApiBaseUrl,
    SharedCalendar,
    handleDateSelect,
    handleTimeSlotSelect,
  };

  // ─── Rendering helpers ────────────────────────────────────────────────────
  const renderField = (field: SchemaField, suppressError?: boolean) => {
    const Component = fieldRegistry[field.type];
    if (!Component) {
      console.warn(`[SchemaForm] Unknown field type "${field.type}" for field "${field.id}"`);
      return null;
    }
    return <Component key={field.id} field={field} ctx={ctx} suppressError={suppressError} />;
  };

  /** Group consecutive fields sharing layout.row into a two-column grid. */
  const renderFields = (fields: SchemaField[]) => {
    const visible = fields.filter(isFieldVisible);
    const nodes: React.ReactNode[] = [];
    let i = 0;
    while (i < visible.length) {
      const field = visible[i];
      const row = field.layout?.row;
      if (row) {
        const group: SchemaField[] = [field];
        let j = i + 1;
        while (j < visible.length && visible[j].layout?.row === row) { group.push(visible[j]); j += 1; }
        if (group.length > 1) {
          // Shared errorKey: render the message once (on the last field)
          const sharedKey = group.every((f) => errorKeyFor(f) === errorKeyFor(group[0]));
          nodes.push(
            <div key={`row-${row}`} className="grid sm:grid-cols-2 gap-4">
              {group.map((f, gi) => renderField(f, sharedKey && gi < group.length - 1))}
            </div>
          );
          i = j;
          continue;
        }
      }
      nodes.push(renderField(field));
      i += 1;
    }
    return nodes;
  };

  const renderWidget = (widget: SchemaWidget, wi: number) => {
    if (widget.type === "included-list") {
      // Only show once a product is selected so pricing is accurate
      if (!form.productId) return null;
      const items = (resolveOptions(widget.optionsRef) as unknown as string[]) || [];
      return (
        <div key={`widget-${wi}`} className="p-5 bg-surface rounded-xl border border-border">
          {widget.title && <h3 className="font-bold text-text-primary mb-3">{widget.title}</h3>}
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={String(item)} className="text-sm text-text-secondary flex items-start gap-2">
                <FaCheck className="text-success text-xs mt-1 flex-shrink-0" /><span>{String(item)}</span>
              </li>
            ))}
          </ul>
          {widget.showBasePricing && (
            <div className="mt-4 pt-3 border-t border-border">
              {widget.basePricingTemplate && <p className="text-sm text-text-primary font-semibold">{renderTemplate(widget.basePricingTemplate)}</p>}
              {widget.basePricingSubTemplate && <p className="text-xs text-text-secondary mt-1">{renderTemplate(widget.basePricingSubTemplate)}</p>}
            </div>
          )}
        </div>
      );
    }
    if (widget.type === "heading") {
      return <h3 key={`widget-${wi}`} className="font-bold text-text-primary">{widget.title || widget.text}</h3>;
    }
    if (widget.type === "price-note") {
      return <p key={`widget-${wi}`} className="text-xs text-text-secondary">{renderTemplate(widget.text || "")}</p>;
    }
    console.warn(`[SchemaForm] Unknown widget type "${widget.type}"`);
    return null;
  };

  // Intro chrome (mode toggle, instant-book banner, check availability) is
  // shown on the "your-details" step when present, matching the legacy
  // multi-step form; otherwise on the first step.
  const chromeStepIndex = Math.max(0, enabledSteps.findIndex((s) => s.id === "your-details"));
  const showChrome = !isMultiStep || currentStep === chromeStepIndex;

  const introChrome = (
    <>
      {showModeToggle && publicEventPath && (
        <div className="flex gap-2 mb-6">
          <button type="button" name="schema_mode_private" onClick={() => handleModeSwitch("private")} className="flex-1 py-3 px-4 rounded-lg font-semibold transition border text-center bg-primary text-white border-primary" data-action="booking_mode_private">{meta.modeToggle?.privateLabel || "Private Event"}</button>
          <button type="button" name="schema_mode_public" onClick={() => handleModeSwitch("public")} className="flex-1 py-3 px-4 rounded-lg font-semibold transition border bg-white text-text-secondary border-border hover:border-primary text-center" data-action="booking_mode_public">{meta.modeToggle?.publicLabel || "Public Event"}</button>
        </div>
      )}
      <div className="space-y-4 mb-6">
        {meta.introBanner && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3" data-section="intro-banner">
            <FaCheck className="text-emerald-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold text-emerald-800 text-sm">{meta.introBanner.title}</p>
              <p className="text-xs text-emerald-700 mt-0.5">{meta.introBanner.body}</p>
            </div>
          </div>
        )}
        {meta.checkAvailability && (
          <button type="button" name="schema_check_availability" onClick={() => { const el = document.getElementById(`field-${meta.checkAvailability?.targetField || "date-time"}`); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }} className="w-full flex items-center justify-between p-4 bg-surface rounded-xl border border-border hover:border-cta/50 transition" data-action="booking_check_availability">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-cta/10 flex items-center justify-center"><FaCalendarAlt className="text-cta" /></div>
              <div className="text-left">
                <p className="font-semibold text-text-primary text-sm">{meta.checkAvailability.title}</p>
                <p className="text-xs text-text-secondary">{meta.checkAvailability.subtitle}</p>
              </div>
            </div>
            <FaArrowDown className="text-text-secondary" />
          </button>
        )}
      </div>
    </>
  );

  const renderStep = (step: SchemaStep) => {
    const StepIcon = getIcon(step.icon);
    const isChromeStep = isMultiStep ? enabledSteps.indexOf(step) === chromeStepIndex : false;
    return (
      <div key={step.id} className="bg-surface/50 rounded-xl border border-border p-5 md:p-6" data-section={step.id} data-section-title={step.title}>
        <section>
          {isChromeStep && showChrome && introChrome}
          <h2 className="text-lg font-bold text-text-primary mb-4 flex items-center gap-2">
            {StepIcon && <StepIcon className="text-cta" />} {step.heading || step.title}
          </h2>
          <div className="space-y-4">
            {renderFields(step.fields || [])}
            {(step.widgets || []).map(renderWidget)}
            {renderFields(step.trailingFields || [])}
          </div>
        </section>
      </div>
    );
  };

  // ─── Booking summary ──────────────────────────────────────────────────────
  const bookingSummary = groupSizeNum > 0 && (
    <div className="p-5 bg-surface rounded-xl border border-border" data-section="booking-summary">
      <h3 className="font-bold text-text-primary mb-3">Booking Summary</h3>
      <div className="space-y-2 text-sm">
        {selectedProduct && <div className="flex justify-between text-text-secondary"><span>{selectedProduct.name}</span></div>}
        <div className="flex justify-between text-text-secondary"><span>{groupSizeNum} {groupSizeNum === 1 ? "player" : "players"} x {formatPence(pricing.pricePerPerson)}</span><span>{formatPence(groupSizeNum * pricing.pricePerPerson)}</span></div>
        {groupSizeNum * pricing.pricePerPerson < pricing.minReserve && <div className="flex justify-between text-text-secondary text-xs italic"><span>Minimum charge applies (covers up to {pricing.minPlayers})</span><span>{formatPence(pricing.minReserve)}</span></div>}
        {taskSections.map((s, i) => {
          if (s.type === "miscellaneous" && s.miscTheme === "bespoke") return <div key={`ts-${i}`} className="flex justify-between text-text-secondary"><span>Bespoke theme</span><span>+{formatPence(config.miscBespokePrice)}</span></div>;
          const sectionPricePence = getTaskSectionPricePence(s.type, activeTaskSectionTypes, config.bespokeSectonPrice);
          if (sectionPricePence > 0) {
            const sectionLabel = activeTaskSectionTypes.find((t) => t.id === s.type)?.label || s.type;
            return <div key={`ts-${i}`} className="flex justify-between text-text-secondary"><span>{sectionLabel} task section</span><span>+{formatPence(sectionPricePence)}</span></div>;
          }
          return null;
        })}
        {(config.addOns || []).filter((a) => a.enabled && selectedAddOns[a.id]).map((addon) => {
          const isFlat = addon.pricingType === "flat";
          const addonTotal = isFlat ? (addon.priceFlat ?? 0) : groupSizeNum * addon.pricePP;
          const label = isFlat ? addon.name : `${addon.name} (${groupSizeNum} x ${formatPence(addon.pricePP)})`;
          return <div key={addon.id} className="flex justify-between text-text-secondary"><span>{label}</span><span>+{formatPence(addonTotal)}</span></div>;
        })}
        {travelChargePence > 0 && <div className="flex justify-between text-text-secondary"><span>Travel charge ({travelChargeInfo.label})</span><span>+{formatPence(travelChargePence)}</span></div>}
        {!canInstantBook && <div className="flex justify-between text-amber-600 text-xs italic"><span>International location - pricing on request</span></div>}
        <div className="border-t border-border pt-2 flex justify-between font-bold text-text-primary text-lg"><span>Total</span><span className="text-cta">{canInstantBook ? formatPence(totalPence) : "On request"}</span></div>
      </div>
    </div>
  );

  // ─── Submit labels ────────────────────────────────────────────────────────
  const submitMeta = meta.submit || {};
  const submitLabel = submitting
    ? (canInstantBook ? (submitMeta.submittingCheckout || "Redirecting to payment...") : (submitMeta.submittingEnquiry || "Submitting enquiry..."))
    : canInstantBook
      ? (totalPence > 0
        ? renderTemplate(submitMeta.checkoutLabelTemplate || "Book & Pay Now {total}")
        : (submitMeta.checkoutLabelNoTotal || "Book & Pay Now"))
      : (submitMeta.enquiryLabel || "Submit Enquiry");

  const backLabel = meta.navigation?.backLabel || "Back";
  const nextLabel = meta.navigation?.nextLabel || "Continue";

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <SchemaTheme theme={schema.theme}>
      <div ref={formRef} className="space-y-6" data-form="booking" data-layout={isMultiStep ? "multi-step" : "single-page"} data-schema-form="1">
        {!isMultiStep && introChrome}

        {/* Multi-step progress bar */}
        {isMultiStep && totalSteps > 0 && (
          <div data-section="step-progress" className="space-y-3">
            <div className="flex items-center justify-between text-xs text-text-secondary">
              <span>Step {currentStep + 1} of {totalSteps}</span>
              <span className="font-medium text-text-primary">{enabledSteps[currentStep]?.title}</span>
            </div>
            <div className="flex gap-1.5">
              {enabledSteps.map((step, i) => (
                <button key={step.id} type="button" name={`schema_step_${step.id}`} onClick={() => { if (i < currentStep) setCurrentStep(i); }} className={`flex-1 h-2 rounded-full transition-all ${i < currentStep ? "bg-cta cursor-pointer" : i === currentStep ? "bg-cta" : "bg-border"}`} data-step={i} data-step-section={step.id} title={step.title} />
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-6" data-form-step={isMultiStep ? currentStep : undefined}>
          {/* Single-page: render all steps */}
          {!isMultiStep && enabledSteps.map(renderStep)}

          {/* Multi-step: render only the current step */}
          {isMultiStep && enabledSteps[currentStep] && renderStep(enabledSteps[currentStep])}

          {/* Multi-step: navigation buttons (not last step) */}
          {isMultiStep && currentStep < totalSteps - 1 && (
            <div className="flex gap-3" data-section="step-navigation">
              {currentStep > 0 && (
                <button type="button" name="schema_step_back" onClick={handlePrevStep} className="flex-1 py-3 px-4 rounded-lg font-semibold transition border border-border text-text-secondary hover:border-cta/50 text-center" data-action="booking_step_back">
                  {backLabel}
                </button>
              )}
              <button type="button" name="schema_step_next" onClick={handleNextStep} className="flex-1 bg-green-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-green-700 transition text-center" data-action="booking_step_next">
                {nextLabel}
              </button>
            </div>
          )}

          {/* Booking summary (single-page: always, multi-step: last step only) */}
          {(!isMultiStep || currentStep === totalSteps - 1) && bookingSummary}

          {/* Submit area (single-page: always, multi-step: last step only) */}
          {(!isMultiStep || currentStep === totalSteps - 1) && (
            <div className="space-y-3" data-section="submit">
              {isMultiStep && currentStep > 0 && (
                <button type="button" name="schema_step_back_final" onClick={handlePrevStep} className="w-full py-3 px-4 rounded-lg font-semibold transition border border-border text-text-secondary hover:border-cta/50 text-center mb-2" data-action="booking_step_back">
                  {backLabel}
                </button>
              )}
              {submitMessage && (<div className={`p-4 rounded-lg border text-sm font-medium ${submitMessage.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-red-50 border-red-200 text-red-800"}`} data-section="submit-message">{submitMessage.text}</div>)}
              <button type="submit" name="schema_submit" disabled={submitting} className="w-full bg-cta text-white font-bold py-4 rounded-lg hover:bg-cta-dark transition disabled:opacity-50 disabled:cursor-not-allowed text-lg flex items-center justify-center gap-2" data-action="booking_submit">
                <FaLock className="text-sm" />
                {submitLabel}
              </button>
              <p className="text-center text-text-secondary text-xs flex items-center justify-center gap-1"><FaLock className="text-[10px]" /> {canInstantBook ? (submitMeta.secureNote || "Secure payment powered by Stripe") : (submitMeta.enquiryNote || "We will respond within 24 hours with a custom quote")}</p>
            </div>
          )}
        </form>

        <div className="mt-6 pt-6 border-t border-border text-center" data-section="fallback-contact">
          <p className="text-text-secondary text-sm">
            {meta.fallbackContact?.text || "Not ready to book? Still got questions?"}{" "}
            <a href={`mailto:${meta.contactEmail || contactEmail}`} {...{ name: "schema_email_fallback" }} className="text-cta font-semibold hover:underline" data-action="booking_email_fallback">{meta.fallbackContact?.linkLabel || "Send us a message"}</a>
          </p>
        </div>
      </div>
    </SchemaTheme>
  );
}
