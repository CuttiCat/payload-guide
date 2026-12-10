import type { FullyUndefinable } from "@cutticat/types"

/**
 * Something a reader could not read: a directory, a file, an invalid frontmatter. The reader
 * skips that part and goes on, so one broken file does not take the guide down.
 */
export type GuideProblem = {
  /** What is wrong, such as `Same section id "media" as en/media.md`. */
  message: string
} & FullyUndefinable<{
  /** Where: a file path, a URL, an id. Same meaning as `GuideSection.source`. */
  source: string
}>
