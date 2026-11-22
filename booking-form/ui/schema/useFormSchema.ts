"use client";

// ─── useFormSchema ──────────────────────────────────────────────────────────
// Fetches the published form schema document from the Events Manager compat
// layer. From the browser the sites proxy the Events Manager, so the URL is
// `${apiBaseUrl}/api/form-schema/booking` (the Next rewrite appends ?site=).
// On fetch failure the hook returns an error so the caller can fall back to
// the legacy hardcoded form.

import { useEffect, useState } from "react";
import type { FormSchemaDoc, FormSchemaResponse } from "./schemaTypes";

export type UseFormSchemaResult = {
  schema: FormSchemaDoc | null;
  version: number;
  loading: boolean;
  error: string | null;
};

export function useFormSchema(
  apiBaseUrl: string = "/em",
  options?: { formId?: string; enabled?: boolean }
): UseFormSchemaResult {
  const formId = options?.formId || "booking";
  const enabled = options?.enabled !== false;
  const [schema, setSchema] = useState<FormSchemaDoc | null>(null);
  const [version, setVersion] = useState(0);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${apiBaseUrl}/api/form-schema/${formId}`);
        if (!res.ok) throw new Error(`Schema fetch failed with status ${res.status}`);
        const data: FormSchemaResponse = await res.json();
        if (!data?.schema || !Array.isArray(data.schema.steps)) {
          throw new Error("Schema response missing steps");
        }
        if (cancelled) return;
        setSchema(data.schema);
        setVersion(data.version || 0);
        console.log(`[SchemaForm] Loaded form schema "${formId}" version ${data.version}`);
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "Unknown schema fetch error";
        console.error(`[SchemaForm] Failed to load form schema "${formId}":`, message);
        setError(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => { cancelled = true; };
  }, [apiBaseUrl, formId, enabled]);

  return { schema, version, loading, error };
}
