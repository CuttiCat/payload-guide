import assert from "node:assert/strict"
import { symlink } from "node:fs/promises"
import path from "node:path"
import { describe, test } from "node:test"
import { FrontmatterFilesGuideReader } from "#/core/reading/FrontmatterFilesGuideReader.ts"
import { temporaryGuide } from "#tests/fixtures/temporary.ts"

const media = "---\ntitle: Media\norder: 2\nsummary: Pictures\n---\n\n### Upload\n"

describe("FrontmatterFilesGuideReader", () => {
  test("read returns every section of every language with its fields", async t => {
    const dir = await temporaryGuide(t, {
      "en/media.md": media,
      "ru/media.md": "---\ntitle: Медиа\norder: 2\n---\nТекст\n",
    })
    const guide = await markdown([dir]).read()

    assert.deepEqual(guide, {
      sections: [
        {
          id: "media",
          language: "en",
          source: path.join(dir, "en/media.md"),
          title: "Media",
          order: 2,
          summary: "Pictures",
          body: "\n### Upload\n",
        },
        {
          id: "media",
          language: "ru",
          source: path.join(dir, "ru/media.md"),
          title: "Медиа",
          order: 2,
          summary: undefined,
          body: "Текст\n",
        },
      ],
      problems: [],
    })
  })

  test("read lets a later directory replace a section of the same language and id", async t => {
    const template = await temporaryGuide(t, { "en/media.md": media, "en/start.md": media })
    const site = await temporaryGuide(t, {
      "en/media.md": "---\ntitle: Site media\norder: 1\n---\n",
    })
    const { sections } = await markdown([template, site]).read()

    assert.deepEqual(
      sections.map(({ id, title }) => [id, title]),
      [
        ["media", "Site media"],
        ["start", "Media"],
      ]
    )
  })

  test("byExtensions keeps only language directories and files with the extension", async t => {
    const dir = await temporaryGuide(t, {
      "README.md": media,
      "en/notes.txt": "x",
      "en/nested/deep.md": media,
      "en/folder.md/inner.md": media,
      "en/media.md": media,
      "en/upper.MD": media,
    })
    const guide = await markdown([dir]).read()

    assert.deepEqual(
      guide.sections.map(({ id }) => id),
      ["media", "upper"]
    )
    assert.deepEqual(guide.problems, [])
  })

  test("read turns an empty or blank summary into undefined", async t => {
    const dir = await temporaryGuide(t, {
      "en/a.md": "---\ntitle: A\norder: 1\nsummary:\n---\n",
      "en/b.md": '---\ntitle: B\norder: 2\nsummary: "  "\n---\n',
    })
    const { sections } = await markdown([dir]).read()

    assert.deepEqual(
      sections.map(({ summary }) => summary),
      [undefined, undefined]
    )
  })

  test("read turns unreadable parts into problems and keeps the rest", async t => {
    const dir = await temporaryGuide(t, {
      "en/media.md": media,
      "en/none.md": "### No frontmatter\n",
      "en/yaml.md": "---\ntitle: [\n---\n",
      "en/keys.md": "---\ntitle: ''\norder: .inf\nhidden: true\n---\n",
    })
    const notDir = path.join(dir, "en/media.md")
    const guide = await markdown([dir, notDir]).read()

    assert.deepEqual(
      guide.sections.map(({ id }) => id),
      ["media"]
    )
    assert.deepEqual(
      guide.problems.map(({ source }) => source),
      [
        path.join(dir, "en/keys.md"),
        path.join(dir, "en/none.md"),
        path.join(dir, "en/yaml.md"),
        notDir,
      ]
    )

    const [keys, none, yaml, directory] = guide.problems.map(({ message }) => message)

    assert.match(keys ?? "", /^Frontmatter does not match the schema: /)
    assert.match(keys ?? "", /title: /)
    assert.match(keys ?? "", /order: /)
    assert.match(keys ?? "", /hidden/)
    assert.match(none ?? "", /^Frontmatter must open the text with a "---" line/)
    assert.match(yaml ?? "", /^Frontmatter is not valid YAML: /)
    assert.match(directory ?? "", /^Directory cannot be read: /)
  })

  test("read takes a content directory that does not exist as empty", async t => {
    const dir = await temporaryGuide(t, { "en/media.md": media })
    const guide = await markdown([dir, path.join(dir, "missing")]).read()

    assert.deepEqual(
      guide.sections.map(({ id }) => id),
      ["media"]
    )
    assert.deepEqual(guide.problems, [])
  })

  test("read reports a file that cannot be read", async t => {
    const dir = await temporaryGuide(t, { "en/media.md": media })
    const reader = new FrontmatterFilesGuideReader({
      dirs: [dir],
      find: languageDir => [path.join(languageDir, "missing.md")],
    })
    const { problems } = await reader.read()

    assert.equal(problems.length, 1)
    assert.match(problems[0]?.message ?? "", /^File cannot be read: ENOENT/)
  })

  test("read resolves relative directories when the reader is created", async t => {
    const dir = await temporaryGuide(t, { "en/media.md": media })
    const cwd = process.cwd()

    t.after(() => process.chdir(cwd))
    process.chdir(dir)

    const reader = markdown(["."])

    process.chdir(cwd)

    assert.deepEqual(
      (await reader.read()).sections.map(({ id }) => id),
      ["media"]
    )
  })

  test("read rejects with the reason of an aborted signal", async t => {
    const dir = await temporaryGuide(t, { "en/media.md": media })
    const reason = new Error("stop")

    await assert.rejects(markdown([dir]).read({ signal: AbortSignal.abort(reason) }), reason)
  })

  test("read does not see a later change of the dirs array", async t => {
    const dir = await temporaryGuide(t, { "en/media.md": media })
    const dirs = [dir]
    const reader = markdown(dirs)

    // A file, which would be a problem if the reader saw it
    dirs.push(path.join(dir, "en/media.md"))

    assert.deepEqual((await reader.read()).problems, [])
  })

  test("byExtensions does not see a later change of the extensions array", async t => {
    const dir = await temporaryGuide(t, { "en/media.md": media, "en/notes.txt": media })
    const extensions = [".md"]
    const reader = FrontmatterFilesGuideReader.byExtensions({ dirs: [dir], extensions })

    extensions.push(".txt")

    const { sections } = await reader.read()

    assert.deepEqual(
      sections.map(({ id }) => id),
      ["media"]
    )
  })

  test("read takes the files that find returns and strips any extension from the id", async t => {
    const dir = await temporaryGuide(t, {
      "en/01-start.txt": "---\ntitle: Start\norder: 1\n---\nPlain text\n",
      "en/media.md": media,
    })
    const reader = new FrontmatterFilesGuideReader({
      dirs: [dir],
      find: languageDir => [path.join(languageDir, "01-start.txt")],
    })
    const { sections } = await reader.read()

    assert.deepEqual(
      sections.map(({ id, body }) => [id, body]),
      [["01-start", "Plain text\n"]]
    )
  })

  test("read reports a file name that is not a section id and keeps the rest", async t => {
    const dir = await temporaryGuide(t, { "en/media.md": media, "en/My Media.md": media })
    const guide = await markdown([dir]).read()

    assert.deepEqual(
      guide.sections.map(({ id }) => id),
      ["media"]
    )
    assert.deepEqual(guide.problems, [
      {
        source: path.join(dir, "en/My Media.md"),
        message: '"My Media": Expected a section id: lowercase words joined by single hyphens',
      },
    ])
  })

  test("read follows a link to a language directory and skips a broken one", async t => {
    const shared = await temporaryGuide(t, { "en/media.md": media })
    const dir = await temporaryGuide(t, {})

    await symlink(path.join(shared, "en"), path.join(dir, "en"))
    await symlink(path.join(shared, "missing"), path.join(dir, "ru"))

    const guide = await markdown([dir]).read()

    assert.deepEqual(
      guide.sections.map(({ id, language }) => [id, language]),
      [["media", "en"]]
    )
    assert.deepEqual(guide.problems, [])
  })

  test("read rejects with the reason of a signal aborted during the read", async t => {
    const dir = await temporaryGuide(t, { "en/media.md": media, "ru/media.md": media })
    const controller = new AbortController()
    const reason = new Error("stop")
    const reader = new FrontmatterFilesGuideReader({
      dirs: [dir],
      find: languageDir => {
        controller.abort(reason)
        return [path.join(languageDir, "media.md")]
      },
    })

    await assert.rejects(reader.read({ signal: controller.signal }), reason)
  })

  test("read rejects with the abort reason when find fails after an abort", async t => {
    const dir = await temporaryGuide(t, { "en/media.md": media })
    const controller = new AbortController()
    const reason = new Error("stop")
    const reader = new FrontmatterFilesGuideReader({
      dirs: [dir],
      find: () => {
        controller.abort(reason)
        throw new Error("find failed")
      },
    })

    await assert.rejects(reader.read({ signal: controller.signal }), reason)
  })

  test("read rejects with the abort reason when reading a file fails after an abort", async t => {
    const dir = await temporaryGuide(t, { "en/media.md": media })
    const controller = new AbortController()
    const reason = new Error("stop")
    const reader = new FrontmatterFilesGuideReader({
      dirs: [dir],
      find: languageDir => {
        // After the loop checks the signal, while the file is being read
        queueMicrotask(() => controller.abort(reason))
        return [path.join(languageDir, "media.md")]
      },
    })

    await assert.rejects(reader.read({ signal: controller.signal }), reason)
  })

  test("read skips hidden directories at the language level", async t => {
    const dir = await temporaryGuide(t, { "en/media.md": media, ".git/media.md": media })
    const { sections } = await markdown([dir]).read()

    assert.deepEqual(
      sections.map(({ language }) => language),
      ["en"]
    )
  })

  test("read reports a second file with the same id in one language directory", async t => {
    const dir = await temporaryGuide(t, { "en/media.md": media, "en/media.mdx": media })
    const guide = await FrontmatterFilesGuideReader.byExtensions({
      dirs: [dir],
      extensions: [".md", "mdx"],
    }).read()

    assert.deepEqual(
      guide.sections.map(({ source }) => source),
      [path.join(dir, "en/media.md")]
    )
    assert.deepEqual(guide.problems, [
      {
        source: path.join(dir, "en/media.mdx"),
        message: `Same section id "media" as ${path.join(dir, "en/media.md")}`,
      },
    ])
  })

  test("read turns a failing find into a problem of that directory", async t => {
    const dir = await temporaryGuide(t, { "en/media.md": media, "ru/media.md": media })
    const reader = new FrontmatterFilesGuideReader({
      dirs: [dir],
      find: languageDir => {
        if (languageDir.endsWith("ru")) throw new Error("boom")
        return [path.join(languageDir, "media.md")]
      },
    })
    const guide = await reader.read()

    assert.deepEqual(
      guide.sections.map(({ language }) => language),
      ["en"]
    )
    assert.deepEqual(guide.problems, [
      { source: path.join(dir, "ru"), message: "Files cannot be found: boom" },
    ])
  })
})

// Helpers

/**
 * @param dirs - Content directories.
 * @returns A reader of `.md` files.
 */
function markdown(dirs: readonly string[]): FrontmatterFilesGuideReader {
  return FrontmatterFilesGuideReader.byExtensions({ dirs, extensions: [".md"] })
}
