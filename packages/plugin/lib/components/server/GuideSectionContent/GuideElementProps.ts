import type { ReactNode } from "react"
import type { GuideElements } from "#/core/index.ts"

/** Props of a guide element component: the element properties and its children. */
export type GuideElementProps<Tag extends keyof GuideElements> = GuideElements[Tag] & {
  children?: ReactNode
}
