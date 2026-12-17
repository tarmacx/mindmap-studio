import { colors, fontSize, radius, space } from "../design/tokens";
import { t } from "../i18n";
import { TAG_PALETTE } from "../tagBadge";

// The tag manager's colour picker for one tag (Index → Tags): the preset palette, a custom colour,
// None, and the opt-in "also tint topics" switch. Shown under the tag's row when its swatch is
// clicked. Every change goes through one `onChange(color, tint)` so colour + tint stay one edit.

const btn = {
  border: "1px solid var(--ed-border)",
  background: "var(--ed-card)",
  borderRadius: radius.md,
  cursor: "pointer",
  fontSize: fontSize.sm,
  lineHeight: 1,
  padding: `${space.xxs}px ${space.sm}px`,
  color: "var(--ed-ink)",
} as const;

export function TagColorPicker({
  tag,
  color,
  tint,
  onChange,
}: {
  tag: string;
  /** The tag's current colour (undefined = none). */
  color: string | undefined;
  /** Whether topics carrying the tag are tinted with its colour. */
  tint: boolean;
  onChange: (color: string | undefined, tint: boolean) => void;
}) {
  const current = color?.toLowerCase();
  return (
    <div style={{ padding: "4px 10px 6px 24px", display: "grid", gap: 6 }}>
      <div
        role="radiogroup"
        aria-label={t("panel.tagColourPresetsLabel", { tag })}
        style={{ display: "flex", flexWrap: "wrap", gap: 4 }}
      >
        {TAG_PALETTE.map(({ color: c, name }) => {
          const on = current === c;
          return (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={t(name)}
              title={t(name)}
              onClick={() => onChange(c, tint)}
              style={{
                width: 20,
                height: 20,
                padding: 0,
                borderRadius: 999,
                border: "none",
                background: c,
                cursor: "pointer",
                outline: on ? `2px solid ${colors.text}` : "none",
                outlineOffset: 1,
              }}
            />
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: fontSize.sm }}>
        <label style={{ display: "inline-flex", gap: 4, alignItems: "center", cursor: "pointer" }}>
          <input
            type="color"
            value={color ?? TAG_PALETTE[6].color}
            onChange={(e) => onChange(e.target.value, tint)}
            aria-label={t("panel.tagColourCustomLabel", { tag })}
            style={{ width: 18, height: 18, padding: 0, border: "none", background: "none" }}
          />
          {t("panel.tagColourCustom")}
        </label>
        <button
          type="button"
          onClick={() => onChange(undefined, false)}
          disabled={!color}
          title={t("panel.clearTagColourTitle", { tag })}
          aria-label={t("panel.clearTagColourLabel", { tag })}
          style={{ ...btn, opacity: color ? 1 : 0.5, cursor: color ? "pointer" : "default" }}
        >
          {t("common.none")}
        </button>
      </div>
      <label
        title={color ? undefined : t("panel.tagTintNeedsColour")}
        style={{
          display: "inline-flex",
          gap: 6,
          alignItems: "center",
          fontSize: fontSize.sm,
          color: color ? colors.text : colors.faint,
        }}
      >
        <input
          type="checkbox"
          checked={tint}
          disabled={!color}
          onChange={(e) => onChange(color, e.target.checked)}
        />
        {t("panel.tagTint")}
      </label>
    </div>
  );
}
