import assert from "node:assert/strict"
import { test } from "node:test"
import { EntityType, type PayloadRequest } from "payload"
import { guideRenderContext } from "#/core/rendering/GuideRenderContext/functions.ts"

test("guideRenderContext takes the admin route from the config", () => {
  assert.equal(context().adminRoute, "/cms")
})

test("guideRenderContext allows what the viewer may read and sees", () => {
  const { canRead } = context()

  assert.equal(canRead(EntityType.collection, "posts"), true)
  assert.equal(canRead(EntityType.global, "site"), true)
})

test("guideRenderContext allows what the viewer reads through a Where result", () => {
  assert.equal(context().canRead(EntityType.collection, "own"), true)
})

test("guideRenderContext refuses what the viewer may not read", () => {
  const { canRead } = context()

  assert.equal(canRead(EntityType.collection, "users"), false)
  assert.equal(canRead(EntityType.collection, "unknown"), false)
})

test("guideRenderContext refuses what is hidden from the viewer", () => {
  assert.equal(context().canRead(EntityType.collection, "hidden"), false)
})

// Helpers

/**
 * @returns Context of a viewer who reads `posts`, `hidden` and `site`, reads `own` through a
 *   `Where`, has `hidden` out of sight and no read access to `users`.
 */
function context() {
  return guideRenderContext({
    // Only the admin route of the config is read
    req: { payload: { config: { routes: { admin: "/cms" } } } } as PayloadRequest,
    permissions: {
      collections: {
        posts: { fields: {}, read: true },
        hidden: { fields: {}, read: true },
        users: { fields: {} },
        // What Payload puts here for a `Where` result, unlike its type
        own: { fields: {}, read: { permission: true, where: { owner: { equals: 1 } } } as never },
      },
      globals: { site: { fields: {}, read: true } },
    },
    visibleEntities: { collections: ["posts", "users", "own"], globals: ["site"] },
  })
}
