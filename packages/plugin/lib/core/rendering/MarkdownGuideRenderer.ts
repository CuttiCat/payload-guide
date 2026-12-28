import type { Element, ElementContent, Parent, Root, RootContent } from "hast"
import { isElement } from "hast-util-is-element"
import { whitespace } from "hast-util-whitespace"
import { toHast } from "mdast-util-to-hast"
import { EntityType } from "payload"
import { formatAdminURL } from "payload/shared"
import remarkGfm from "remark-gfm"
import remarkParse from "remark-parse"
import { unified } from "unified"
import { SKIP, visit } from "unist-util-visit"
import { type GuideSection, guideSectionAnchor } from "../GuideSection/index.ts"
import type { GuideRenderContext } from "./GuideRenderContext/index.ts"
import type { GuideElements } from "./GuideElements.ts"
import type { GuideRenderer } from "./GuideRenderer.ts"

/**
 * Renders section bodies written in GitHub Flavored Markdown.
 *
 * - A top-level GitHub alert (`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`,
 *   in any case) becomes a `guide-alert`. As on GitHub, a marker in a list or a quote stays text
 * - A paragraph of links only, at the top level or in an alert, becomes a `guide-actions` row of
 *   `guide-action` elements. In a list item it stays links, however the list is spaced
 * - A relative link (`collections/users`) leads into the admin at `routes.admin`, a site path
 *   (`/blog`, `/admin/…` included) stays as it is, and a link to another site opens in a new tab
 * - A link is not followed when it is empty, has a scheme other than `http:`, `https:`, `mailto:`
 *   and `tel:` (`javascript:`, say), does not parse (`https://`), has a path that does not decode
 *   or leads to a collection or global the viewer cannot read. Such a link is dropped from a row
 *   and turns into its text elsewhere. A row, an alert or a
 *   blockquote left empty is dropped
 * - Footnote ids are the section anchor, `--` and the GFM id, so they clash neither with each
 *   other across sections nor with a section anchor
 * - Raw HTML is dropped
 */
export class MarkdownGuideRenderer implements GuideRenderer {
  // Static

  /** GitHub Flavored Markdown parser. */
  static readonly #parser = unified().use(remarkParse).use(remarkGfm).freeze()

  /** GitHub alert marker at the start of a blockquote. */
  static readonly #alertPattern = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*(?:\r?\n|$)/i

  /** Scheme at the start of a URL, such as `https:`. */
  static readonly #schemePattern = /^[a-z][a-z\d+.-]*:/i

  /** Schemes a link may have; a link with any other is not followed. */
  static readonly #schemes: ReadonlySet<string> = new Set(["http:", "https:", "mailto:", "tel:"])

  // Methods

  // - Public

  /** @inheritdoc */
  render(section: Readonly<GuideSection>, context: Readonly<GuideRenderContext>): Root {
    const tree = this.#toTree(section)

    // Order matters: a row is found before its links turn into text, and a quote is checked for
    // emptiness after its rows and links are gone
    this.#markAlerts(tree)
    this.#markActionRows(tree, context)
    this.#resolveLinks(tree, context)
    this.#dropEmptyQuotes(tree)

    return tree
  }

  // - Private

  /**
   * Parses a section body into an HTML syntax tree. Footnote ids start with the section anchor and
   * `--`, which a section id cannot contain. The English text that `toHast` adds to footnotes is
   * dropped: the hidden list heading, the references to it and the labels of the back links.
   */
  #toTree({ id, body }: Readonly<GuideSection>): Root {
    const markdown = MarkdownGuideRenderer.#parser.parse(body)
    // `toHast` turns a root into a root
    const tree = toHast(markdown, { clobberPrefix: `${guideSectionAnchor(id)}--` }) as Root

    visit(tree, "element", (node, index, parent) => {
      const { properties } = node

      if (properties.id === "footnote-label" && parent != null && index != null) {
        return removeNode(parent.children, index)
      }

      if (properties.dataFootnoteRef != null) properties.ariaDescribedBy = undefined
      if (properties.dataFootnoteBackref != null) properties.ariaLabel = undefined

      return undefined
    })

