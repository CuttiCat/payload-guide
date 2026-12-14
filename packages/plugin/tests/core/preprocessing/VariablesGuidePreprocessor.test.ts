import assert from "node:assert/strict"
import { describe, test } from "node:test"
import type { Guide } from "#/core/Guide.ts"
import type { GuideSection } from "#/core/GuideSection/index.ts"
import type { GuidePreprocessor } from "#/core/preprocessing/GuidePreprocessor.ts"
import { VariablesGuidePreprocessor } from "#/core/preprocessing/VariablesGuidePreprocessor.ts"

describe("VariablesGuidePreprocessor", () => {
  test("preprocess fills variables in the title, the summary and the body", () => {
    const preprocessor = new VariablesGuidePreprocessor({ variables: { SITE: "example.am" } })
    const [result] = preprocessor.preprocess(guide({ summary: "On {{SITE}}." })).sections

    assert.equal(result?.title, "Open example.am")
    assert.equal(result?.summary, "On example.am.")
    assert.equal(result?.body, "Go to `https://example.am/admin`.")
  })

  test("preprocess keeps an unknown variable and reports it once per section", () => {
    const preprocessor = new VariablesGuidePreprocessor({
      variables: { SITE: undefined, NAME: "x" },
    })
    const { sections, problems } = preprocessor.preprocess(
      guide({
        body: "{{ SITE }} {{SITE}} {{ toString }} {{ NAME }}",
        problems: [{ message: "Read" }],
      })
    )

    assert.equal(sections[0]?.body, "{{ SITE }} {{SITE}} {{ toString }} x")
    assert.deepEqual(problems, [
      { message: "Read" },
      { source: "en/start.md", message: 'Unknown variable "SITE"' },
      { source: "en/start.md", message: 'Unknown variable "toString"' },
    ])
  })

  test("preprocess leaves braces that are not a variable", () => {
    const preprocessor = new VariablesGuidePreprocessor({ variables: { A: "a" } })
    const body = "{{ 1A }} {{ A-B }} { A } {{}}"

    assert.equal(preprocessor.preprocess(guide({ body })).sections[0]?.body, body)
  })

  test("preprocess reads process.env by default, on every call", t => {
    t.after(() => {
      delete process.env.CUTTICAT_GUIDE_TEST
    })

    const preprocessor = new VariablesGuidePreprocessor()

    process.env.CUTTICAT_GUIDE_TEST = "env"

    assert.equal(
      preprocessor.preprocess(guide({ body: "{{ CUTTICAT_GUIDE_TEST }}" })).sections[0]?.body,
      "env"
    )
  })

  test("the contract requires the request, the class does not", () => {
    const contract: GuidePreprocessor = new VariablesGuidePreprocessor({ variables: {} })

    // @ts-expect-error -- a caller through the contract passes the request
    assert.deepEqual(contract.preprocess({ sections: [], problems: [] }), {
      sections: [],
      problems: [],
    })
  })

  test("preprocess does not mutate the guide it gets", () => {
    const input = guide({})
    const copy = structuredClone(input)

    new VariablesGuidePreprocessor({ variables: { SITE: "x" } }).preprocess(input)

    assert.deepEqual(input, copy)
  })
})

/**
 * @param overrides - Body, summary and reader problems of the guide.
 * @returns A guide of one section, `en/start.md`, with `{{ SITE }}` in its title and body.
 */
function guide({
  body = "Go to `https://{{ SITE }}/admin`.",
  summary,
  problems = [],
}: {
  body?: string
  summary?: string
  problems?: Guide["problems"]
}): Guide {
  const section: GuideSection = {
    id: "start",
    language: "en",
    title: "Open {{SITE}}",
    order: 1,
    body,
    source: "en/start.md",
    ...(summary == null ? {} : { summary }),
  }

  return { sections: [section], problems }
}
