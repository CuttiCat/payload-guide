import { z } from "zod"
import { AccessFunctionSchema } from "./AccessFunction.ts"

/** Schema of an {@link AccessRule}. */
export const AccessRuleSchema = z.union([z.boolean(), AccessFunctionSchema], {
  error: "Expected true, false or a function ({ req })",
})

/** Gate: `true` or `false` for everyone, or a function that decides per request. */
export type AccessRule = z.infer<typeof AccessRuleSchema>
