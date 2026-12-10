import type { CollectionConfig } from "payload"
import { payloadMediaDir } from "@/lib/paths"

/** Upload collection that the guide links to. */
export const Media: CollectionConfig = {
  slug: "media",
  upload: { staticDir: payloadMediaDir },
  fields: [{ name: "alt", type: "text" }],
}
