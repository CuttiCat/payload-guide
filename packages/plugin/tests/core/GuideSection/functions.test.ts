import assert from "node:assert/strict"
import { test } from "node:test"
import type { AssertEqual, DeepReadonly } from "@cutticat/types"
import type { Guide } from "#/core/Guide.ts"
import { guideSectionAnchor, selectSections } from "#/core/GuideSection/functions.ts"
import type { GuideSection } from "#/core/GuideSection/type.ts"

const languages = { language: "en", fallbackLanguage: "en" }
const mutable = selectSections([] as GuideSection[], languages)
const frozen = selectSections([] as readonly Readonly<GuideSection>[], languages)
const deep = selectSections([] as DeepReadonly<Guide>["sections"], languages)

export type GuideSectionCases = [
  AssertEqual<typeof mutable, GuideSection[]>,
  AssertEqual<typeof frozen, Readonly<GuideSection>[]>,
  AssertEqual<typeof deep, DeepReadonly<GuideSection>[]>,
]

test("guideSectionAnchor puts the id under the guide prefix", () => {
  assert.equal(guideSectionAnchor("media"), "cutticat-guide-media")
})

test("selectSections takes the viewer language and fills gaps from the fallback", () => {
  const sections = [
    section("start", "en", 1),
    section("start", "ru", 1),
    section("media", "en", 2),
    section("users", "hy", 3),
  ]

  assert.deepEqual(names(selectSections(sections, { language: "ru", fallbackLanguage: "en" })), [
    "ru/start",
    "en/media",
  ])
})

test("selectSections sorts by order, then by id", () => {
  const sections = [section("b", "en", 2), section("c", "en", 1), section("a", "en", 2)]

  assert.deepEqual(names(selectSections(sections, languages)), ["en/c", "en/a", "en/b"])
})

test("selectSections returns the same objects in a new array", () => {
  const sections = [section("b", "en", 2), section("a", "en", 1)]
  const selected = selectSections(sections, languages)

  assert.deepEqual(names(sections), ["en/b", "en/a"])
  assert.equal(selected[0], sections[1])
})

// Helpers

/**
 * @param id - Section id.
 * @param language - Section language.
 * @param order - Section order.
 * @returns A section with an empty body.
 */
function section(id: string, language: string, order: number): GuideSection {
  return { id, language, order, title: id, body: "" }
}

/**
 * @param sections - Sections.
 * @returns `<language>/<id>` of each.
 */
function names(sections: readonly Readonly<GuideSection>[]): string[] {
  return sections.map(({ id, language }) => `${language}/${id}`)
}
