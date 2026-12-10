import type { ComponentProps, FC } from "react"
import "./index.css"

/** Props of {@link GuideTable}: table attributes and rows from the tree. */
export type GuideTableProps = ComponentProps<"table">

/**
 * A table in a box that scrolls sideways. The table itself keeps its display, so screen readers
 * still read it as a table.
 *
 * @param props - Table attributes and rows from the tree.
 * @returns The table in its box.
 */
export const GuideTable: FC<GuideTableProps> = props => (
  <div className="cutticat-guide-table">
    <table {...props} />
  </div>
)
