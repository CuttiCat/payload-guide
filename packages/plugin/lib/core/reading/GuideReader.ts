import type { FullyUndefinable } from "@cutticat/types"
import type { Guide } from "../Guide.ts"

/** Options for {@link GuideReader.read}. */
export type GuideReadOptions = FullyUndefinable<{
  /** Stops reading; `read` rejects with the signal's reason. */
  signal: AbortSignal
}>

/**
 * Source of guide content: files on disk, a CMS, anything that yields sections. Where to read
 * from is the reader's own setting, passed to its constructor.
 */
export type GuideReader = {
  /**
   * Reads the whole guide: every section in every language.
   *
   * Content problems do not throw: an unreadable part goes to `problems` and the rest is
   * returned, so one broken section does not take the guide down. Throws only for what the
   * reader cannot recover from, such as an aborted `signal`.
   *
   * @param options - Abort signal.
   * @returns Sections and problems. Each section id at most once per language, overrides
   *   applied.
   * @throws {DOMException} When `signal` aborts: its `reason`, an `AbortError` unless the caller
   *   gave another one.
   */
  read(options?: GuideReadOptions): Promise<Guide>
}
