import { guidePlugin } from "@cutticat/payload-guide"
import { siteGuideDir, templateGuideDir } from "@/lib/paths"
import { isAdmin } from "@/payload/access"

/**
 * Editor guide: template sections in `guides/template/`, site sections and overrides in
 * `guides/site/`.
 * The `users` section is for admins only.
 */
export const guide = guidePlugin({
  dirs: [templateGuideDir, siteGuideDir],
  access: { section: { users: isAdmin } },
})
