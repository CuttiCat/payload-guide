import type { Config } from "payload"
import { z } from "zod"
import type { DeepReadonly } from "@cutticat/types"
import { slug } from "../constants.ts"
import {
  type PluginOptions,
  PluginOptionsSchema,
  type SanitizedPluginOptions,
} from "./schemas/index.ts"

/**
 * Checks plugin options, fills the defaults and stores the result in `config.custom`, where
 * {@link readPluginOptions} finds it. Other `custom` entries stay. The reader, the renderer and
 * access functions are kept by reference: they cannot be cloned.
 *
 * @param options - Options as the user writes them. Not mutated.
 * @param config - Payload config being built. Mutated: `custom` is replaced with a new object.
 * @returns The stored options with defaults filled.
 * @throws {Error} When the options do not match.
 */
export function storePluginOptions(
  options: DeepReadonly<PluginOptions>,
  config: Pick<Config, "custom">
): SanitizedPluginOptions {
  const parsed = parse(options)
  config.custom = { ...config.custom, [slug]: parsed }
  return parsed
}

/**
 * Reads the options that {@link storePluginOptions} put in `config.custom`.
 *
 * @param config - Payload config, built (`payload.config`) or being built.
 * @returns The stored options with defaults filled.
 * @throws {Error} When the plugin is not in `config.plugins` or the stored entry is invalid.
 */
export function readPluginOptions(
  config: Readonly<Pick<Config, "custom">>
): SanitizedPluginOptions {
  const stored: unknown = config.custom?.[slug]
  if (stored == null) throw new Error(`${slug}: guidePlugin is not in config.plugins`)
  return parse(stored)
}

// Helpers

/**
 * @param options - Value to check.
 * @returns The options with defaults filled.
 * @throws {Error} When the value does not match.
 */
function parse(options: unknown): SanitizedPluginOptions {
  const result = PluginOptionsSchema.safeParse(options)

  if (!result.success) {
    throw new Error(`${slug}: invalid options:\n${z.prettifyError(result.error)}`)
  }

  return result.data
}
