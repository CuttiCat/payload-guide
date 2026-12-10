import type { PayloadRequest } from "payload"

/**
 * Whether the request comes from an admin.
 *
 * @param args - Payload access arguments.
 * @returns `true` for a user with `role: "admin"`.
 */
export function isAdmin({ req }: { req: PayloadRequest }): boolean {
  return req.user?.role === "admin"
}
