// ─── Conditional rule evaluation ────────────────────────────────────────────
// Exact port of rule_matches in events-manager/form_schema.py.
// Ops: eq, neq, in, truthy, falsy, gte, lte. Combinators: all, any.

import type { SchemaRule } from "./schemaTypes";

export type RuleValues = Record<string, unknown>;

export function ruleMatches(rule: SchemaRule | undefined | null, values: RuleValues): boolean {
  if (!rule || typeof rule !== "object") return false;
  if ("all" in rule && Array.isArray(rule.all)) {
    return rule.all.every((r) => ruleMatches(r, values));
  }
  if ("any" in rule && Array.isArray(rule.any)) {
    return rule.any.some((r) => ruleMatches(r, values));
  }
  const simple = rule as { field?: string; op?: string; value?: unknown };
  const value = simple.field !== undefined ? values[simple.field] : undefined;
  const op = simple.op;
  const target = simple.value;
  if (op === "eq") return value === target;
  if (op === "neq") return value !== target;
  if (op === "in") return Array.isArray(target) ? target.includes(value) : false;
  if (op === "truthy") return Boolean(value);
  if (op === "falsy") return !value;
  if (op === "gte" || op === "lte") {
    const num = Number(value);
    const bound = Number(target);
    if (value === null || value === undefined || value === "" || Number.isNaN(num) || Number.isNaN(bound)) {
      return false;
    }
    return op === "gte" ? num >= bound : num <= bound;
  }
  return false;
}
