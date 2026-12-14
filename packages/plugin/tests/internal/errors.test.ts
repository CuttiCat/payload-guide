import assert from "node:assert/strict"
import { test } from "node:test"
import { errorMessage } from "#/internal/errors.ts"

test("errorMessage returns the message of an error", () => {
  assert.equal(errorMessage(new TypeError("Bad value")), "Bad value")
})

test("errorMessage turns anything else into a string", () => {
  assert.equal(errorMessage("boom"), "boom")
  assert.equal(errorMessage(undefined), "undefined")
})

test("errorMessage returns the message of an object with Error in its prototype chain", () => {
  const error = Object.create(Error.prototype, { message: { value: "Parse error" } })

  assert.equal(errorMessage(error), "Parse error")
})
