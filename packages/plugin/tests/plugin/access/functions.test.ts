import assert from "node:assert/strict"
import { describe, test } from "node:test"
import type { PayloadRequest } from "payload"
import { canReadGuide, canReadSection } from "#/plugin/access/functions.ts"

// Access functions only pass the request on
const req = {} as PayloadRequest

describe("canReadGuide", () => {
  test("follows a boolean", async () => {
    assert.equal(await canReadGuide({ rule: true, req }), true)
    assert.equal(await canReadGuide({ rule: false, req }), false)
  })

  test("asks a function with the request and opens only on true", async () => {
    const asked: unknown[] = []
    const rule = (args: { req: PayloadRequest }) => {
      asked.push(args)
      return true
    }

    assert.equal(await canReadGuide({ rule, req }), true)
    assert.deepEqual(asked, [{ req }])
    assert.equal(await canReadGuide({ rule: async () => false, req }), false)
    assert.equal(await canReadGuide({ rule: (() => "yes") as never, req }), false)
  })
})

describe("canReadSection", () => {
  test("follows a boolean for every section", async () => {
    assert.equal(await canReadSection({ rule: true, sectionId: "a", req }), true)
    assert.equal(await canReadSection({ rule: false, sectionId: "a", req }), false)
  })

  test("asks a function with the request and the section id", async () => {
    const asked: unknown[] = []
    const rule = (args: { req: PayloadRequest; sectionId: string }) => {
      asked.push(args)
      return args.sectionId !== "server"
    }

    assert.equal(await canReadSection({ rule, sectionId: "media", req }), true)
    assert.equal(await canReadSection({ rule, sectionId: "server", req }), false)
    assert.deepEqual(asked, [
      { req, sectionId: "media" },
      { req, sectionId: "server" },
    ])
  })

  test("looks a section up in a map and leaves a missing one open", async () => {
    const rule = { server: false, billing: async () => true }

    assert.equal(await canReadSection({ rule, sectionId: "server", req }), false)
    assert.equal(await canReadSection({ rule, sectionId: "billing", req }), true)
    assert.equal(await canReadSection({ rule, sectionId: "media", req }), true)
    assert.equal(await canReadSection({ rule, sectionId: "toString", req }), true)
  })

  test("asks a function in a map with the request only", async () => {
    const asked: unknown[] = []
    const rule = { media: (args: { req: PayloadRequest }) => asked.push(args) > 0 }

    assert.equal(await canReadSection({ rule, sectionId: "media", req }), true)
    assert.deepEqual(asked, [{ req }])
  })

  test("passes on what a rule function throws", async () => {
    const error = new Error("boom")
    const rule = () => Promise.reject(error)

    await assert.rejects(canReadSection({ rule, sectionId: "media", req }), error)
  })
})
