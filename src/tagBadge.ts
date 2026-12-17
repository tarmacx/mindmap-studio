import type { CSSProperties } from "react";

// Tag badges: a solid pill in the tag's own colour (picked in the tag manager, `meta.tagColors`), with
// white or near-black text, whichever contrasts more. A tag with no colour gets a neutral grey
// badge. Opaque and borderless, so a badge looks the same on any topic fill. The preset palette is
// made of shades where white text passes WCAG AA (4.5:1), plus a yellow and a slate.

/** Preset tag colours offered by the tag manager, each with its name (a message key). White text
 *  passes 4.5:1 on all but the yellow, which takes dark text. */
export const TAG_PALETTE = [
  { color: "#b91c1c", name: "panel.tagColour.red" },
  { color: "#c2410c", name: "panel.tagColour.orange" },
  { color: "#b45309", name: "panel.tagColour.amber" },
  { color: "#facc15", name: "panel.tagColour.yellow" },
  { color: "#15803d", name: "panel.tagColour.green" },
  { color: "#0f766e", name: "panel.tagColour.teal" },
  { color: "#1d4ed8", name: "panel.tagColour.blue" },
  { color: "#6d28d9", name: "panel.tagColour.violet" },
  { color: "#be185d", name: "panel.tagColour.pink" },
  { color: "#475569", name: "panel.tagColour.slate" },
] as const;

/** The fill of a tag with no colour (its badge, and its legend swatch). */
export const TAG_NEUTRAL_BG = "#e5e7eb";
const NEUTRAL_BG = TAG_NEUTRAL_BG;
const NEUTRAL_TEXT = "#374151";
const DARK_TEXT = "#111827";

/** WCAG relative luminance of a `#rgb` / `#rrggbb` colour, or undefined when it isn't one. */
function luminance(color: string): number | undefined {
  let hex = color.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(hex)) hex = [...hex].map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(hex)) return undefined;
  const n = Number.parseInt(hex, 16);
  const ch = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
}

/** WCAG contrast ratio between two `#rrggbb` colours (1–21), or undefined if either isn't one. */
export function contrastRatio(a: string, b: string): number | undefined {
  const la = luminance(a);
  const lb = luminance(b);
  if (la === undefined || lb === undefined) return undefined;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** White or near-black text, whichever contrasts more with `bg`. A colour we can't read (a CSS
 *  name, rgb()) gets dark text. */
export function badgeTextColor(bg: string): string {
  const vsWhite = contrastRatio(bg, "#ffffff");
  const vsDark = contrastRatio(bg, DARK_TEXT);
  if (vsWhite === undefined || vsDark === undefined) return DARK_TEXT;
  return vsWhite >= vsDark ? "#ffffff" : DARK_TEXT;
}

/** The light fill + readable text a tag's opt-in tint gives its topics: the colour mixed 80% with
 *  white, so the topic stays light and its own badge (in the full colour) still stands out. A colour
 *  we can't read is used as-is. */
export function tagTintStyle(color: string): { background: string; color: string } {
  let hex = color.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(hex)) hex = [...hex].map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(hex)) return { background: color, color: badgeTextColor(color) };
  const n = Number.parseInt(hex, 16);
  const toWhite = (v: number) =>
    Math.round(v + (255 - v) * 0.8)
      .toString(16)
      .padStart(2, "0");
  const background = `#${toWhite((n >> 16) & 255)}${toWhite((n >> 8) & 255)}${toWhite(n & 255)}`;
  return { background, color: badgeTextColor(background) };
}

/** Inline style for one tag badge; `color` = the tag's colour, or undefined for none. */
export function tagBadgeStyle(color: string | undefined): CSSProperties {
  return {
    fontSize: 10.5,
    fontWeight: 600,
    lineHeight: "16px",
    padding: "0 7px",
    borderRadius: 999,
    whiteSpace: "nowrap",
    background: color ?? NEUTRAL_BG,
    color: color ? badgeTextColor(color) : NEUTRAL_TEXT,
  };
}
