import { Button } from "@payloadcms/ui"
import type { FC } from "react"
import type { GuideElementProps } from "./GuideElementProps.ts"
import { isAppPath } from "./links.ts"

/** Props of {@link GuideAction}: the target, whether it is another site, and the label. */
export type GuideActionProps = GuideElementProps<"guide-action">

/**
 * A Payload button: a path inside the app navigates on the client, the rest is a plain link.
 *
 * @param props - The target, whether it opens in a new tab, and the label.
 * @returns The button.
 */
export const GuideAction: FC<GuideActionProps> = ({ href, external, children }) => {
  const look = { buttonStyle: "secondary", margin: false, size: "small" } as const

  return isAppPath(href) ? (
    <Button {...look} el="link" to={href}>
      {children}
    </Button>
  ) : (
    <Button {...look} el="anchor" newTab={external} url={href}>
      {children}
    </Button>
  )
}
