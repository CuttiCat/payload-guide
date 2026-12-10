import { sqliteAdapter } from "@payloadcms/db-sqlite"
import { translations as supportedLanguages } from "@payloadcms/translations/all"
import { buildConfig } from "payload"
import { payloadDatabaseFile, payloadTypesFile, srcDir } from "@/lib/paths"
import { Media, Users } from "./collections/index"
import { Settings } from "./globals/index"
import { guide } from "./plugins/index"

// Constants

/** Seeded on boot: an admin who sees every guide section and an editor who does not. */
const devUsers = [
  { email: "dev@local.test", password: "devdevdev", role: "admin" },
  { email: "editor@local.test", password: "devdevdev", role: "editor" },
] as const

const secret = "payload-guide-dev-secret-value"

// Config

export default buildConfig({
  secret,
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: srcDir,
    },
  },
  i18n: {
    supportedLanguages,
  },
  typescript: {
    outputFile: payloadTypesFile,
  },
  graphQL: {
    disable: true,
  },
  db: sqliteAdapter({
    client: { url: `file:${payloadDatabaseFile}` },
    push: true,
  }),
  collections: [Users, Media],
  globals: [Settings],
  plugins: [guide],
  onInit: async payload => {
    for (const { email, password, role } of devUsers) {
      const where = { email: { equals: email } }
      const existing = await payload.find({ collection: "users", where, limit: 1 })

      if (existing.totalDocs === 0) {
        await payload.create({ collection: "users", data: { email, password, role } })
      } else {
        await payload.update({ collection: "users", where, data: { role } })
      }
    }
  },
})
