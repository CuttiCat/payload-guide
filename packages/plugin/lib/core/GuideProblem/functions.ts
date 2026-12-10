import type { GuideProblem } from "./type.ts"

/**
 * One line about a problem for a log or an error message.
 *
 * @param problem - The problem.
 * @returns `<source>: <message>`, or the message alone when the source is unknown.
 */
export function formatGuideProblem({ source, message }: Readonly<GuideProblem>): string {
  return source == null ? message : `${source}: ${message}`
}
