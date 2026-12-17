import { describe, expect, it } from "vitest";
import type { ConditionalRule, MapNode, MindMapDoc } from "../src/model/types";
import { matchesRule } from "../src/rules";
import { tagTintStyle } from "../src/tagBadge";
import { renameTagColor, setTagColor, tagColor, tagColorMap, tagTint } from "../src/tagColors";

const node = (tags: string[]): MapNode => ({ id: "n", topic: "N", tags, children: [] });
type Colors = Pick<MindMapDoc, "meta" | "rules">;
/** Apply a setTagColor/renameTagColor result back onto a doc-shaped value. */
const doc = (p: ReturnType<typeof setTagColor>): Colors => ({
  meta: { tagColors: p.tagColors },
  rules: p.rules,
});

describe("tagColors", () => {
  it("a colour without tint colours the badge only: no rule, so no topic is tinted", () => {
    const d = doc(setTagColor({}, "risk", "#b91c1c", false));
    expect(tagColor(d, "risk")).toBe("#b91c1c");
    expect(tagTint(d, "risk")).toBe(false);
    expect(d.rules).toBeUndefined();
  });

  it("tint adds a kind:tag rule in the tag's colour that matches topics carrying the tag", () => {
    const d = doc(setTagColor({}, "risk", "#b91c1c", true));
    expect(tagTint(d, "risk")).toBe(true);
    expect(d.rules).toHaveLength(1);
    const rule = d.rules?.[0] as ConditionalRule;
    // A light tint + readable text as plain colours, so the badge stays visible on it and a topic's
    // own background / text colour still win (no `fill` mode that would leak onto them).
    expect(rule).toMatchObject({ kind: "tag", value: "risk", style: tagTintStyle("#b91c1c") });
    expect(rule.style.fill).toBeUndefined();
    expect(matchesRule(node(["risk"]), rule)).toBe(true);
    expect(matchesRule(node(["other"]), rule)).toBe(false);
  });

  it("re-colouring a tinted tag replaces its rule (no stacking), and turning tint off drops it", () => {
    let d = doc(setTagColor({}, "risk", "#b91c1c", true));
    d = doc(setTagColor(d, "risk", "#15803d", true));
    expect(d.rules).toHaveLength(1);
    expect(d.rules?.[0].style).toEqual(tagTintStyle("#15803d"));
    expect(tagColor(d, "risk")).toBe("#15803d");
    d = doc(setTagColor(d, "risk", "#15803d", false));
    expect(d.rules).toBeUndefined();
    expect(tagColor(d, "risk")).toBe("#15803d");
  });

  it("clearing the colour drops the tint too, and leaves other tags alone", () => {
    let d = doc(setTagColor({}, "risk", "#b91c1c", true));
    d = doc(setTagColor(d, "idea", "#facc15", false));
    d = doc(setTagColor(d, "risk", undefined, true));
    expect(tagColor(d, "risk")).toBeUndefined();
    expect(tagTint(d, "risk")).toBe(false);
    expect(tagColor(d, "idea")).toBe("#facc15");
    expect(d.rules).toBeUndefined();
  });

  it("tint needs a colour: tint on with no colour stores nothing", () => {
    const p = setTagColor({}, "risk", undefined, true);
    expect(p).toEqual({ tagColors: undefined, rules: undefined });
  });

  it("does not disturb unrelated hand-built rules", () => {
    const manual: ConditionalRule = {
      id: "manual-1",
      kind: "tag",
      value: "risk",
      style: { border: "#000000" },
    };
    const d = doc(setTagColor({ rules: [manual] }, "risk", "#b91c1c", true));
    expect(d.rules).toHaveLength(2);
    expect(d.rules?.find((r) => r.id === "manual-1")).toBe(manual);
    expect(doc(setTagColor(d, "risk", undefined, false)).rules).toEqual([manual]);
  });

  it("a map saved before badge colours (tint rule only) keeps its tint and colours the badge", () => {
    const legacy: Colors = {
      rules: [
        { id: "tag-color:risk", kind: "tag", value: "risk", style: { background: "#ff0000" } },
      ],
    };
    expect(tagColor(legacy, "risk")).toBe("#ff0000");
    expect(tagTint(legacy, "risk")).toBe(true);
    expect(tagColorMap(legacy)).toEqual({ risk: "#ff0000" });
  });

  it("tagColorMap returns every tag → badge colour, the stored colour winning over a rule's", () => {
    const d: Colors = {
      meta: { tagColors: { risk: "#b91c1c", idea: "#facc15" } },
      rules: [
        { id: "tag-color:risk", kind: "tag", value: "risk", style: { background: "#ff0000" } },
      ],
    };
    expect(tagColorMap(d)).toEqual({ risk: "#b91c1c", idea: "#facc15" });
    expect(tagColorMap({})).toEqual({});
  });

  it("renameTagColor moves the colour + tint to the new name", () => {
    const d = doc(renameTagColor(doc(setTagColor({}, "old", "#1d4ed8", true)), "old", "new"));
    expect(tagColor(d, "old")).toBeUndefined();
    expect(tagColor(d, "new")).toBe("#1d4ed8");
    expect(tagTint(d, "new")).toBe(true);
    expect(d.rules?.map((r) => r.id)).toEqual(["tag-color:new"]);
  });

  it("renameTagColor merging into a coloured tag keeps the target's colour + tint", () => {
    let d = doc(setTagColor({}, "old", "#1d4ed8", true));
    d = doc(setTagColor(d, "new", "#15803d", false));
    d = doc(renameTagColor(d, "old", "new"));
    expect(tagColor(d, "new")).toBe("#15803d");
    expect(tagTint(d, "new")).toBe(false);
    expect(tagColor(d, "old")).toBeUndefined();
    expect(d.rules).toBeUndefined();
  });
});
