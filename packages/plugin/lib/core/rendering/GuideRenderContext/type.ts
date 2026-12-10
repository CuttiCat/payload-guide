import type { EntityType } from "payload"

/** What a rendered section depends on besides its content: the app and the viewer. */
export type GuideRenderContext = {
  /** `routes.admin` of the Payload config, such as `/admin`. Admin links resolve against it. */
  adminRoute: string
  /**
   * Whether the viewer may read a collection or global. A link to one they cannot read is
   * dropped from an action row and turns into plain text elsewhere.
   *
   * @param type - Whether the slug is a collection or a global.
   * @param slug - Collection or global slug, decoded as the router decodes it.
   * @returns `true` to keep the link.
   */
  canRead(type: EntityType, slug: string): boolean
}
