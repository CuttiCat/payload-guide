import { z } from "zod"

/**
 * Schema of a section id: lowercase words of Latin letters and digits joined by single hyphens,
 * such as `opening-hours`. The shape keeps the page anchor a valid HTML id and leaves `--` free
 * for the ids inside a section, such as its footnotes.
 */
export const GuideSectionIdSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
  error: "Expected a section id: lowercase words joined by single hyphens",
})
