import type { InitPageResult } from "payload"
import type { GuideRenderContext } from "./type.ts"

/**
 * Render context of the viewer of an admin page. A collection or global opens when the viewer
 * may read it (a `Where` result counts) and it is not hidden from them: the check Payload applies
 * to its own list and document views.
 *
 * @param page - `initPageResult` of an admin view, or its `req`, `permissions` and
 *   `visibleEntities`.
 * @returns The context to render guide sections with.
 */
export function guideRenderContext({
  req,
  permissions,
  visibleEntities,
}: Readonly<Pick<InitPageResult, "req" | "permissions" | "visibleEntities">>): GuideRenderContext {
  return {
    adminRoute: req.payload.config.routes.admin,
    canRead: (type, slug) =>
      // Truthy, as in Payload's list view: a `Where` result comes as `{ permission, where }`,
      // though the type says `true`
      Boolean(permissions[type]?.[slug]?.read) && visibleEntities[type].includes(slug),
  }
}
