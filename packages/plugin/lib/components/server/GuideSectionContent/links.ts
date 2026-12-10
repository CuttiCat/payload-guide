/**
 * @param href - Link target.
 * @returns Whether it is a path inside the app, which the Payload router can navigate to.
 */
export function isAppPath(href: string): boolean {
  return href.startsWith("/") && !href.startsWith("//")
}
