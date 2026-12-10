import type { FC } from "react"
import type { GuideElementProps } from "../GuideElementProps.ts"
import "./index.css"

/** Props of {@link GuideActions}: the buttons. */
export type GuideActionsProps = GuideElementProps<"guide-actions">

/**
 * A row of buttons.
 *
 * @param props - The buttons.
 * @returns The row.
 */
export const GuideActions: FC<GuideActionsProps> = ({ children }) => (
  <div className="cutticat-guide-actions">{children}</div>
)
