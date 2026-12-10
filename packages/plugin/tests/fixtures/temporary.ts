import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import type { TestContext } from "node:test"

/**
 * Writes a guide directory that the test removes when it ends.
 *
 * @param t - Test context for the cleanup.
 * @param files - File content by path relative to the directory (`en/a.md`).
 * @returns The directory path.
 */
export async function temporaryGuide(
  t: TestContext,
  files: Readonly<Record<string, string>>
): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "guide-"))

  t.after(() => rm(dir, { recursive: true, force: true }))

  for (const [name, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(dir, name)), { recursive: true })
    await writeFile(path.join(dir, name), content)
  }

  return dir
}
