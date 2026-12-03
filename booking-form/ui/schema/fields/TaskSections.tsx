"use client";

// ─── task-sections composite field ──────────────────────────────────────────
// Ported from the legacy BookingForm.tsx task-sections section. Option lists
// and intro copy come from the schema (typesRef -> options.taskSectionTypes,
// miscThemesRef -> options.miscThemes).

import { FaMapMarkerAlt, FaPuzzlePiece, FaStar, FaTimes, FaInfoCircle } from "react-icons/fa";
import type { NormalizedLocation, TaskSection, TaskSectionType } from "../../types";
import { formatPence } from "../../pricing";
import type { SchemaTaskSectionType } from "../schemaTypes";
import type { FieldComponentProps, IconComponent, SchemaFormCtx } from "./common";
import { errorKeyFor } from "./common";

const TASK_SECTION_ICONS: Record<string, IconComponent> = {
  location: FaMapMarkerAlt,
  miscellaneous: FaPuzzlePiece,
  bespoke: FaStar,
};

/** Legacy sectionsValid logic - every added section must be complete. */
export function taskSectionsComplete(sections: TaskSection[]): boolean {
  return sections.every((s) => {
    if (s.type === "location") {
      if (!s.locationSlug) return false;
      if (s.locationSlug === "custom-route" && !s.customStartAddress?.trim()) return false;
      if (s.useCustomStart && !s.customStartAddress?.trim()) return false;
      if (s.useCustomEnd && !s.customEndAddress?.trim()) return false;
      return true;
    }
    if (s.type === "miscellaneous") return s.miscTheme === "bespoke" ? !!s.bespokeTheme : !!s.miscTheme;
    return s.type === "bespoke";
  });
}

function resolveSchemaTypes(ctx: SchemaFormCtx, typesRef?: string): SchemaTaskSectionType[] {
  const fromSchema = (ctx.schema.options as Record<string, unknown>)[typesRef || "taskSectionTypes"];
  if (Array.isArray(fromSchema)) return fromSchema as SchemaTaskSectionType[];
  return [];
}

