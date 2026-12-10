import { z } from "zod"
import { AccessRuleSchema } from "./common/AccessRule.ts"
import { SectionAccessRuleSchema } from "./sections/SectionAccessRule.ts"

/** Schema of {@link PluginAccess}. Both gates default to open. */
export const PluginAccessSchema = z.strictObject({
  /** Gate for the whole guide: the page and the nav link. Defaults to open. */
  guide: AccessRuleSchema.default(true),
  /** Gates for sections on an open page. Defaults to every section open. */
  section: SectionAccessRuleSchema.default(true),
})

/** Who sees the guide and each section, as the user writes it in `access`. */
export type PluginAccess = z.input<typeof PluginAccessSchema>

/** {@link PluginAccess} with defaults filled. */
export type SanitizedPluginAccess = z.output<typeof PluginAccessSchema>
