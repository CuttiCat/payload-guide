/**
 * Message of anything thrown, for problems and logs. A thrown non-error, such as a string from a
 * callback, becomes its string form.
 *
 * @param error - Anything thrown.
 * @returns `error.message` of an error, `String(error)` of anything else.
 */
export function errorMessage(error: unknown): string {
  return Error.isError(error) ? error.message : String(error)
}
