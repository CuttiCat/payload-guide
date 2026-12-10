import assert from "node:assert/strict"
import { test } from "node:test"
import { formatGuideProblem } from "#/core/GuideProblem/functions.ts"

test("formatGuideProblem puts the source before the message", () => {
  assert.equal(formatGuideProblem({ source: "en/a.md", message: "Bad" }), "en/a.md: Bad")
})

test("formatGuideProblem gives the message alone without a source", () => {
  assert.equal(formatGuideProblem({ message: "Bad" }), "Bad")
})