    return tree
  }

  /**
   * Turns a top-level blockquote that starts with an alert marker into a `guide-alert` without
   * the marker. GitHub renders alerts at the top level only.
   */
  #markAlerts(tree: Root): void {
    for (const node of tree.children) {
      if (!isElement(node, "blockquote")) continue

      const paragraphIndex = node.children.findIndex(child => !whitespace(child))
      const paragraph = node.children[paragraphIndex]

      if (!isElement(paragraph, "p")) continue

      const [text] = paragraph.children

      if (text?.type !== "text") continue

      const match = MarkdownGuideRenderer.#alertPattern.exec(text.value)

      if (match == null) continue

      text.value = text.value.slice(match[0].length)

      if (text.value === "") {
        paragraph.children.shift()
        dropLeadingBreak(paragraph)
      }

      if (paragraph.children.length === 0) removeNode(node.children, paragraphIndex)

      const kind = match[1]?.toLowerCase() as GuideElements["guide-alert"]["kind"]

      Object.assign(node, guideElement("guide-alert", { kind }, node.children))
    }
  }

  /**
   * Turns a paragraph of links only at the top level or in an alert into a `guide-actions` row
   * without the links the viewer cannot read. A row left empty is dropped. A paragraph deeper
   * down is left alone: in a list item it is there only because the list has blank lines.
   */
  #markActionRows(tree: Root, context: Readonly<GuideRenderContext>): void {
    visit(tree, "element", (node, index, parent) => {
      if (parent == null || index == null) return undefined
      if (parent.type !== "root" && !isElement(parent, "guide-alert")) return undefined
      if (!isActionRow(node)) return undefined

      const actions = node.children
        .filter(child => isElement(child, "a"))
        .flatMap(link => {
          const action = this.#resolve(link, context)
          return action == null ? [] : [guideElement("guide-action", action, link.children)]
        })

      if (actions.length === 0) return removeNode(parent.children, index)

      parent.children[index] = guideElement("guide-actions", {}, actions)

      return SKIP
    })
  }

  /** Points links at their targets and turns a link the viewer cannot read into its text. */
  #resolveLinks(tree: Root, context: Readonly<GuideRenderContext>): void {
    visit(tree, "element", (node, index, parent) => {
      if (node.tagName !== "a" || parent == null || index == null) return undefined

      const target = this.#resolve(node, context)

      if (target == null) {
        parent.children.splice(index, 1, ...node.children)
        return [SKIP, index]
      }

      node.properties.href = target.href
      if (target.external) Object.assign(node.properties, { target: "_blank", rel: ["noreferrer"] })

      return undefined
    })
  }

  /** Drops a blockquote or an alert left with nothing but whitespace, or with empty ones only. */
  #dropEmptyQuotes(tree: Root): void {
    const quotes: [Element, Parent][] = []

    visit(tree, "element", (node, _index, parent) => {
      const isQuote = node.tagName === "blockquote" || node.tagName === "guide-alert"
      if (isQuote && parent != null) quotes.push([node, parent])
    })

    // Inner quotes first, so an outer one is checked after its inner ones are gone
    for (const [quote, parent] of quotes.toReversed()) {
      if (quote.children.every(child => whitespace(child))) {
        removeNode(parent.children, parent.children.indexOf(quote))
      }
    }
  }

  /**
   * Finds where a link leads. A relative link leads into the admin: it resolves against an
   * `admin:` root, so `../` cannot go above it, and then against `routes.admin`.
   *
   * @param link - Link element.
   * @param context - Admin route and the access check of the viewer.
   * @returns The target, or `undefined` for a link not to follow: an empty one, a scheme outside
   *   the allowed ones, a URL that does not parse, a path that does not decode, or a collection
   *   or global the viewer cannot read.
   */
  #resolve(
    link: Element,
    { adminRoute, canRead }: Readonly<GuideRenderContext>
  ): GuideElements["guide-action"] | undefined {
    const url = String(link.properties.href ?? "")
    const scheme = MarkdownGuideRenderer.#schemePattern.exec(url)?.[0].toLowerCase()

    if (url === "") return undefined

    if (scheme != null) {
      const allowed = MarkdownGuideRenderer.#schemes.has(scheme) && URL.canParse(url)
      const external = scheme === "http:" || scheme === "https:"
      return allowed ? { href: url, external } : undefined
    }

    if (url.startsWith("//")) return { href: url, external: true }
    if (url.startsWith("/") || url.startsWith("#")) return { href: url, external: false }

    const parsed = URL.parse(url, "admin:/")

    if (parsed == null) return undefined

    const segments = parsed.pathname.split("/").filter(segment => segment !== "")
    // The router decodes every segment, so `%63ollections/se%63ret` is checked as it will open
    const decoded = segments.map(safeDecode)

    if (decoded.includes(undefined)) return undefined

    const [first, slug] = decoded
    const type = Object.values(EntityType).find(value => value === first)

    if (type != null && slug != null && !canRead(type, slug)) return undefined

    const path: "" | `/${string}` = segments.length === 0 ? "" : `/${segments.join("/")}`
    const href = formatAdminURL({ adminRoute, path, relative: true })

    return { href: `${href}${parsed.search}${parsed.hash}`, external: false }
  }
}

