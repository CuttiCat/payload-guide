import { Link } from "@payloadcms/ui"
import type { ComponentProps, FC } from "react"
import { isAppPath } from "./links.ts"

/** Props of {@link GuideLink}: anchor attributes from the tree. */
export type GuideLinkProps = ComponentProps<"a">

/**
 * Link in a section body. A path inside the app navigates on the client through the Payload
 * `Link`, which takes the only attribute such a link can have in the tree, `title`; anchors,
 * `mailto:` and other sites stay plain anchors with every attribute of the tree.
 *
 * @param props - Anchor attributes from the tree.
 * @returns The link.
 */
export const GuideLink: FC<GuideLinkProps> = ({ href = "", title, children, ...rest }) =>
  isAppPath(href) ? (
    <Link href={href} prefetch={false} {...(title == null ? {} : { title })}>
      {children}
    </Link>
  ) : (
    <a {...rest} href={href} title={title}>
      {children}
    </a>
  )
