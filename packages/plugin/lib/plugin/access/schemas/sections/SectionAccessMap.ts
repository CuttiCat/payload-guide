import { z } from "zod"
import { GuideSectionIdSchema } from "#/core/index.ts"
import { AccessRuleSchema } from "../common/AccessRule.ts"

/** Schema of a {@link SectionAccessMap}. */
export const SectionAccessMapSchema = z.record(GuideSectionIdSchema, AccessRuleSchema)

/**
 * Gates keyed by section id, see `GuideSection.id`; a key that is not an id is an error. Missing
 * keys are readable.
 */
export type SectionAccessMap = z.infer<typeof SectionAccessMapSchema>