// Helpers

/**
 * @param node - Paragraph or other element.
 * @returns Whether it is a paragraph of links only, apart from whitespace. A footnote of a link
 *   only is not a row: it ends with a link back to the reference.
 */
function isActionRow(node: Element): boolean {
  const isAction = (child: ElementContent) =>
    isElement(child, "a") && child.properties.dataFootnoteBackref == null

  return (
    node.tagName === "p" &&
    node.children.some(isAction) &&
    node.children.every(child => isAction(child) || whitespace(child))
  )
}

/**
 * @param tagName - Guide element name.
 * @param properties - Properties of that element.
 * @param children - Children.
 * @returns A new guide element.
 */
function guideElement<TagName extends keyof GuideElements>(
  tagName: TagName,
  properties: GuideElements[TagName],
  children: ElementContent[]
): Element {
  return { type: "element", tagName, properties: { ...properties }, children }
}

/**
 * Removes a node together with the whitespace text next to it.
 *
 * @param siblings - Children of the node parent. Mutated.
 * @param index - Index of the node.
 * @returns Visitor result that resumes at the node now at the removed position.
 */
function removeNode(
  siblings: (ElementContent | RootContent)[],
  index: number
): [typeof SKIP, number] {
  const next = siblings[index + 1]
  const previous = siblings[index - 1]
  // The whitespace after the node goes with it, or else the whitespace before it
  const withNext = next != null && whitespace(next)
  const withPrevious = !withNext && previous != null && whitespace(previous)
  const start = withPrevious ? index - 1 : index

  siblings.splice(start, withNext || withPrevious ? 2 : 1)

  return [SKIP, start]
}

/**
 * Drops a hard break at the start of a paragraph and the whitespace after it: two spaces or `\`
 * after an alert marker make one.
 *
 * @param paragraph - Paragraph whose marker is gone. Mutated.
 */
function dropLeadingBreak(paragraph: Element): void {
  if (!isElement(paragraph.children.at(0), "br")) return

  paragraph.children.shift()

  const next = paragraph.children.at(0)

  if (next?.type === "text") next.value = next.value.trimStart()
  if (next?.type === "text" && next.value === "") paragraph.children.shift()
}

/**
 * @param component - Percent-encoded URL component.
 * @returns The decoded component, or `undefined` when it is malformed (`%E0`).
 */
function safeDecode(component: string): string | undefined {
  try {
    return decodeURIComponent(component)
  } catch {
    return undefined
  }
}
