import assert from "node:assert/strict"
import { test } from "node:test"
import { z } from "zod"
import { functionSchema, implementationSchema } from "#/internal/schemas.ts"

test("functionSchema takes a function and rejects anything else", () => {
  const schema = functionSchema<() => void>()

  assert.equal(schema.safeParse(() => {}).success, true)
  for (const value of [null, undefined, {}, "f"])
    assert.equal(schema.safeParse(value).success, false)
})

test("implementationSchema takes an object with every method", () => {
  const schema = implementationSchema<{ read(): void; close(): void }>("read", "close")

  assert.equal(schema.safeParse({ read() {}, close() {} }).success, true)
  assert.equal(
    schema.safeParse(
      new (class {
        read() {}
        close() {}
      })()
    ).success,
    true
  )
})

test("implementationSchema rejects null, a non-object and a missing method by name", () => {
  const schema = implementationSchema<{ read(): void; close(): void }>("read", "close")

  for (const value of [null, () => {}, { read() {} }, { read() {}, close: true }]) {
    const result = schema.safeParse(value)
    assert.equal(result.success, false)
    assert.match(z.prettifyError(result.error ?? new z.ZodError([])), /read\(\), close\(\)/)
  }
})
