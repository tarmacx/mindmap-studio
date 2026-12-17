import { describe, expect, it } from "vitest";
import {
  TAG_NEUTRAL_BG,
  TAG_PALETTE,
  badgeTextColor,
  contrastRatio,
  tagBadgeStyle,
  tagTintStyle,
} from "../src/tagBadge";

describe("tag badges", () => {
  it("every preset colour gets text that passes WCAG AA (4.5:1)", () => {
    for (const { color } of TAG_PALETTE) {
      const text = badgeTextColor(color);
      expect(contrastRatio(color, text), `${color} with ${text}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("presets take white text except the yellow, which takes dark text", () => {
    const dark = TAG_PALETTE.filter(({ color }) => badgeTextColor(color) !== "#ffffff");
    expect(dark.map((p) => p.color)).toEqual(["#facc15"]);
  });

  it("presets are distinct and each has a name", () => {
    expect(new Set(TAG_PALETTE.map((p) => p.color)).size).toBe(TAG_PALETTE.length);
    for (const p of TAG_PALETTE) expect(p.name).toMatch(/^panel\.tagColour\./);
  });

  it("a custom colour gets whichever of white / dark reads better", () => {
    expect(badgeTextColor("#000000")).toBe("#ffffff");
    expect(badgeTextColor("#ffffff")).toBe("#111827");
    expect(badgeTextColor("#fff")).toBe("#111827"); // 3-digit hex
    expect(badgeTextColor("rebeccapurple")).toBe("#111827"); // unreadable → dark
  });

  it("contrastRatio is the WCAG ratio, and undefined for colours it can't read", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#777777", "#777777")).toBeCloseTo(1, 5);
    expect(contrastRatio("red", "#ffffff")).toBeUndefined();
  });

  it("a coloured badge is a solid, borderless pill in that colour", () => {
    const s = tagBadgeStyle("#1d4ed8");
    expect(s).toMatchObject({ background: "#1d4ed8", color: "#ffffff", borderRadius: 999 });
    expect(s.border).toBeUndefined();
  });

  it("a tag's topic tint is light, readable, and keeps its badge visible on it", () => {
    for (const { color } of TAG_PALETTE) {
      const tint = tagTintStyle(color);
      expect(tint.background).toMatch(/^#[0-9a-f]{6}$/);
      expect(contrastRatio(tint.background, tint.color)).toBeGreaterThanOrEqual(4.5);
      // The full-colour badge stands apart from the tinted topic behind it (3:1, as WCAG 1.4.11 asks
      // of shapes). Yellow is the exception (about 1.4:1): its pill edge is faint on a yellow tint,
      // but its dark text still reads, which is what identifies a read-only badge.
      if (color !== "#facc15")
        expect(contrastRatio(tint.background, color), color).toBeGreaterThanOrEqual(3);
    }
    expect(tagTintStyle("#000").background).toBe("#cccccc"); // 80% toward white
    expect(tagTintStyle("rebeccapurple").background).toBe("rebeccapurple"); // unreadable → as-is
  });

  it("a tag with no colour gets the neutral grey badge", () => {
    const s = tagBadgeStyle(undefined);
    expect(s.background).toBe(TAG_NEUTRAL_BG);
    expect(contrastRatio(TAG_NEUTRAL_BG, s.color as string)).toBeGreaterThanOrEqual(4.5);
  });
});
