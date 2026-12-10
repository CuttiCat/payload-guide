import type { PayloadRequest } from "payload"
import { functionSchema } from "#/internal/schemas.ts"

/** Schema of an {@link AccessFunction}: checks only that the value is a function. */
export const AccessFunctionSchema = functionSchema<AccessFunction>()

/**
 * Gate that decides per request. Takes one args object, like Payload access functions, so an
 * app rule `({ req }) => boolean` passes as is. Only `true` opens the gate: a Payload `Where`
 * means nothing for the guide and does not compile here.
 *
 * @typeParam T - Arguments besides `req`, such as the section id.
 */
export type AccessFunction<T extends object = object> = (
  args: { req: PayloadRequest } & T
) => boolean | Promise<boolean>
