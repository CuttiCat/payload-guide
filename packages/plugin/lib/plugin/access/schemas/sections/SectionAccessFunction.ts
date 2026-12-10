import { functionSchema } from "#/internal/schemas.ts"
import type { AccessFunction } from "../common/AccessFunction.ts"

/** Schema of a {@link SectionAccessFunction}: checks only that the value is a function. */
export const SectionAccessFunctionSchema = functionSchema<SectionAccessFunction>()

/** Gate called for every section with its id, for apps where the id tells the level it needs. */
export type SectionAccessFunction = AccessFunction<{ sectionId: string }>
