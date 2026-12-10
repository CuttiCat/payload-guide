import type { Plugin } from "payload"
import type { DeepReadonly } from "@cutticat/types"
import { guideTranslations } from "./i18n/index.ts"
import { type PluginOptions, storePluginOptions } from "./options/index.ts"
import { slug, viewKey, viewPath } from "./constants.ts"

/**
 * Payload plugin that adds an editor guide to the admin panel: a page at `<routes.admin>/guide`
 * and a nav link. Sections are read on every page view, so an edited file shows up on reload;
 * nothing is read when the config loads. The plugin checks the options and stores them in
 * `config.custom`, so invalid options fail the config build with the problem named.
 *
 * The plugin function mutates the config it gets: it stores the options in `custom`, adds the
 * translations to `i18n`, the view to `admin.components.views` and the link to
 * `admin.components.afterNavLinks`. Add it once: a second copy adds a second nav link.
 *
 * @param options - Where sections come from, the renderer and access.
 * @returns A Payload plugin function. It rejects when the options do not match.
 */
export function guidePlugin(options: DeepReadonly<PluginOptions>): Plugin {
  const componentsModule = `${slug}/components/server`
  const plugin: Plugin = async config => {
    storePluginOptions(options, config)
    await guideTranslations.apply(config)

    config.admin ??= {}
    config.admin.components ??= {}
    config.admin.components.views = {
      ...config.admin.components.views,
      [viewKey]: {
        Component: `${componentsModule}#View`,
        exact: true,
        // Payload builds a custom view's tab title from this static meta, without the admin
        // language
        meta: { title: "Guide" },
        path: viewPath,
      },
    }
    config.admin.components.afterNavLinks = [
      ...(config.admin.components.afterNavLinks ?? []),
      `${componentsModule}#NavLink`,
    ]

    return config
  }

  plugin.slug = slug

  return plugin
}
