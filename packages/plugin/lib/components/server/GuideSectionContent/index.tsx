import type { I18nClient } from "@payloadcms/translations"
import type { Root } from "hast"
import { type Components, toJsxRuntime } from "hast-util-to-jsx-runtime"
import type { FC } from "react"
import { Fragment, jsx, jsxs } from "react/jsx-runtime"
import type { GuideElements } from "#/core/index.ts"
import { guideTranslations } from "#/plugin/i18n/index.ts"
import { GuideActions } from "./GuideActions/index.tsx"
import { GuideAlert } from "./GuideAlert/index.tsx"
import { GuideTable } from "./GuideTable/index.tsx"
import { GuideAction } from "./GuideAction.tsx"
import type { GuideElementProps } from "./GuideElementProps.ts"
import { GuideLink } from "./GuideLink.tsx"

/** Props of {@link GuideSectionContent}. */
export type GuideSectionContentProps = {
  /** Section body as a guide renderer returned it. */
  tree: Root
  /** Payload `i18n` of the viewer, for the alert titles. */
  i18n: I18nClient
}

/**
 * Body of one guide section, rendered on the server. Standard elements stay as they are, guide
 * elements become Payload-styled alerts and buttons, and paths inside the app navigate on the
 * client through the Payload router. A table scrolls sideways in its own box when it is wider
 * than the page.
 *
 * @param props - The section tree and the viewer `i18n`.
 * @returns React nodes of the body.
 */
export const GuideSectionContent: FC<GuideSectionContentProps> = ({ tree, i18n }) => {
  const t = guideTranslations.t(i18n)
  const guideComponents = {
    "guide-alert": props => <GuideAlert {...props} title={t(`alerts:${props.kind}`)} />,
    "guide-actions": GuideActions,
    "guide-action": GuideAction,
  } satisfies { [Tag in keyof GuideElements]: FC<GuideElementProps<Tag>> }

  return toJsxRuntime(tree, {
    Fragment,
    jsx,
    jsxs,
    // `Components` knows intrinsic HTML elements only, not the custom guide ones
    components: { a: GuideLink, table: GuideTable, ...guideComponents } as Partial<Components>,
  })
}
