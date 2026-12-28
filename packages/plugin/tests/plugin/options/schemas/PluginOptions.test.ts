import assert from "node:assert/strict"
import { test } from "node:test"
import type { AssertEqual } from "@cutticat/types"
import {
  FrontmatterFilesGuideReader,
  type GuidePreprocessor,
  type GuideReader,
  type GuideRenderer,
  MarkdownGuideRenderer,
} from "#/core/index.ts"
import type {
  AccessRule,
  PluginAccess,
  SanitizedPluginAccess,
  SectionAccessRule,
} from "#/plugin/access/index.ts"
import {
  type PluginOptions,
  PluginOptionsSchema,
  type SanitizedPluginOptions,
} from "#/plugin/options/schemas/PluginOptions.ts"
import { temporaryGuide } from "#tests/fixtures/temporary.ts"

export type PluginOptionsCases = [
  AssertEqual<SanitizedPluginOptions["reader"], GuideReader>,
  AssertEqual<SanitizedPluginOptions["renderer"], GuideRenderer>,
  AssertEqual<SanitizedPluginOptions["preprocessor"], GuidePreprocessor | undefined>,
  AssertEqual<SanitizedPluginOptions["access"], { guide: AccessRule; section: SectionAccessRule }>,
  AssertEqual<SanitizedPluginOptions["access"], SanitizedPluginAccess>,
  AssertEqual<PluginOptions["access"], PluginAccess | undefined>,
  AssertEqual<
    PluginOptions["access"],
    { guide?: AccessRule | undefined; section?: SectionAccessRule | undefined } | undefined
  >,
]

const reader: GuideReader = { read: async () => ({ sections: [], problems: [] }) }
const renderer: GuideRenderer = { render: () => ({ type: "root", children: [] }) }
const preprocessor: GuidePreprocessor = { preprocess: () => ({ sections: [], problems: [] }) }

// @ts-expect-error -- `dirs` and `reader` together
const _both: PluginOptions = { dirs: ["guide"], reader }
// @ts-expect-error -- neither `dirs` nor `reader`
const _neither: PluginOptions = {}

test("PluginOptionsSchema turns dirs into a reader of .md files", async t => {
  const dir = await temporaryGuide(t, {
    "en/start.md": "---\ntitle: Start\norder: 1\n---\nHello",
    "en/notes.txt": "skipped",
  })
  const options = PluginOptionsSchema.parse({ dirs: [dir] })
  const { sections } = await options.reader.read()

  assert.ok(options.reader instanceof FrontmatterFilesGuideReader)
  assert.deepEqual(
    sections.map(({ id }) => id),
    ["start"]
  )
})

test("PluginOptionsSchema fills every default", () => {
  const { preprocessor, renderer, access } = PluginOptionsSchema.parse({ reader })

  assert.equal(preprocessor, undefined)
  assert.ok(renderer instanceof MarkdownGuideRenderer)
  assert.deepEqual(access, { guide: true, section: true })
  assert.deepEqual(PluginOptionsSchema.parse({ reader, access: { guide: false } }).access, {
    guide: false,
    section: true,
  })
})

test("PluginOptionsSchema keeps the implementations and access functions as they are", () => {
  const guide = () => true
  const section = ({ sectionId }: { sectionId: string }) => sectionId !== "server"
  const options = PluginOptionsSchema.parse({
    reader,
    preprocessor,
    renderer,
    access: { guide, section },
  })

  assert.equal(options.reader, reader)
  assert.equal(options.preprocessor, preprocessor)
  assert.equal(options.renderer, renderer)
  assert.equal(options.access.guide, guide)
  assert.equal(options.access.section, section)
})

test("PluginOptionsSchema parses its own output to the same options", () => {
  const options = PluginOptionsSchema.parse({ dirs: ["guide"] })
  const again = PluginOptionsSchema.parse(options)

  assert.equal(again.reader, options.reader)
  assert.equal(again.renderer, options.renderer)
})

test("PluginOptionsSchema expects either dirs or reader", () => {
  assert.equal(PluginOptionsSchema.safeParse({}).success, false)
  assert.equal(PluginOptionsSchema.safeParse({ dirs: ["guide"], reader }).success, false)
})

test("PluginOptionsSchema expects at least one directory, none empty", () => {
  assert.equal(PluginOptionsSchema.safeParse({ dirs: [] }).success, false)
  assert.equal(PluginOptionsSchema.safeParse({ dirs: [""] }).success, false)
})

test("PluginOptionsSchema names the shapes of a section rule it rejects", () => {
  const result = PluginOptionsSchema.safeParse({
    dirs: ["guide"],
    access: { section: { Users: true } },
  })

  assert.match(String(result.error?.message), /a map of section ids/)
})

test("PluginOptionsSchema rejects an implementation without its method", () => {
  assert.equal(PluginOptionsSchema.safeParse({ reader: {} }).success, false)
  assert.equal(PluginOptionsSchema.safeParse({ reader, renderer: { read() {} } }).success, false)
  assert.equal(PluginOptionsSchema.safeParse({ reader, preprocessor: {} }).success, false)
})

test("PluginOptionsSchema rejects unknown keys", () => {
  assert.equal(PluginOptionsSchema.safeParse({ dirs: ["guide"], hidden: [] }).success, false)
  assert.equal(
    PluginOptionsSchema.safeParse({ dirs: ["guide"], access: { sections: {} } }).success,
    false
  )
})
