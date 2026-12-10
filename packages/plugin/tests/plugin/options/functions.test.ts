import assert from "node:assert/strict"
import { test } from "node:test"
import type { Config } from "payload"
import { readPluginOptions, storePluginOptions } from "#/plugin/options/functions.ts"

test("storePluginOptions fills defaults and keeps other custom entries", () => {
  const config: Pick<Config, "custom"> = { custom: { other: 1 } }
  const stored = storePluginOptions({ dirs: ["/guide"] }, config)

  assert.deepEqual(stored.access, { guide: true, section: true })
  assert.deepEqual(config.custom, { other: 1, "@cutticat/payload-guide": stored })
})

test("storePluginOptions keeps access functions for readPluginOptions", () => {
  const guide = () => true
  const config = {}

  storePluginOptions({ dirs: ["guide"], access: { guide } }, config)

  assert.equal(readPluginOptions(config).access.guide, guide)
})

test("storePluginOptions names the invalid option and stores nothing", () => {
  const config = {}

  assert.throws(
    () => storePluginOptions({ dirs: ["guide"], access: { guide: "yes" } } as never, config),
    /^Error: @cutticat\/payload-guide: invalid options:\n.*\n.*at access\.guide/
  )
  assert.deepEqual(config, {})
})

test("readPluginOptions throws without the plugin", () => {
  assert.throws(() => readPluginOptions({ custom: {} }), /guidePlugin is not in config\.plugins/)
})

test("readPluginOptions rejects an invalid stored entry", () => {
  const config = { custom: { "@cutticat/payload-guide": { dirs: "/guide" } } }

  assert.throws(() => readPluginOptions(config), /invalid options:/)
})
