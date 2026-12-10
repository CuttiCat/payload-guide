import assert from "node:assert/strict"
import { test } from "node:test"
import type { GuideSection } from "#/core/index.ts"
import { consistencyProblems } from "#/plugin/consistency.ts"

test("consistencyProblems names languages the admin panel lacks", () => {
  const problems = consistencyProblems({
    sections: [section("start", "en"), section("start", "eng"), section("media", "eng")],
    sectionRule: true,
    languages: ["en", "ru"],
  })

  assert.deepEqual(problems, [
    {
      source: "eng/start.md",
      message: '"eng" is not in i18n.supportedLanguages: its sections never show',
    },
  ])
})

test("consistencyProblems names map keys without a section", () => {
  const problems = consistencyProblems({
    sections: [section("users", "en")],
    sectionRule: { users: false, usres: false },
    languages: ["en"],
  })

  assert.deepEqual(problems, [{ source: "access.section", message: '"usres" names no section' }])
})

test("consistencyProblems lists languages before map keys", () => {
  const problems = consistencyProblems({
    sections: [section("users", "eng")],
    sectionRule: { usres: false },
    languages: ["en"],
  })

  assert.deepEqual(
    problems.map(({ source }) => source),
    ["eng/users.md", "access.section"]
  )
})

test("consistencyProblems finds nothing in a consistent guide or without a map", () => {
  const sections = [section("users", "en")]

  assert.deepEqual(
    consistencyProblems({ sections, sectionRule: { users: false }, languages: ["en"] }),
    []
  )
  assert.deepEqual(
    consistencyProblems({ sections, sectionRule: () => true, languages: ["en"] }),
    []
  )
})

// Helpers

/**
 * @param id - Section id.
 * @param language - Section language.
 * @returns A section with that id and language, read from `<language>/<id>.md`.
 */
function section(id: string, language: string): GuideSection {
  return { id, language, title: id, order: 1, body: "", source: `${language}/${id}.md` }
}
