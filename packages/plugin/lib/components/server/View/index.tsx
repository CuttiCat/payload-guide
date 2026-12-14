import { DefaultTemplate } from "@payloadcms/next/templates"
import { Gutter, SetStepNav } from "@payloadcms/ui"
import { notFound, redirect } from "next/navigation.js"
import type { AdminViewServerProps, PayloadRequest } from "payload"
import { formatAdminURL } from "payload/shared"
import type { Root } from "hast"
import type { FC, ReactElement } from "react"
import type { DeepReadonly } from "@cutticat/types"
import {
  formatGuideProblem,
  type GuideProblem,
  type GuideSection,
  guideRenderContext,
  guideSectionAnchor,
  selectSections,
} from "#/core/index.ts"
import { canReadGuide, canReadSection } from "#/plugin/access/index.ts"
import { guideTranslations } from "#/plugin/i18n/index.ts"
import { readPluginOptions } from "#/plugin/options/index.ts"
import { consistencyProblems } from "#/plugin/consistency.ts"
import { viewKey, viewPath } from "#/plugin/constants.ts"
import { errorMessage } from "#/internal/errors.ts"
import { GuideSectionContent } from "../GuideSectionContent/index.tsx"
import "./index.css"

/** Props of {@link View}: Payload view props. */
export type ViewProps = AdminViewServerProps

/**
 * Admin view with the guide: every section the viewer may read on one page, with a table of
 * contents on the side. Sections are not collapsible, so the browser's find works on the whole
 * guide. A section missing in the admin language comes from the admin fallback language.
 *
 * Sections are read, and preprocessed when the options have a preprocessor, on every view. What
 * the reader or the preprocessor reported, a section the renderer failed on and what does not
 * fit together (a language the admin panel lacks, an `access.section` key without a
 * section) go to the Payload log as a warning while the rest of the guide still shows. A viewer
 * for whom the guide is closed gets the admin 404. Custom admin views skip Payload's sign-in
 * redirect, so the view redirects to sign-in itself; the redirect keeps the guide path but not
 * its query.
 *
 * @param props - Payload view props.
 * @returns The guide inside the admin template.
 */
export const View: FC<ViewProps> = async ({
  initPageResult,
  params,
  searchParams,
  viewActions,
}): Promise<ReactElement> => {
  const { locale, permissions, req, visibleEntities } = initPageResult
  const { i18n, payload } = req

  if (!permissions.canAccessAdmin) redirectUnauthorized(req)

  const { access, reader, preprocessor, renderer } = readPluginOptions(payload.config)

  if (!(await canReadGuide({ rule: access.guide, req }))) notFound()

  const readGuide = await reader.read()
  const guide = preprocessor == null ? readGuide : preprocessor.preprocess(readGuide, { req })
  const problems = [
    ...guide.problems,
    ...consistencyProblems({
      sections: guide.sections,
      sectionRule: access.section,
      languages: Object.keys(payload.config.i18n.supportedLanguages),
    }),
  ]

  const context = guideRenderContext(initPageResult)
  const sections = renderSections(await readableSections(guide.sections))

  if (problems.length > 0) payload.logger.warn(problemsMessage(problems))

  const t = guideTranslations.t(i18n)
  const pageTitle = t("navLabel")

  return (
    <DefaultTemplate
      i18n={i18n}
      payload={payload}
      permissions={permissions}
      req={req}
      viewType={viewKey}
      // A copy, as Payload's own views pass it: React 19 fails on the object from initPageResult
      visibleEntities={{ ...visibleEntities }}
      {...(locale == null ? {} : { locale })}
      {...(params == null ? {} : { params })}
      {...(searchParams == null ? {} : { searchParams })}
      {...(req.user == null ? {} : { user: req.user })}
      {...(viewActions == null ? {} : { viewActions })}
    >
      <SetStepNav nav={[{ label: pageTitle }]} />
      <Gutter className="cutticat-guide">
        <h1>{pageTitle}</h1>
        {sections.length === 0 ? (
          <p>{t("empty")}</p>
        ) : (
          <div className="cutticat-guide__layout">
            <nav aria-label={t("contents")} className="cutticat-guide__toc">
              <ol>
                {sections.map(({ section }) => (
                  <li key={section.id}>
                    <a href={`#${guideSectionAnchor(section.id)}`}>{section.title}</a>
                  </li>
                ))}
              </ol>
            </nav>
            <div className="cutticat-guide__sections">
              {sections.map(({ section, tree }) => (
                <section
                  className="cutticat-guide__section"
                  id={guideSectionAnchor(section.id)}
                  key={section.id}
                >
                  <h2>{section.title}</h2>
                  {section.summary != null && (
                    <p className="cutticat-guide__summary">{section.summary}</p>
                  )}
                  <GuideSectionContent i18n={i18n} tree={tree} />
                </section>
              ))}
            </div>
          </div>
        )}
      </Gutter>
    </DefaultTemplate>
  )

  // Helpers

  /**
   * @param sections - Sections of every language.
   * @returns Sections of the viewer language that the viewer may read, in page order.
   */
  async function readableSections(
    sections: readonly Readonly<GuideSection>[]
  ): Promise<Readonly<GuideSection>[]> {
    const selected = selectSections(sections, {
      language: i18n.language,
      fallbackLanguage: i18n.fallbackLanguage,
    })
    const readable = await Promise.all(
      selected.map(({ id }) => canReadSection({ rule: access.section, sectionId: id, req }))
    )

    return selected.filter((_, index) => readable[index])
  }

  /**
   * Renders sections and skips one the renderer fails on, with a problem: one broken file does
   * not take the page down.
   *
   * @param sections - Sections to show, in page order.
   * @returns Each section that rendered, with its tree.
   */
  function renderSections(
    sections: readonly Readonly<GuideSection>[]
  ): { section: Readonly<GuideSection>; tree: Root }[] {
    return sections.flatMap(section => {
      try {
        return [{ section, tree: renderer.render(section, context) }]
      } catch (error) {
        problems.push({ source: section.source, message: `Not rendered: ${errorMessage(error)}` })
        return []
      }
    })
  }
}

// Helpers

/**
 * @param problems - What the reader skipped and what does not fit together.
 * @returns A log message with one line per problem.
 */
function problemsMessage(problems: DeepReadonly<GuideProblem[]>): string {
  const lines = problems.map(problem => `- ${formatGuideProblem(problem)}`)
  return `Guide problems:\n${lines.join("\n")}`
}

/**
 * Sends a viewer who may not use the admin panel to sign-in, or to the unauthorized page when
 * they are signed in, and back to the guide afterwards.
 *
 * @param req - The current request.
 * @returns Never: Next.js ends the render with the redirect.
 */
function redirectUnauthorized(req: PayloadRequest): never {
  const { config } = req.payload
  const adminRoute = config.routes.admin
  const target = req.user == null ? config.admin.routes.login : config.admin.routes.unauthorized
  const destination = formatAdminURL({ adminRoute, path: target, relative: true })
  const guide = formatAdminURL({ adminRoute, path: viewPath, relative: true })
  // A login route may carry its own query, as in Payload's `handleAuthRedirect`
  const [pathname, query] = destination.split("?", 2)
  const search = new URLSearchParams(query)

  search.set("redirect", guide)
  redirect(`${pathname}?${search}`)
}
