import type { GuideSection } from "./type.ts"

/**
 * Page anchor of a section: its id under the `cutticat-guide-` prefix, so it cannot clash with an
 * id of the admin page around the guide. Footnote ids of the section start with it and `--`.
 *
 * @param id - Section id.
 * @returns The anchor, such as `cutticat-guide-media`.
 */
export function guideSectionAnchor(id: string): string {
  return `cutticat-guide-${id}`
}

/** Options for {@link selectSections}. */
export type SelectSectionsOptions = {
  /** Language of the viewer, such as the admin interface language. */
  language: string
  /**
   * Language that a section comes from when `language` has no copy of it, such as
   * `i18n.fallbackLanguage` of the Payload config.
   */
  fallbackLanguage: string
}

/**
 * Sections for one viewer: every section in `language` and, for an id that `language` lacks, the
 * copy in `fallbackLanguage`. Sections are sorted by `order`, then by id in code unit order, so
 * equal orders do not depend on how the sections were read.
 *
 * @typeParam S - Section type, mutable or readonly; the result holds the same objects.
 * @param sections - Sections of every language, such as `guide.sections`. Not mutated.
 * @param options - Language of the viewer and the fallback language.
 * @returns A new array, one section per id; copies in other languages are left out.
 */
export function selectSections<S extends Readonly<GuideSection>>(
  sections: readonly S[],
  { language, fallbackLanguage }: Readonly<SelectSectionsOptions>
): S[] {
  const fallback = sections.filter(section => section.language === fallbackLanguage)
  const own = sections.filter(section => section.language === language)
  // A copy in `language` replaces the fallback one with the same id, so ids below are unique
  const byId = new Map([...fallback, ...own].map(section => [section.id, section]))

  return [...byId.values()].toSorted((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1))
}
