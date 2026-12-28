import type { Dirent } from "node:fs"
import { readdir, readFile, stat } from "node:fs/promises"
import path from "node:path"
import { z } from "zod"
import { parseFrontmatter } from "@cutticat/frontmatter"
import { type FindFilesInDir, findFilesByExtensions } from "@cutticat/fs-extras"
import type { DeepReadonly } from "@cutticat/types"
import { errorMessage } from "#/internal/errors.ts"
import type { GuideProblem } from "../GuideProblem/index.ts"
import { type GuideSection, GuideSectionIdSchema } from "../GuideSection/index.ts"
import type { Guide } from "../Guide.ts"
import type { GuideReader, GuideReadOptions } from "./GuideReader.ts"

// `find` in the options has this type, so a caller can name it without `@cutticat/fs-extras`
export type { FindFilesInDir } from "@cutticat/fs-extras"

/** Options for {@link FrontmatterFilesGuideReader}. */
export type FrontmatterFilesGuideReaderOptions = {
  /**
   * Content directories in override order, each laid out as `<dir>/<language>/<files>`. A section
   * in a later directory replaces the section with the same language and id from an earlier one.
   * A relative path resolves against the working directory of the process when the reader is
   * created.
   */
  dirs: string[]
  /**
   * Finds the section files in one language directory, such as `findFilesByExtensions` of
   * `@cutticat/fs-extras`. Paths it returns are read as they are.
   */
  find: FindFilesInDir
}

/** Options for {@link FrontmatterFilesGuideReader.byExtensions}. */
export type FrontmatterFilesGuideReaderByExtensionsOptions = Pick<
  FrontmatterFilesGuideReaderOptions,
  "dirs"
> & {
  /** File extensions of sections, with or without a dot: `.md`, `mdx`. Case is ignored. */
  extensions: string[]
}

/**
 * Reads section files with a YAML frontmatter from `<dir>/<language>/`. Which files are sections
 * is up to `find`; {@link FrontmatterFilesGuideReader.byExtensions} picks them by extension.
 *
 * The section id is the file name without its extension. The frontmatter holds `title`
 * (non-empty string), `order` (finite number) and an optional `summary` (string; a blank one
 * counts as none); any other key is a problem, so a typo does not go unnoticed. The body is the
 * rest of the file as it is: the reader does not know its format, the renderer does.
 *
 * Only directories count at the language level, a symbolic link to one included, and hidden ones
 * (`.git`) do not. A content directory that does not exist counts as empty, so a directory for
 * sections a site does not have yet can stay in `dirs`. An unreadable directory, a file name
 * that is not a section id ({@link GuideSectionIdSchema}), a missing or invalid frontmatter and a
 * second file with the same id in one language directory become problems; the rest is read.
 */
export class FrontmatterFilesGuideReader implements GuideReader {
  // Static

