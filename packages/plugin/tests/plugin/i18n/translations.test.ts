import { test } from "node:test"
import { assertCompleteTranslations } from "@cutticat/payload-i18n"
import { guideTranslations } from "#/plugin/i18n/translations.ts"

test("guideTranslations are complete for every Payload language", async () => {
  await assertCompleteTranslations(guideTranslations)
})
