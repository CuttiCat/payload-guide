import type { FullyUndefinable } from "@cutticat/types"

/** One guide section in one language: the smallest unit a reader produces. */
export type GuideSection = {
  /**
   * Section id, the same in every language: the file name without its extension for files on
   * disk. Lowercase Latin letters and digits in words joined by single hyphens, such as
   * `opening-hours` (`GuideSectionIdSchema`). The key in the `access.section` map; the page
   * anchor is `guideSectionAnchor`.
   */
  id: string
  /** Language of this copy, such as `ru`. */
  language: string
  /** Section heading. */
  title: string
  /** Position on the page; lower comes first. */
  order: number
  /** Section text without the metadata, as the source holds it; the renderer knows its format. */
  body: string
} & FullyUndefinable<{
  /** One line under the title. */
  summary: string
  /** Where the section came from, for messages: a file path, a URL, an id. */
  source: string
}>
