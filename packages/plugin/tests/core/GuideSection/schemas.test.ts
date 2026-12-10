import assert from "node:assert/strict"
import { test } from "node:test"
import { GuideSectionIdSchema } from "#/core/GuideSection/schemas.ts"

test("GuideSectionIdSchema takes lowercase words joined by single hyphens", () => {
  for (const id of ["media", "opening-hours", "faq2", "2fa"]) {
    assert.ok(GuideSectionIdSchema.safeParse(id).success, id)
  }

  for (const id of ["", "Media", "my section", "a--b", "-a", "a-", "a_b", "медиа"]) {
    assert.ok(!GuideSectionIdSchema.safeParse(id).success, id)
  }
})
