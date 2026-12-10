import type { PayloadRequest } from "payload"
import type { DeepReadonly } from "@cutticat/types"
import type { AccessRule } from "./schemas/common/AccessRule.ts"
import type { SectionAccessRule } from "./schemas/sections/SectionAccessRule.ts"

/** Options for {@link canReadGuide}. */
export type CanReadGuideOptions = {
  /** `access.guide` of the plugin options. */
  rule: AccessRule
  /** The current request. */
  req: PayloadRequest
}

/** Options for {@link canReadSection}. */
export type CanReadSectionOptions = {
  /** `access.section` of the plugin options. */
  rule: SectionAccessRule
  /** Section id. */
  sectionId: string
  /** The current request. */
  req: PayloadRequest
}

/**
 * Whether the request may open the guide page and see its nav link, by `access.guide`. Who
 * enters the admin panel at all is up to Payload, not this check.
 *
 * @param options - The guide rule and the request.
 * @returns Whether the guide is open. A function opens it only by returning `true`.
 * @throws What the rule function throws, as it is.
 */
export async function canReadGuide({
  rule,
  req,
}: DeepReadonly<CanReadGuideOptions, PayloadRequest>): Promise<boolean> {
  return allows(rule, req)
}

/**
 * Whether the request may see one section, by `access.section`. Check {@link canReadGuide}
 * first: an open section on a closed page stays hidden.
 *
 * @param options - The section rule, section id and the request.
 * @returns Whether the section is open. A section missing from a map is open; a function opens
 *   it only by returning `true`.
 * @throws What the rule function throws, as it is.
 */
export async function canReadSection({
  rule,
  sectionId,
  req,
}: DeepReadonly<CanReadSectionOptions, PayloadRequest>): Promise<boolean> {
  if (typeof rule === "boolean") return rule
  if (typeof rule === "function") return (await rule({ req, sectionId })) === true

  // `hasOwn` keeps an id like `toString` from reaching `Object.prototype`
  const sectionRule = Object.hasOwn(rule, sectionId) ? rule[sectionId] : undefined

  return sectionRule == null || allows(sectionRule, req)
}

// Helpers

/**
 * @param rule - Gate of the guide or of one section.
 * @param req - The current request.
 * @returns Whether `req` passes: `true`, or a function that returns `true`.
 */
async function allows(rule: AccessRule, req: PayloadRequest): Promise<boolean> {
  return typeof rule === "boolean" ? rule : (await rule({ req })) === true
}
