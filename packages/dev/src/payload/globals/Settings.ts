import type { GlobalConfig } from "payload"
import { isAdmin } from "@/payload/access"

/** Admin-only global: the editor sees links to it as plain text and no button. */
export const Settings: GlobalConfig = {
  slug: "settings",
  access: { read: isAdmin, update: isAdmin },
  fields: [{ name: "siteName", type: "text" }],
}
