import type { Root } from "hast"
import type { GuideSection } from "../GuideSection/index.ts"
import type { GuideRenderContext } from "./GuideRenderContext/index.ts"

/**
 * Turns a section body into an HTML syntax tree ([hast](https://github.com/syntax-tree/hast)).
 * The renderer knows the body format and applies the guide rules; visuals are up to whoever turns
 * the tree into React (`toJsxRuntime` of `hast-util-to-jsx-runtime`, with a component for each of
 * {@link GuideElements}) or HTML (`toHtml` of `hast-util-to-html`).
 */
export type GuideRenderer = {
  /**
   * Renders one section for one viewer.
   *
   * @param section - Section to render. Not mutated.
   * @param context - Admin route and the access check of the viewer.
   * @returns A new tree that the caller owns. Standard Markdown becomes standard elements (`p`,
   *   `ul`, `table`, `a`, …), the guide constructs become {@link GuideElements}. Admin links
   *   point at `routes.admin`, and links the viewer cannot read are gone.
   */
  render(section: Readonly<GuideSection>, context: Readonly<GuideRenderContext>): Root
}
