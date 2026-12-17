import type { ConditionalRule, MindMapDoc } from "./model/types";
import { tagTintStyle } from "./tagBadge";

// Tag colours. A tag's colour lives in `meta.tagColors` and colours its badge on every topic. Tinting
// the topics that carry the tag is a separate, opt-in switch: an upserted `kind:"tag"` conditional
// rule with a stable `tag-color:<tag>` id whose style is a light tint of that colour plus readable
// text. Maps saved before `meta.tagColors` existed only have the rule (a full-colour fill); it still
// tints, and its colour doubles as the badge colour, so those maps look as they did plus coloured
// badges. Pure: every helper returns new values
// and never mutates its input.

const PREFIX = "tag-color:";

/** A stable id for a tag's tint rule, so re-colouring replaces (never stacks) the rule. */
function ruleId(tag: string): string {
  return `${PREFIX}${tag}`;
}

function tintRule(rules: ConditionalRule[] | undefined, tag: string): ConditionalRule | undefined {
  return rules?.find((r) => r.id === ruleId(tag));
}

/** The colour a tag's badges show (undefined = no colour: a neutral badge). */
export function tagColor(doc: Pick<MindMapDoc, "meta" | "rules">, tag: string): string | undefined {
  return doc.meta?.tagColors?.[tag] ?? tintRule(doc.rules, tag)?.style.background;
}

/** Whether topics carrying the tag are tinted with its colour. */
export function tagTint(doc: Pick<MindMapDoc, "rules">, tag: string): boolean {
  return !!tintRule(doc.rules, tag)?.style.background;
}

/** Every tag → badge colour pair (meta colours win over legacy tint-rule colours). */
export function tagColorMap(doc: Pick<MindMapDoc, "meta" | "rules">): Record<string, string> {
  const out: Record<string, string> = {};
  for (const r of doc.rules ?? []) {
    if (r.id.startsWith(PREFIX) && r.value && r.style.background) out[r.value] = r.style.background;
  }
  return { ...out, ...doc.meta?.tagColors };
}

function withTint(
  rules: ConditionalRule[] | undefined,
  tag: string,
  color: string | undefined,
): ConditionalRule[] | undefined {
  const rest = (rules ?? []).filter((r) => r.id !== ruleId(tag));
  // A light tint of the colour with readable text, stored as plain colours (not a `fill` mode) so a
  // topic's own background and text colour still override it, as with any rule.
  if (color) rest.push({ id: ruleId(tag), kind: "tag", value: tag, style: tagTintStyle(color) });
  return rest.length > 0 ? rest : undefined;
}

function withColors(
  colors: Record<string, string> | undefined,
  tag: string,
  color: string | undefined,
): Record<string, string> | undefined {
  const next = { ...colors };
  if (color) next[tag] = color;
  else delete next[tag];
  return Object.keys(next).length > 0 ? next : undefined;
}

/** Set (or clear, with undefined/"") a tag's colour and whether it tints its topics. Tinting needs
 *  a colour: clearing the colour also drops the tint. Returns the new `tagColors` + `rules`. */
export function setTagColor(
  doc: Pick<MindMapDoc, "meta" | "rules">,
  tag: string,
  color: string | undefined,
  tint: boolean,
): { tagColors: Record<string, string> | undefined; rules: ConditionalRule[] | undefined } {
  const c = color || undefined;
  return {
    tagColors: withColors(doc.meta?.tagColors, tag, c),
    rules: withTint(doc.rules, tag, tint ? c : undefined),
  };
}

/** Carry a tag's colour + tint across a rename. Renaming onto an existing tag merges: the target
 *  keeps its own colour and tint if it has a colour, else it takes the source's. */
export function renameTagColor(
  doc: Pick<MindMapDoc, "meta" | "rules">,
  from: string,
  to: string,
): { tagColors: Record<string, string> | undefined; rules: ConditionalRule[] | undefined } {
  const keepTarget = tagColor(doc, to) !== undefined;
  const color = keepTarget ? tagColor(doc, to) : tagColor(doc, from);
  const tint = keepTarget ? tagTint(doc, to) : tagTint(doc, from);
  const cleared = setTagColor(doc, from, undefined, false);
  return setTagColor(
    { meta: { tagColors: cleared.tagColors }, rules: cleared.rules },
    to,
    color,
    tint,
  );
}
