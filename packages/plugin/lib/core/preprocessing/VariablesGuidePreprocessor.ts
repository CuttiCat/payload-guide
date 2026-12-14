import type { DeepReadonly, FullyUndefinable } from "@cutticat/types"
import type { Guide } from "../Guide.ts"
import type { GuideProblem } from "../GuideProblem/index.ts"
import type { GuideSection } from "../GuideSection/index.ts"
import type { GuidePreprocessor } from "./GuidePreprocessor.ts"

/** Options for {@link VariablesGuidePreprocessor}. */
export type VariablesGuidePreprocessorOptions = FullyUndefinable<{
  /**
   * Values by name. A name without a value, or with `undefined`, is unknown. Defaults to
   * `process.env`, read on every call, so the guide can show `{{ CUTTICAT_PUBLIC_URL }}`.
   */
  variables: Record<string, string | undefined>
}>

/**
 * Replaces `{{ NAME }}` with the value of a variable in the title, the summary and the body of
 * every section. A name is Latin letters, digits and `_`, not starting with a digit; spaces
 * inside the braces are optional.
 *
 * The value goes in as it is, before the body is parsed, so it may hold Markdown. An unknown
 * name stays in the text, braces included, and becomes one problem per section. The values are
 * the same for every viewer: the request is not used.
 *
 * @example
 * ```ts
 * guidePlugin({ dirs, preprocessor: new VariablesGuidePreprocessor() })
 * ```
 */
export class VariablesGuidePreprocessor implements GuidePreprocessor {
  // Static

  /** A variable in braces; the name is group 1. */
  static readonly #pattern = /\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g

  // Fields

  readonly #variables: Readonly<Record<string, string | undefined>>

  // Constructor

  /**
   * @param options - Variables; `process.env` by default.
   */
  constructor({ variables = process.env }: DeepReadonly<VariablesGuidePreprocessorOptions> = {}) {
    this.#variables = variables
  }

  // Methods

  // - Public

  /** @inheritdoc */
  preprocess({ sections, problems }: DeepReadonly<Guide>): Guide {
    const ownProblems: GuideProblem[] = []
    const processed = sections.map(section => {
      const unknown = new Set<string>()
      const fill = (text: string) => this.#fill(text, unknown)
      const result: GuideSection = {
        ...section,
        title: fill(section.title),
        body: fill(section.body),
        ...(section.summary == null ? {} : { summary: fill(section.summary) }),
      }

      for (const name of unknown) {
        ownProblems.push({ source: section.source, message: `Unknown variable "${name}"` })
      }

      return result
    })

    return { sections: processed, problems: [...problems, ...ownProblems] }
  }

  // - Private

  /**
   * @param text - Text with variables.
   * @param unknown - Names without a value. Mutated: names found in `text` are added.
   * @returns The text with every known variable replaced.
   */
  #fill(text: string, unknown: Set<string>): string {
    return text.replaceAll(VariablesGuidePreprocessor.#pattern, (match, name: string) => {
      const value = Object.hasOwn(this.#variables, name) ? this.#variables[name] : undefined

      if (value != null) return value

      unknown.add(name)
      return match
    })
  }
}