  /** Frontmatter keys, checked strictly. */
  static readonly #frontmatterSchema = z.strictObject({
    title: z.string().trim().min(1),
    order: z.number(),
    summary: z
      .string()
      .trim()
      .nullish()
      .transform(value => value || undefined),
  })

  /**
   * Reader of the files with the given extensions in each language directory.
   *
   * @param options - Content directories and file extensions.
   * @returns A new reader.
   *
   * @example
   * ```typescript
   * const reader = FrontmatterFilesGuideReader.byExtensions({
   *   dirs: [guideDir],
   *   extensions: [".md"],
   * })
   * ```
   */
  static byExtensions({
    dirs,
    extensions,
  }: DeepReadonly<FrontmatterFilesGuideReaderByExtensionsOptions>): FrontmatterFilesGuideReader {
    // A copy, as the constructor copies `dirs`: a later change of the caller's array is not seen
    const ownExtensions = [...extensions]

    return new FrontmatterFilesGuideReader({
      dirs,
      find: dir => findFilesByExtensions(dir, ownExtensions),
    })
  }

  // Fields

  readonly #dirs: readonly string[]
  readonly #find: FindFilesInDir

  // Constructor

  /**
   * Creates a reader of `dirs` that lists section files with `find`.
   *
   * @param options - Content directories and the file search.
   */
  constructor({ dirs, find }: DeepReadonly<FrontmatterFilesGuideReaderOptions>) {
    this.#dirs = dirs.map(dir => path.resolve(dir))
    this.#find = find
  }

  // Methods

  /** @inheritdoc */
  async read({ signal }: Readonly<GuideReadOptions> = {}): Promise<Guide> {
    const find = this.#find
    const sections = new Map<string, GuideSection>()
    const problems: GuideProblem[] = []

    for (const dir of this.#dirs) {
      for (const languageDir of await languageDirs(dir)) {
        const language = path.basename(languageDir)
        const seen = new Map<string, string>()

        for (const file of await sectionFiles(languageDir)) {
          signal?.throwIfAborted()

          const id = path.parse(file).name
          const idResult = GuideSectionIdSchema.safeParse(id)

          if (!idResult.success) {
            problems.push({
              source: file,
              message: `"${id}": ${idResult.error.issues[0]?.message}`,
            })
            continue
          }

          const first = seen.get(id)

          if (first != null) {
            problems.push({ source: file, message: `Same section id "${id}" as ${first}` })
            continue
          }

          seen.set(id, file)

          try {
            sections.set(`${language}/${id}`, await readSection(file, { id, language }))
          } catch (error) {
            if (signal?.aborted) throw signal.reason
            problems.push({ source: file, message: errorMessage(error) })
          }
        }
      }
    }

    // An abort after the last read still rejects
    signal?.throwIfAborted()

    return { sections: [...sections.values()], problems }

    // Helpers

    /**
     * @param dir - Content directory.
     * @returns Paths of its language directories, links to directories included and hidden ones
     *   left out, in code unit order, the same in every locale; none for a directory that does
     *   not exist, and none after recording a problem.
     */
    async function languageDirs(dir: string): Promise<string[]> {
      signal?.throwIfAborted()

      let entries: Dirent[]

      try {
        entries = await readdir(dir, { withFileTypes: true })
      } catch (error) {
        if (signal?.aborted) throw signal.reason
        if (Error.isError(error) && Reflect.get(error, "code") === "ENOENT") return []
        problems.push({ source: dir, message: `Directory cannot be read: ${errorMessage(error)}` })
        return []
      }

      const paths = await Promise.all(
        entries.map(async entry => {
          if (entry.name.startsWith(".")) return []

          const entryPath = path.join(dir, entry.name)
          return (await isDirectory(entry, entryPath)) ? [entryPath] : []
        })
      )

      return paths.flat().toSorted()
    }

    /**
     * @param entry - Directory entry.
     * @param entryPath - Its path.
     * @returns Whether it is a directory or a symbolic link to one; a broken link is not.
     */
    async function isDirectory(entry: Dirent, entryPath: string): Promise<boolean> {
      if (!entry.isSymbolicLink()) return entry.isDirectory()

      try {
        return (await stat(entryPath)).isDirectory()
      } catch {
        return false
      }
    }

    /**
     * @param dir - Language directory.
     * @returns Paths that `find` returned in code unit order; none after recording a problem.
     */
    async function sectionFiles(dir: string): Promise<string[]> {
      signal?.throwIfAborted()

      try {
        return (await find(dir)).toSorted()
      } catch (error) {
        if (signal?.aborted) throw signal.reason
        problems.push({ source: dir, message: `Files cannot be found: ${errorMessage(error)}` })
        return []
      }
    }

    /**
     * @param file - Section file.
     * @param fields - Section id and language, known from the file path.
     * @returns The section.
     * @throws {Error} When the file cannot be read; the cause is the error of `readFile`.
     * @throws {FrontmatterError} When the frontmatter is missing, is not YAML or does not match
     *   the frontmatter schema.
     */
    async function readSection(
      file: string,
      { id, language }: Readonly<Pick<GuideSection, "id" | "language">>
    ): Promise<GuideSection> {
      let content: string

      try {
        content = await readFile(file, { encoding: "utf8", signal })
      } catch (error) {
        throw new Error(`File cannot be read: ${errorMessage(error)}`, { cause: error })
      }

      const { data, body } = parseFrontmatter(content, {
        schema: FrontmatterFilesGuideReader.#frontmatterSchema,
      })
      const { title, order, summary } = data

      return { id, language, source: file, title, order, summary, body }
    }
  }
}
