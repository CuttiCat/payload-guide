import type { FC } from "react"
import type { GuideElementProps } from "../GuideElementProps.ts"
import "./index.css"

/** Props of {@link GuideAlert}: the element properties and the title in the admin language. */
export type GuideAlertProps = GuideElementProps<"guide-alert"> & { title: string }

/**
 * A GitHub alert: a bar and a title in the color of its kind. The title names the kind in words,
 * so the alert does not rely on color alone.
 *
 * @param props - The kind, the title and the body.
 * @returns The alert.
 */
export const GuideAlert: FC<GuideAlertProps> = ({ kind, title, children }) => (
  <div className={`cutticat-guide-alert cutticat-guide-alert--${kind}`}>
    <p className="cutticat-guide-alert__title">{title}</p>
    {children}
  </div>
)
