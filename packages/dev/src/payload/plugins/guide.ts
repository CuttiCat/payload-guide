import Handlebars from "handlebars"
import { guidePlugin, HandlebarsGuidePreprocessor } from "@cutticat/payload-guide"
import { siteGuideDir, templateGuideDir } from "@/lib/paths"
import { isAdmin } from "@/payload/access"

/** Largest upload the guide promises; the sandbox has no upload limit of its own. */
const maxFileSize = 20 * 2 ** 20

const handlebars = Handlebars.create()

handlebars.registerHelper("bytes", (value: number, options: Handlebars.HelperOptions) =>
  new Intl.NumberFormat(options.data.section.language, {
    style: "unit",
    unit: "megabyte",
    maximumFractionDigits: 1,
  }).format(value / 2 ** 20)
)

/**
 * Editor guide: template sections in `guides/template/`, site sections and overrides in
 * `guides/site/`.
 * The `users` section is for admins only. Sections are Handlebars templates: `env.SITE_URL` falls
 * back to the dev server address, and `bytes` formats a size in the language of the section.
 */
export const guide = guidePlugin({
  dirs: [templateGuideDir, siteGuideDir],
  access: { section: { users: isAdmin } },
  preprocessor: new HandlebarsGuidePreprocessor({
    handlebars,
    data: () => ({
      env: { ...process.env, SITE_URL: process.env.SITE_URL ?? "http://localhost:3000" },
      media: { maxFileSize },
    }),
  }),
})
