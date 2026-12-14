import { z } from "zod"
import {
  FrontmatterFilesGuideReader,
  type GuidePreprocessor,
  type GuideReader,
  type GuideRenderer,
  MarkdownGuideRenderer,
} from "#/core/index.ts"
import { implementationSchema } from "#/internal/schemas.ts"
import { PluginAccessSchema } from "#/plugin/access/index.ts"

/**
 * Schema of the plugin options: `dirs` or `reader`, the rest optional. Parsing fills the
 * defaults and turns `dirs` into a reader: the output is what the plugin stores in
 * `config.custom`. Unknown keys are an error, so a typo does not go unnoticed.
 */
export const PluginOptionsSchema = z
  .strictObject({
    /**
     * What changes section text between reading and rendering, such as a
     * `VariablesGuidePreprocessor`. None by default: the text goes to the renderer as read.
     */
    preprocessor: implementationSchema<GuidePreprocessor>("preprocess").optional(),
    /** How a section body turns into a tree. Defaults to a {@link MarkdownGuideRenderer}. */
    renderer: implementationSchema<GuideRenderer>("render").default(
      () => new MarkdownGuideRenderer()
    ),
    /**
     * Who sees the guide and each section. Defaults to every user Payload lets into the admin
     * panel.
     */
    access: PluginAccessSchema.prefault({}),
  })
  .and(
    z.union([
      z.strictObject({
        /**
         * Content directories in override order, each laid out as
         * `<dir>/<language>/<section>.md`: a shortcut for a {@link FrontmatterFilesGuideReader}
         * of `.md` files. A relative path resolves against the working directory of the server
         * process when the config loads. At least one, none empty.
         */
        dirs: z.array(z.string().min(1)).min(1),
        reader: z.undefined().optional(),
      }),
      z.strictObject({
        /** Where sections come from, instead of `dirs`. */
        reader: implementationSchema<GuideReader>("read"),
        dirs: z.undefined().optional(),
      }),
    ])
  )
  .transform(options => {
    const reader: GuideReader =
      options.reader === undefined
        ? FrontmatterFilesGuideReader.byExtensions({ dirs: options.dirs, extensions: [".md"] })
        : options.reader

    const { preprocessor, renderer, access } = options

    return { reader, preprocessor, renderer, access }
  })

/** Options for {@link guidePlugin} as the user writes them. */
export type PluginOptions = z.input<typeof PluginOptionsSchema>

/**
 * Plugin options as {@link readPluginOptions} returns them: defaults filled and `dirs` turned
 * into a reader, as Payload's `SanitizedConfig` is to `Config`.
 */
export type SanitizedPluginOptions = z.output<typeof PluginOptionsSchema>
