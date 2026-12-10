import type { DeepReadonly } from "@cutticat/types"
import type { GuideProblem, GuideSection } from "#/core/index.ts"
import type { SectionAccessRule } from "./access/index.ts"

/** Options for {@link consistencyProblems}. */
export type ConsistencyProblemsOptions = {
  /** Every section the reader returned. */
  sections: GuideSection[]
  /** `access.section` of the plugin options. */
  sectionRule: SectionAccessRule
  /** Languages of the admin panel: the keys of `i18n.supportedLanguages`. */
  languages: string[]
}

/**
 * Mistakes that no single file shows, so the reader cannot report them: sections in a language
 * the admin panel does not have (`eng/` instead of `en/`), which nobody ever sees, and keys of an
 * `access.section` map that name no section, such as a typo that leaves the meant section open.
 *
 * @param options - The sections, the section rule and the admin languages.
 * @returns One problem per unknown language, with the source of one of its sections, then one per
 *   unknown map key.
 */
export function consistencyProblems({
  sections,
  sectionRule,
  languages,
}: DeepReadonly<ConsistencyProblemsOptions>): GuideProblem[] {
  // Any section of a language serves as its source: the message is about the directory
  const languageSources = new Map<string, string | undefined>()

  for (const { language, source } of sections) {
    if (!languageSources.has(language)) languageSources.set(language, source)
  }

  const ids = new Set(sections.map(({ id }) => id))
  const mapKeys = typeof sectionRule === "object" ? Object.keys(sectionRule) : []

  return [
    ...[...languageSources]
      .filter(([language]) => !languages.includes(language))
      .map(([language, source]) => ({
        source,
        message: `"${language}" is not in i18n.supportedLanguages: its sections never show`,
      })),
    ...mapKeys
      .filter(key => !ids.has(key))
      .map(key => ({ source: "access.section", message: `"${key}" names no section` })),
  ]
}
