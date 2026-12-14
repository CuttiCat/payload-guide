import { guidePlugin, VariablesGuidePreprocessor } from "@cutticat/payload-guide"
import { siteGuideDir, templateGuideDir } from "@/lib/paths"
import { isAdmin } from "@/payload/access"

/**
 * Editor guide: template sections in `guides/template/`, site sections and overrides in
 * `guides/site/`.
 * The `users` section is for admins only. `{{ SITE_URL }}` in the sections comes from the env,
 * with the dev server address when it is not set.
 */
export const guide = guidePlugin({
  dirs: [templateGuideDir, siteGuideDir],
  access: { section: { users: isAdmin } },
  preprocessor: new VariablesGuidePreprocessor({
    variables: { ...process.env, SITE_URL: process.env.SITE_URL ?? "http://localhost:3000" },
  }),
})
