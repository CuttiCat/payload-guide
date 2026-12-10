import assert from "node:assert/strict"
import { test } from "node:test"
import type { Config } from "payload"
import { readPluginOptions } from "#/plugin/options/index.ts"
import { guidePlugin } from "#/plugin/plugin.ts"

test("guidePlugin adds the view and the nav link and keeps what the app has", async () => {
  const config = await guidePlugin({ dirs: ["guide"] })(
    appConfig({
      admin: {
        components: {
          views: { other: { Component: "app#Other", path: "/other" } },
          afterNavLinks: ["app#Link"],
        },
      },
    })
  )

  assert.deepEqual(config.admin?.components?.views, {
    other: { Component: "app#Other", path: "/other" },
    cutticatGuide: {
      Component: "@cutticat/payload-guide/components/server#View",
      exact: true,
      meta: { title: "Guide" },
      path: "/guide",
    },
  })
  assert.deepEqual(config.admin?.components?.afterNavLinks, [
    "app#Link",
    "@cutticat/payload-guide/components/server#NavLink",
  ])
})

test("guidePlugin stores the options for the view and the nav link", async () => {
  const config = await guidePlugin({ dirs: ["guide"], access: { guide: false } })(appConfig())

  assert.equal(readPluginOptions(config).access.guide, false)
})

test("guidePlugin fails the config build on invalid options", async () => {
  await assert.rejects(
    async () => guidePlugin({ dirs: "/guide" } as never)(appConfig()),
    /invalid options/
  )
})

test("guidePlugin names the plugin by the package", () => {
  assert.equal(guidePlugin({ dirs: ["guide"] }).slug, "@cutticat/payload-guide")
})

test("guidePlugin adds its strings to every supported language", async () => {
  const config = await guidePlugin({ dirs: ["guide"] })(
    appConfig({ i18n: { supportedLanguages: { en: {} as never, ru: {} as never } } })
  )
  const translations = config.i18n?.translations as Record<string, { cutticat: unknown }>

  assert.deepEqual(
    Object.entries(translations).map(([language, messages]) => [
      language,
      (messages.cutticat as { guide: { navLabel: string } }).guide.navLabel,
    ]),
    [
      ["en", "Guide"],
      ["ru", "Руководство"],
    ]
  )
})

// Helpers

/**
 * @param parts - Config parts of the app.
 * @returns A config with those parts; the plugin reads only `admin`, `custom` and `i18n`.
 */
function appConfig(parts: Partial<Config> = {}): Config {
  return parts as Config
}
