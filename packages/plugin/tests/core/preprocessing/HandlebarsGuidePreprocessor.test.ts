import assert from "node:assert/strict"
import { describe, test } from "node:test"
import Handlebars, { type HelperOptions } from "handlebars"
import type { PayloadRequest } from "payload"
import type { Guide } from "#/core/Guide.ts"
import type { GuideSection } from "#/core/GuideSection/index.ts"
import { HandlebarsGuidePreprocessor } from "#/core/preprocessing/HandlebarsGuidePreprocessor.ts"

const req = { user: { email: "editor@local.test" } } as PayloadRequest

describe("HandlebarsGuidePreprocessor", () => {
  test("preprocess fills the title, the summary and the body from the data", () => {
    const preprocessor = new HandlebarsGuidePreprocessor({ data: { site: { host: "example.am" } } })
    const [result] = preprocessor.preprocess(guide({ summary: "On {{site.host}}." }), {
      req,
    }).sections

    assert.equal(result?.title, "Open example.am")
    assert.equal(result?.summary, "On example.am.")
    assert.equal(result?.body, "Go to `https://example.am/admin`.")
  })

  test("preprocess keeps Markdown and HTML characters of values as they are", () => {
    const preprocessor = new HandlebarsGuidePreprocessor({ data: { site: { host: "a&b<c>" } } })

    assert.equal(
      preprocessor.preprocess(guide({}), { req }).sections[0]?.body,
      "Go to `https://a&b<c>/admin`."
    )
  })

  test("preprocess reads process.env by default, on every call", t => {
    t.after(() => {
      delete process.env.CUTTICAT_GUIDE_TEST
    })

    const preprocessor = new HandlebarsGuidePreprocessor()

    process.env.CUTTICAT_GUIDE_TEST = "env"

    assert.equal(
      preprocessor.preprocess(guide({ body: "{{CUTTICAT_GUIDE_TEST}}" }), { req }).sections[0]
        ?.body,
      "env"
    )
  })

  test("preprocess calls a data function once with the request", () => {
    const calls: PayloadRequest[] = []
    const preprocessor = new HandlebarsGuidePreprocessor({
      data: context => {
        calls.push(context.req)
        return { user: context.req.user }
      },
    })
    const input: Guide = {
      sections: [section({ body: "{{user.email}}" }), section({ body: "{{user.email}}" })],
      problems: [],
    }
    const { sections } = preprocessor.preprocess(input, { req })

    assert.deepEqual(calls, [req])
    assert.deepEqual(
      sections.map(({ body }) => body),
      ["editor@local.test", "editor@local.test"]
    )
  })

  test("preprocess uses the helpers of the environment and passes @section and @field", () => {
    const handlebars = Handlebars.create()

    handlebars.registerHelper(
      "upper",
      (value: string, options: HelperOptions) =>
        `${value.toUpperCase()} (${options.data.section.language} ${options.data.field})`
    )

    const preprocessor = new HandlebarsGuidePreprocessor({ handlebars, data: { name: "pulse" } })

    assert.equal(
      preprocessor.preprocess(guide({ body: "{{upper name}}" }), { req }).sections[0]?.body,
      "PULSE (en body)"
    )
    assert.equal(Handlebars.helpers.upper, undefined)
  })

  test("preprocess merges compile options over the defaults and copies them", () => {
    const compileOptions: CompileOptions = { strict: false }
    const preprocessor = new HandlebarsGuidePreprocessor({
      data: { site: { host: "a&b" } },
      compileOptions,
    })

    compileOptions.strict = true

    const { sections, problems } = preprocessor.preprocess(
      guide({ body: "{{site.host}}[{{missing}}]" }),
      { req }
    )

    assert.equal(sections[0]?.body, "a&b[]")
    assert.deepEqual(problems, [])
  })

  test("preprocess branches on a missing value without a problem", () => {
    const preprocessor = new HandlebarsGuidePreprocessor({ data: { env: {}, site: { host: "x" } } })
    const { sections, problems } = preprocessor.preprocess(
      guide({ body: "{{#if env.SHOP}}Shop{{else}}No shop{{/if}}" }),
      { req }
    )

    assert.equal(sections[0]?.body, "No shop")
    assert.deepEqual(problems, [])
  })

  test("preprocess keeps a failing field and reports it after the reader's problems", () => {
    const preprocessor = new HandlebarsGuidePreprocessor({ data: { site: { host: "x" } } })
    const body = "{{bytes size}} and {{ broken"
    const { sections, problems } = preprocessor.preprocess(
      guide({ body, summary: "{{missing}}", problems: [{ message: "Read" }] }),
      { req }
    )

    assert.equal(sections[0]?.title, "Open x")
    assert.equal(sections[0]?.summary, "{{missing}}")
    assert.equal(sections[0]?.body, body)
    assert.equal(problems[0]?.message, "Read")
    assert.deepEqual(
      problems.slice(1).map(({ source, message }) => [source, message.split(":")[0]]),
      [
        ["en/start.md", "Template error in the body"],
        ["en/start.md", "Template error in the summary"],
      ]
    )
    assert.match(
      String(problems[2]?.message),
      /^Template error in the summary: "missing" not defined/
    )
  })

  test("preprocess follows changes of the text and of the data between calls", () => {
    const data = { site: { host: "a" } }
    const preprocessor = new HandlebarsGuidePreprocessor({ data: () => data })
    const body = (text: string) =>
      preprocessor.preprocess(guide({ body: text }), { req }).sections[0]?.body

    assert.equal(body("{{site.host}}"), "a")
    data.site.host = "b"
    assert.equal(body("{{site.host}}"), "b")
    assert.equal(body("[{{site.host}}]"), "[b]")
  })

  test("preprocess throws what the data function throws", () => {
    const preprocessor = new HandlebarsGuidePreprocessor({
      data: () => {
        throw new Error("No config")
      },
    })

    assert.throws(() => preprocessor.preprocess(guide({}), { req }), /No config/)
  })

  test("preprocess does not mutate the guide it gets", () => {
    const input = guide({})
    const copy = structuredClone(input)

    new HandlebarsGuidePreprocessor({ data: { site: { host: "x" } } }).preprocess(input, { req })

    assert.deepEqual(input, copy)
  })
})

/**
 * @param overrides - Body and summary of the section.
 * @returns Section `en/start.md` with `{{site.host}}` in its title and body.
 */
function section({
  body = "Go to `https://{{site.host}}/admin`.",
  summary,
}: {
  body?: string
  summary?: string
}): GuideSection {
  return {
    id: "start",
    language: "en",
    title: "Open {{site.host}}",
    order: 1,
    body,
    source: "en/start.md",
    ...(summary == null ? {} : { summary }),
  }
}

/**
 * @param overrides - Body, summary and reader problems of the guide.
 * @returns A guide of one {@link section}.
 */
function guide({
  problems = [],
  ...overrides
}: {
  body?: string
  summary?: string
  problems?: Guide["problems"]
}): Guide {
  return { sections: [section(overrides)], problems }
}
