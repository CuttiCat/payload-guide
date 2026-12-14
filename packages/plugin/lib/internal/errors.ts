/**
 * Message of anything thrown, for problems and logs. A thrown non-error, such as a string from a
 * callback, becomes its string form. An object whose prototype chain has `Error` counts as an
 * error too: Handlebars throws such objects, and `Error.isError` rejects them.
 *
 * @param error - Anything thrown.
 * @returns `error.message` of an error, `String(error)` of anything else.
 */
export function errorMessage(error: unknown): string {
  return Error.isError(error) || error instanceof Error ? error.message : String(error)
}
