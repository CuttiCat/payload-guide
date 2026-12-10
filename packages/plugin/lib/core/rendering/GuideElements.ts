/**
 * Guide elements of a rendered tree, by tag name: what {@link GuideRenderer.render} produces for
 * the guide constructs besides standard HTML. Tag names are custom element names, so HTML output
 * stays valid. Properties are primitives: they become attributes in HTML and props in React.
 */
export type GuideElements = {
  /** A GitHub alert, `> [!NOTE]` and the like. Children are its content without the marker. */
  "guide-alert": {
    /** Kind from the marker: `[!WARNING]` is `warning`. */
    kind: "note" | "tip" | "important" | "warning" | "caution"
  }
  /** A paragraph of links only. Children are `guide-action` elements. */
  "guide-actions": Record<string, never>
  /** A link in a `guide-actions` row. Children are the link text. */
  "guide-action": {
    /** Link target, ready for the browser. */
    href: string
    /** Whether the link leads to another site and opens in a new tab. */
    external: boolean
  }
}
