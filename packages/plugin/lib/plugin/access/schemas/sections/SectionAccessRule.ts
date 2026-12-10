import { z } from "zod"
import { SectionAccessFunctionSchema } from "./SectionAccessFunction.ts"
import { SectionAccessMapSchema } from "./SectionAccessMap.ts"

/** Schema of a {@link SectionAccessRule}. */
export const SectionAccessRuleSchema = z.union(
  [z.boolean(), SectionAccessFunctionSchema, SectionAccessMapSchema],
  {
    // A failed union says only "Invalid input"; this names the shapes it takes
    error:
      "Expected true, false, a function ({ req, sectionId }) or a map of section ids " +
      "(lowercase words joined by single hyphens) to true, false or ({ req })",
  }
)

/**
 * Gates for sections: `true` or `false` for every section, one {@link SectionAccessFunction}
 * called per section, or a {@link SectionAccessMap} by section id.
 */
export type SectionAccessRule = z.infer<typeof SectionAccessRuleSchema>
