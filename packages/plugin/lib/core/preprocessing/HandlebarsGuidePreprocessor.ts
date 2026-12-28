import Handlebars from "handlebars"
import type { DeepReadonly, FullyUndefinable } from "@cutticat/types"
import { errorMessage } from "#/internal/errors.ts"
import type { GuideProblem } from "../GuideProblem/index.ts"
import type { GuideSection } from "../GuideSection/index.ts"
import type { Guide } from "../Guide.ts"
import type { GuidePreprocessContext, GuidePreprocessor } from "./GuidePreprocessor.ts"
import type { VariablesGuidePreprocessor } from "./VariablesGuidePreprocessor.ts"

/** Data of the templates: the root of `{{ path }}` lookups. */
export type HandlebarsGuideData = Record<string, unknown>

/** Data of the templates, or a function of the request that returns it. */
export type HandlebarsGuideDataProvider =
  | ((context: Readonly<GuidePreprocessContext>) => HandlebarsGuideData)
  | HandlebarsGuideData

/** Options for {@link HandlebarsGuidePreprocessor}. */
export type HandlebarsGuidePreprocessorOptions = FullyUndefinable<{
  /**
   * Where helpers and partials come from: `Handlebars.create()` with them registered. Pass an
   * own environment, not the global `Handlebars`, so the helpers of the guide stay out of the
   * rest of the app. Defaults to a new environment without helpers.
   */
  handlebars: typeof Handlebars
  /**
   * Data of the templates, or a function of the request that returns it, called once per page
   * view. Defaults to `process.env`, so `{{ SITE_URL }}` works as in
   * {@link VariablesGuidePreprocessor}; the object is live, so changes show on the next view.
   */
  data: HandlebarsGuideDataProvider
  /**
   * Options of `compile`, merged over
   * {@link HandlebarsGuidePreprocessor.defaultCompileOptions}: `{ preventIndent: true }` keeps
   * `noEscape` and `strict`, and `{ strict: false }` turns a missing name into an empty string
   * instead of a problem. Copied, so a later change of the object does not reach the preprocessor.
   * `data: false` removes `@section` and `@field`.
   */
  compileOptions: CompileOptions
}>

/**
 * Runs the title, the summary and the body of every section through Handlebars, so the guide can
 * show values of the site and branch on them: `{{ SITE_URL }}`, `{{#if SHOP}}…{{/if}}`.
 *
 * By default templates are compiled with `noEscape`, since the output is Markdown and not HTML,
 * and with `strict`, so a missing path or helper is an error instead of an empty string; `#if`
 * and other helper arguments may still miss. `compileOptions` changes that.
 *
 * `@section` is the section as the reader returned it, before this preprocessor, and `@field` is
 * `"title"`, `"summary"` or `"body"`: a helper that formats by locale takes
 * `options.data.section.language`. A field that fails to compile or run stays as it is and
 * becomes a problem with the Handlebars message; the other fields and sections are processed.
 *
 * @example
 * ```ts
 * const handlebars = Handlebars.create()
 * handlebars.registerHelper("bytes", (value: number, options: Handlebars.HelperOptions) =>
 *   formatBytes(value, options.data.section.language)
 * )
 *
 * guidePlugin({ dirs, preprocessor: new HandlebarsGuidePreprocessor({ handlebars }) })
 * ```
 */
export class HandlebarsGuidePreprocessor implements GuidePreprocessor {
  // Static

  /** Markdown goes out as it is; missing names fail instead of turning empty. */
  static readonly defaultCompileOptions: Readonly<CompileOptions> = { noEscape: true, strict: true }

  // Fields

  readonly #handlebars: typeof Handlebars
  readonly #data: HandlebarsGuideDataProvider
  readonly #compileOptions: CompileOptions

  /**
   * Compiled templates by text, of the texts the last call met: an unchanged text compiles once,
   * and an old version of an edited one is dropped on the next call.
   */
  #templates = new Map<string, HandlebarsTemplateDelegate>()

  // Constructor

  /**
   * @param options - Handlebars environment, data and compile options; a new environment,
   *   `process.env` and the default compile options by default.
   */
  constructor({
    handlebars = Handlebars.create(),
    data = process.env,
    compileOptions,
  }: DeepReadonly<HandlebarsGuidePreprocessorOptions> = {}) {
    this.#handlebars = handlebars
    this.#data = data
    this.#compileOptions = structuredClone({
      ...HandlebarsGuidePreprocessor.defaultCompileOptions,
      ...compileOptions,
    })
  }

  // Methods

  // - Public

  /**
   * @inheritdoc
   * @throws What the `data` function throws: it is code, not content.
   */
  preprocess(
    { sections, problems }: DeepReadonly<Guide>,
    context: Readonly<GuidePreprocessContext>
  ): Guide {
    const data = this.#resolveData(context)
    const templates = new Map<string, HandlebarsTemplateDelegate>()
    const ownProblems: GuideProblem[] = []
    const processed = sections.map(section => {
      const fill = (field: "title" | "summary" | "body", text: string) => {
        const template = templates.get(text) ?? this.#templates.get(text) ?? this.#compile(text)

        templates.set(text, template)

        try {
          return template(data, { data: { section, field } })
        } catch (error) {
          ownProblems.push({
            source: section.source,
            message: `Template error in the ${field}: ${errorMessage(error)}`,
          })
          return text
        }
      }
      const result: GuideSection = {
        ...section,
        title: fill("title", section.title),
        body: fill("body", section.body),
        ...(section.summary == null ? {} : { summary: fill("summary", section.summary) }),
      }

      return result
    })

    this.#templates = templates

    return { sections: processed, problems: [...problems, ...ownProblems] }
  }

  // - Private

  /**
   * @param text - A template.
   * @returns The template function. Handlebars compiles on the first call, so a syntax error
   *   throws there.
   */
  #compile(text: string): HandlebarsTemplateDelegate {
    return this.#handlebars.compile(text, this.#compileOptions)
  }

  /**
   * @param context - The request of the viewer.
   * @returns The data of this view.
   */
  #resolveData(context: Readonly<GuidePreprocessContext>): HandlebarsGuideData {
    return typeof this.#data === "function" ? this.#data(context) : this.#data
  }
}
