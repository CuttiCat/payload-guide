import type { PayloadRequest } from "payload"
import type { DeepReadonly } from "@cutticat/types"
import type { Guide } from "../Guide.ts"

/** What a preprocessor may depend on besides the guide: the request of the viewer. */
export type GuidePreprocessContext = {
  /** The current request: its user, locale and admin i18n. */
  req: PayloadRequest
}

/**
 * Changes section text between reading and rendering, whatever the body format: fills in
 * variables, expands a template language. It sees the whole guide, so a problem it finds goes
 * with the reader's problems.
 */
export type GuidePreprocessor = {
  /**
   * Preprocesses every section of every language for one viewer. Called on every page view.
   *
   * Content problems do not throw: a part it cannot process stays as it is and goes to
   * `problems`, so one broken section does not take the guide down.
   *
   * @param guide - What the reader returned. Not mutated.
   * @param context - The request of the viewer.
   * @returns A new guide: processed sections, and the reader's problems followed by its own.
   */
  preprocess(guide: DeepReadonly<Guide>, context: Readonly<GuidePreprocessContext>): Guide
}
