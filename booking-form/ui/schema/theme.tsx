"use client";

// ─── SchemaTheme ────────────────────────────────────────────────────────────
// Injects schema.theme.tokens as CSS variables (inline style on a wrapper
// div) and renders schema.theme.customCss inside a <style> tag.
//
// IMPORTANT: customCss is rendered as-is. CSS cannot be naively scoped by
// wrapping selectors, so admins MUST scope their own selectors under the
// `.lz-schema-form` class that this component adds to the wrapper, e.g.
//   .lz-schema-form .my-thing { color: red; }
// Unscoped selectors will leak into the rest of the page.

import type { SchemaTheme as SchemaThemeDoc } from "./schemaTypes";

type SchemaThemeProps = {
  theme?: SchemaThemeDoc;
  children: React.ReactNode;
};

export default function SchemaTheme({ theme, children }: SchemaThemeProps) {
  const tokens = theme?.tokens || {};
  const customCss = theme?.customCss || "";

  const style: Record<string, string> = {};
  for (const [key, value] of Object.entries(tokens)) {
    if (key.startsWith("--") && typeof value === "string") {
      style[key] = value;
    }
  }

  return (
    <div className="lz-schema-form" style={style as React.CSSProperties}>
      {customCss ? <style dangerouslySetInnerHTML={{ __html: customCss }} /> : null}
      {children}
    </div>
  );
}
