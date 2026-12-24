export type DesignTokenGroup = "colour" | "typography" | "shape" | "other";

export const DESIGN_TOKEN_GROUPS: readonly DesignTokenGroup[] = [
  "colour",
  "typography",
  "shape",
  "other",
];

const TYPOGRAPHY = /font|line-height|tracking|text-size/;
const SHAPE = /radius|spacing|border-width|shadow/;
const COLOUR =
  /color|colour|surface|background|foreground|border|overlay|muted|contrast|content|accent|danger|success|warning|alert|interactive|text-|dim|subtle|logo|basic|tertiary|hairline|ring|focus/;

/**
 * Buckets the live `--oh-*` tokens so the design-system page can show them all.
 * A token that matches nothing lands in "other" and is still rendered, which
 * keeps a new token visible instead of silently undocumented.
 */
export function groupDesignTokens(
  names: readonly string[],
): Record<DesignTokenGroup, string[]> {
  const groups: Record<DesignTokenGroup, string[]> = {
    colour: [],
    typography: [],
    shape: [],
    other: [],
  };

  for (const name of names) {
    const bare = name.replace(/^--/, "");
    if (TYPOGRAPHY.test(bare)) groups.typography.push(name);
    else if (SHAPE.test(bare)) groups.shape.push(name);
    else if (COLOUR.test(bare)) groups.colour.push(name);
    else groups.other.push(name);
  }

  return groups;
}
