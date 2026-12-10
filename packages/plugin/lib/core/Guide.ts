import type { GuideProblem } from "./GuideProblem/index.ts"
import type { GuideSection } from "./GuideSection/index.ts"

/** Everything a reader read: sections in every language and what it could not read. */
export type Guide = {
  /**
   * Sections of every language, each id at most once per language. Overrides are already
   * applied. Order is not significant: picking a language and sorting is up to the caller.
   */
  sections: GuideSection[]
  /** Parts the reader skipped; empty when everything was read. */
  problems: GuideProblem[]
}
