import path from "node:path"
import { fileURLToPath } from "node:url"

/** Package root (`packages/dev`, next to `package.json`). */
export const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")

/** Application `src/` directory. */
export const srcDir = path.join(projectRoot, "src")

/** SQLite file and uploads for the playground. */
export const dataDir = path.join(projectRoot, "data")

/** SQLite database path. */
export const payloadDatabaseFile = path.join(dataDir, "payload.db")

/** Uploads of the `media` collection. */
export const payloadMediaDir = path.join(dataDir, "media")

/** CMS root (`config.ts`, collections, generated types). */
export const payloadDir = path.join(srcDir, "payload")

/** Generated Payload collection types. */
export const payloadTypesFile = path.join(payloadDir, "types.ts")

/** Guide content: one directory per source, in override order. */
export const guidesDir = path.join(projectRoot, "guides")

/** Guide sections of the template. */
export const templateGuideDir = path.join(guidesDir, "template")

/** Guide sections of the site: new ones and overrides of the template. */
export const siteGuideDir = path.join(guidesDir, "site")