export function TaskSectionsField({ field, ctx }: FieldComponentProps) {
  const key = errorKeyFor(field);
  const { taskSections, setTaskSections, locations, config, errors, clearError, isVirtualProduct, isOfficeProduct } = ctx;
  const schemaTypes = resolveSchemaTypes(ctx, field.typesRef);
  const miscThemes = ctx.resolveOptions(field.miscThemesRef || "miscThemes");
  const maxItems = field.maxItems ?? 3;

  const typeLabel = (typeId: string) =>
    schemaTypes.find((t) => t.id === typeId)?.label
    || (typeId === "location" ? "Location" : typeId === "miscellaneous" ? "Miscellaneous" : "Personalised");
  const typeIntro = (typeId: string) => schemaTypes.find((t) => t.id === typeId)?.intro || "";
  const typePricePence = (typeId: string) => schemaTypes.find((t) => t.id === typeId)?.pricePence ?? 0;

  const addSection = (type: TaskSectionType) => {
    if (taskSections.length < maxItems) {
      // Office products: location section defaults to Our Own Venue (custom start)
      const defaults: Partial<import("../../types").TaskSection> =
        (type === "location" && isOfficeProduct)
          ? { useCustomStart: true }
          : {};
      setTaskSections([...taskSections, { type, ...defaults }]);
      clearError(key);
    }
  };
  const removeSection = (i: number) => { setTaskSections(taskSections.filter((_, idx) => idx !== i)); };
  const updateSection = (i: number, u: Partial<TaskSection>) => {
    setTaskSections(taskSections.map((s, idx) => (idx === i ? { ...s, ...u } : s)));
    clearError(key);
  };

  return (
    <div id={`field-${key}`}>
      {field.description && <p className="text-sm text-text-secondary mb-4">{field.description}</p>}
      <div className="space-y-4 mb-4">
        {taskSections.map((section, index) => (
          <div key={index} className="p-4 bg-surface rounded-xl border border-border animate-fade-in">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-text-primary">Section {index + 1}: {typeLabel(section.type)}</span>
              <button type="button" name={`schema_remove_section_${index}`} onClick={() => removeSection(index)} className="text-text-secondary hover:text-error transition p-1" data-action={`booking_remove_section_${index}`}><FaTimes className="text-sm" /></button>
            </div>
            {section.type === "location" && (() => {
              const loc = locations.find((l) => l.slug === section.locationSlug);
              const zone = loc?.travelZone || (loc?.region === "London" ? "london" : (loc?.country === "UK" || loc?.region === "UK") ? "medium" : (loc?.country && loc.country !== "UK") ? "international" : "");
              const charge = zone ? config.travelCharges[zone] : null;
              const isLoop = loc ? (!loc.endPoint || loc.routeType === "Loop") : true;
              return (
                <div className="space-y-4">
                  {typeIntro("location") && <p className="text-xs text-text-secondary">{typeIntro("location")}</p>}
                  <select data-field="location" value={section.locationSlug || ""} onChange={(e) => updateSection(index, { locationSlug: e.target.value, useCustomStart: false, customStartAddress: "", useCustomEnd: false, customEndAddress: "" })} className="w-full px-4 py-3 rounded-lg border border-border focus:ring-2 focus:ring-cta focus:border-cta transition bg-white text-sm">
                    <option value="">Select a location...</option>
                    {(() => {
                      const displayGroups = ["London", "UK", "International"];
                      const grouped: Record<string, NormalizedLocation[]> = {};
                      for (const l of locations) {
                        const displayGroup = l.region === "London" ? "London" : (l.country === "UK" || l.region === "UK") ? "UK" : "International";
                        if (!grouped[displayGroup]) grouped[displayGroup] = [];
                        grouped[displayGroup].push(l);
                      }
                      for (const r of Object.keys(grouped)) { grouped[r].sort((a, b) => a.name.localeCompare(b.name)); }
                      return displayGroups.filter((r) => grouped[r]?.length > 0).map((r) => (<optgroup key={r} label={r}>{grouped[r].map((l) => (<option key={l.slug} value={l.slug}>{l.name}</option>))}</optgroup>));
                    })()}
                    <optgroup label="Other"><option value="custom-route">Somewhere else...</option></optgroup>
                  </select>
                  {section.locationSlug === "custom-route" && (
                    <div className="animate-fade-in space-y-3">
                      <input type="text" value={section.customStartAddress || ""} onChange={(e) => updateSection(index, { customStartAddress: e.target.value })} className="w-full px-4 py-3 rounded-lg border border-border focus:ring-2 focus:ring-cta focus:border-cta transition text-sm" placeholder="Enter your desired location, e.g. Liverpool, Brighton" />
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3"><p className="text-sm text-amber-800 font-semibold flex items-center gap-2"><FaInfoCircle /> Custom location - pricing on request</p><p className="text-xs text-amber-700 mt-1">We will get back to you with a custom quote for this location. Submit an enquiry below.</p></div>
                    </div>
                  )}
                  {loc && (
                    <div className="animate-fade-in space-y-4">
                      {charge && charge.pence > 0 && (<div className="flex items-center gap-2 text-sm text-cta font-semibold bg-orange-50 border border-orange-200 rounded-lg p-3"><FaInfoCircle /> Travel charge: +{formatPence(charge.pence)} ({charge.label})</div>)}
                      {charge && !charge.canInstantBook && (<div className="bg-amber-50 border border-amber-200 rounded-lg p-3"><p className="text-sm text-amber-800 font-semibold flex items-center gap-2"><FaInfoCircle /> This location requires a custom quote</p><p className="text-xs text-amber-700 mt-1">You can submit an enquiry below and we will get back to you with pricing.</p></div>)}
                      <div>
                        <label className="block text-xs font-semibold text-text-primary mb-2">Starting Point</label>
                        <div className="grid grid-cols-2 gap-2 mb-2">
                          <label className={`py-2 px-3 rounded-lg text-xs font-medium transition border text-center cursor-pointer ${!section.useCustomStart ? "bg-cta text-white border-cta" : "bg-white text-text-secondary border-border hover:border-cta/50"}`}><input type="radio" className="sr-only" checked={!section.useCustomStart} onChange={() => updateSection(index, { useCustomStart: false, customStartAddress: "" })} />Public Starting Point</label>
                          <label className={`py-2 px-3 rounded-lg text-xs font-medium transition border text-center cursor-pointer ${section.useCustomStart ? "bg-cta text-white border-cta" : "bg-white text-text-secondary border-border hover:border-cta/50"}`}><input type="radio" className="sr-only" checked={!!section.useCustomStart} onChange={() => updateSection(index, { useCustomStart: true })} />Our Own Venue</label>
                        </div>
                        {!section.useCustomStart && loc.startPoint && (<div className="flex items-center gap-2 bg-surface rounded-lg border border-border p-3"><FaMapMarkerAlt className="text-cta flex-shrink-0" /><span className="text-sm text-text-primary font-medium">{loc.startPoint}</span>{loc.startPointUrl && (<a href={loc.startPointUrl} {...{ name: "schema_start_point_map" }} target="_blank" rel="noopener noreferrer" className="text-cta hover:underline text-xs ml-auto flex-shrink-0">View map</a>)}</div>)}
                        {section.useCustomStart && (<input type="text" value={section.customStartAddress || ""} onChange={(e) => updateSection(index, { customStartAddress: e.target.value })} className="w-full px-4 py-3 rounded-lg border border-border focus:ring-2 focus:ring-cta focus:border-cta transition text-sm" placeholder="Enter your office or venue address" />)}
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-text-primary mb-2">End Point{isLoop && !section.useCustomEnd && <span className="font-normal text-text-secondary ml-1">(looping route, ends where it starts)</span>}</label>
                        {!isLoop && (<div className="grid grid-cols-2 gap-2 mb-2"><label className={`py-2 px-3 rounded-lg text-xs font-medium transition border text-center cursor-pointer ${!section.useCustomEnd ? "bg-cta text-white border-cta" : "bg-white text-text-secondary border-border hover:border-cta/50"}`}><input type="radio" className="sr-only" checked={!section.useCustomEnd} onChange={() => updateSection(index, { useCustomEnd: false, customEndAddress: "" })} />Public End Point</label><label className={`py-2 px-3 rounded-lg text-xs font-medium transition border text-center cursor-pointer ${section.useCustomEnd ? "bg-cta text-white border-cta" : "bg-white text-text-secondary border-border hover:border-cta/50"}`}><input type="radio" className="sr-only" checked={!!section.useCustomEnd} onChange={() => updateSection(index, { useCustomEnd: true })} />Our Own Venue</label></div>)}
                        {isLoop && !section.useCustomEnd && (<div className="flex items-center gap-2 bg-surface rounded-lg border border-border p-3"><FaMapMarkerAlt className="text-emerald-500 flex-shrink-0" /><span className="text-sm text-text-secondary">Same as starting point (loop route)</span><button type="button" name={`schema_change_end_point_${index}`} onClick={() => updateSection(index, { useCustomEnd: true })} className="text-xs text-cta hover:underline ml-auto">Change</button></div>)}
                        {!isLoop && !section.useCustomEnd && loc.endPoint && (<div className="flex items-center gap-2 bg-surface rounded-lg border border-border p-3"><FaMapMarkerAlt className="text-emerald-500 flex-shrink-0" /><span className="text-sm text-text-primary font-medium">{loc.endPoint}</span>{loc.endPointUrl && (<a href={loc.endPointUrl} {...{ name: "schema_end_point_map" }} target="_blank" rel="noopener noreferrer" className="text-cta hover:underline text-xs ml-auto flex-shrink-0">View map</a>)}</div>)}
                        {section.useCustomEnd && (<input type="text" value={section.customEndAddress || ""} onChange={(e) => updateSection(index, { customEndAddress: e.target.value })} className="w-full px-4 py-3 rounded-lg border border-border focus:ring-2 focus:ring-cta focus:border-cta transition text-sm" placeholder="Enter your office or venue address" />)}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-text-secondary"><span className={`px-2 py-0.5 rounded-full font-medium ${isLoop && !section.useCustomEnd ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"}`}>{section.useCustomStart || section.useCustomEnd ? "Custom Route" : isLoop ? "Loop Route" : "A to B Route"}</span>{loc.routeType === "A to B" && !section.useCustomEnd && <span>Different start and end points</span>}</div>
                      {(section.useCustomStart || section.useCustomEnd) && (<div className="animate-fade-in"><label className="block text-xs font-semibold text-text-primary mb-2">Venue Details</label><textarea data-field="venue-notes" rows={3} value={section.venueNotes || ""} onChange={(e) => updateSection(index, { venueNotes: e.target.value })} className="w-full px-4 py-3 rounded-lg border border-border focus:ring-2 focus:ring-cta focus:border-cta transition text-sm resize-none" placeholder="How do we access the building? Do we need a pass? Will we meet in a meeting room or a public space like the canteen? Anything else we should know?" /></div>)}
                    </div>
                  )}
                </div>
              );
            })()}
            {section.type === "miscellaneous" && (
              <div>
                {typeIntro("miscellaneous") && <p className="text-xs text-text-secondary mb-2">{typeIntro("miscellaneous")}</p>}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{miscThemes.map((t) => (<label key={t.value} className={`py-2 px-2 rounded-lg text-xs font-medium transition border text-center cursor-pointer ${section.miscTheme === t.value ? "bg-cta text-white border-cta" : "bg-white text-text-secondary border-border hover:border-cta/50"}`}><input data-field="misc-theme" type="radio" name={`miscTheme-${index}`} value={t.value} checked={section.miscTheme === t.value} onChange={(e) => updateSection(index, { miscTheme: e.target.value, bespokeTheme: "" })} className="sr-only" />{t.label}</label>))}</div>
                {section.miscTheme === "bespoke" && (<div className="mt-3 animate-fade-in"><input data-field="bespoke-theme" type="text" value={section.bespokeTheme || ""} onChange={(e) => updateSection(index, { bespokeTheme: e.target.value })} className="w-full px-4 py-3 rounded-lg border border-border focus:ring-2 focus:ring-cta focus:border-cta transition text-sm" placeholder="e.g. Disney, 90s, or Football" /><p className="text-xs text-text-secondary mt-1">Can&apos;t be too specific - we need to fill between 30 and 40 tasks.</p></div>)}
              </div>
            )}
            {section.type === "bespoke" && (() => {
              const pricePence = typePricePence("bespoke") || config.bespokeSectonPrice;
              return (<div>{typeIntro("bespoke") && <p className="text-xs text-text-secondary mb-2">{typeIntro("bespoke")}</p>}{pricePence > 0 && <div className="flex items-center gap-2 text-sm text-cta font-semibold"><FaInfoCircle /><span>+{formatPence(pricePence)}</span></div>}</div>);
            })()}
          </div>
        ))}
      </div>
      {taskSections.length < maxItems && (() => {
        const enabledTypes = schemaTypes.filter((t) => {
          if (t.enabled === false) return false;
          // Virtual products have no physical location
          if (isVirtualProduct && t.id === "location") return false;
          return true;
        });
        const cols = enabledTypes.length <= 2 ? "sm:grid-cols-2" : "sm:grid-cols-3";
        return (
          <div className={`grid grid-cols-1 ${cols} gap-2`}>
            {enabledTypes.map((sType) => {
              const typeId = sType.id as TaskSectionType;
              const alreadyAdded = taskSections.some((s) => s.type === typeId);
              const Icon = TASK_SECTION_ICONS[typeId] || FaPuzzlePiece;
              const pricePence = sType.pricePence || 0;
              return (
                <button key={sType.id} type="button" name={`schema_add_${sType.id}`} onClick={() => addSection(typeId)} disabled={alreadyAdded} className={`p-3 rounded-xl border-2 border-dashed text-center transition-all ${alreadyAdded ? "opacity-40 cursor-not-allowed border-gray-200" : "border-border hover:border-cta/50 cursor-pointer hover:bg-orange-50"}`} data-action={`booking_add_${sType.id}`}>
                  <Icon className="text-cta mx-auto mb-1" />
                  <span className="text-xs font-medium text-text-primary block">{sType.label}</span>
                  <span className="text-[10px] text-text-secondary">{pricePence > 0 ? `+${formatPence(pricePence)}` : sType.description}</span>
                </button>
              );
            })}
          </div>
        );
      })()}
      {errors[key]
        ? <p className="text-sm text-red-600 mt-2 flex items-center gap-1"><FaInfoCircle /> {errors[key]}</p>
        : taskSections.length === 0 && field.emptyHint && <p className="text-xs text-cta mt-2 flex items-center gap-1"><FaInfoCircle /> {field.emptyHint}</p>}
    </div>
  );
}
