import { Link } from "@payloadcms/ui"
import { headers } from "next/headers.js"
import { createLocalReq, type PayloadRequest, type ServerProps } from "payload"
import { formatAdminURL } from "payload/shared"
import type { FC, ReactElement } from "react"
import { canReadGuide } from "#/plugin/access/index.ts"
import { viewKey, viewPath } from "#/plugin/constants.ts"
import { guideTranslations } from "#/plugin/i18n/index.ts"
import { readPluginOptions } from "#/plugin/options/index.ts"

/** Props of {@link NavLink}: Payload nav props. */
export type NavLinkProps = ServerProps

/**
 * Sidebar link to the guide, with the markup of Payload collection links: an indicator and a
 * non-link row on the guide page itself. Renders nothing when the guide is closed for the viewer.
 *
 * Payload does not pass `req` to nav components, so the link builds one for the access rule with
 * `createLocalReq` from the request headers, the locale, the admin i18n and the user, like
 * Payload's `initReq` does for admin pages. Its `pathname` is not the current page, so a rule
 * should not decide by URL.
 *
 * @param props - Payload nav props.
 * @returns The link, or `null` when the guide is closed.
 */
export const NavLink: FC<NavLinkProps> = async ({
  i18n,
  locale,
  payload,
  user,
  viewType,
}): Promise<ReactElement | null> => {
  const { access } = readPluginOptions(payload.config)
  const requestHeaders = await headers()
  const req = await createLocalReq(
    {
      req: {
        headers: requestHeaders,
        host: requestHeaders.get("host") ?? "",
        // Payload's `initReq` puts the admin i18n on `req` too
        i18n: i18n as unknown as PayloadRequest["i18n"],
      },
      ...(locale == null ? {} : { locale: locale.code }),
      ...(user == null ? {} : { user }),
    },
    payload
  )

  if (!(await canReadGuide({ rule: access.guide, req }))) return null

  const href = formatAdminURL({
    adminRoute: payload.config.routes.admin,
    path: viewPath,
    relative: true,
  })
  const label = guideTranslations.t(i18n, "navLabel")
  const isCurrent = viewType === viewKey
  const content = (
    <>
      {isCurrent && <div className="nav__link-indicator" />}
      <span className="nav__link-label">{label}</span>
    </>
  )

  return isCurrent ? (
    <div className="nav__link">{content}</div>
  ) : (
    <Link className="nav__link" href={href} prefetch={false}>
      {content}
    </Link>
  )
}
