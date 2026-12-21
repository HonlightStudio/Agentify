import * as v from 'valibot'
import type { Privacy } from './dom'
import type { Character } from './mascot'
export type Step = {
  target: string
  message: string
  waitFor?: 'click' | 'change' | 'navigation' | 'element' | 'next' | 'submit'
  route?: string
  mode?: 'highlight' | 'spotlight'
  optional?: boolean
  when?: () => boolean
  complete?: () => boolean
  canAdvance?: () => boolean
  next?: () => number
  timeout?: number
}
export type Flow = {
  id: string
  title: string
  description?: string
  version?: number
  steps: Step[]
}
export type Config = Privacy & {
  brand?: string
  endpoint?: string
  language?: 'en' | 'fa'
  theme?: 'auto' | 'dark' | 'light'
  mascot?: Character
  highlightColor?: string
  mode?: 'highlight' | 'spotlight'
  translations?: Record<string, string>
  budget?: number
  timeout?: number
  router?: (changed: () => void) => () => void
}
export type Tool<T> = {
  name: string
  description: string
  parameters: Record<string, unknown>
  requireConfirmation?: boolean
  execute: (parameters: T, signal: AbortSignal) => unknown
}
const str = v.pipe(v.string(), v.minLength(1), v.maxLength(2048))
const positive = v.pipe(v.number(), v.integer(), v.minValue(1))
export function validateConfig(c: Config) {
  v.parse(
    v.object({
      language: v.optional(v.picklist(['en', 'fa'])),
      theme: v.optional(v.picklist(['dark', 'light', 'auto'])),
      maxElements: v.optional(positive),
      budget: v.optional(positive),
      timeout: v.optional(positive),
    }),
    c,
  )
  if (typeof c.mascot === 'object' && c.mascot) {
    const m = c.mascot
    if (m.size !== undefined && (!Number.isFinite(m.size) || m.size < 24 || m.size > 160))
      throw Error('Mascot size must be 24–160')
    for (const src of [m.image, ...Object.values(m.assets ?? {})])
      if (src && !['http:', 'https:', 'blob:'].includes(new URL(src, location.href).protocol))
        throw Error('Invalid asset')
  }
  if (c.endpoint && !['https:', 'http:'].includes(new URL(c.endpoint, location.href).protocol))
    throw Error('Invalid endpoint')
  c.excludeSelectors?.forEach((s) => document.querySelector(s))
}
export function validateFlow(f: Flow) {
  v.parse(
    v.object({
      id: str,
      title: str,
      version: v.optional(positive),
      steps: v.pipe(
        v.array(
          v.object({
            target: str,
            message: str,
            waitFor: v.optional(
              v.picklist(['click', 'change', 'navigation', 'element', 'next', 'submit']),
            ),
            timeout: v.optional(positive),
            route: v.optional(v.pipe(str, v.regex(/^\/(?![\/\\])[^\\]*$/))),
          }),
        ),
        v.minLength(1),
      ),
    }),
    f,
  )
}
const message = str
export const response = v.variant('type', [
  v.strictObject({ type: v.picklist(['explain', 'ask_user', 'complete']), message }),
  v.strictObject({
    type: v.literal('request_tool'),
    message,
    name: str,
    parameters: v.record(v.string(), v.unknown()),
  }),
  v.strictObject({ type: v.literal('start_flow'), message, flowId: str }),
  v.strictObject({
    type: v.literal('guide'),
    message,
    steps: v.pipe(
      v.array(
        v.strictObject({
          action: v.picklist([
            'highlight',
            'spotlight',
            'scroll_to',
            'show_tooltip',
            'wait_for_click',
            'wait_for_change',
            'wait_for_navigation',
            'wait_for_element',
          ]),
          targetId: str,
          instruction: str,
          waitFor: v.picklist(['click', 'change', 'navigation', 'element']),
        }),
      ),
      v.minLength(1),
      v.maxLength(20),
    ),
  }),
])
export const parseResponse = (data: unknown) => v.parse(response, data)
export function match(flows: Flow[], text: string) {
  const parts = (t: string): string[] => t.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
  const query = parts(text)
  const ranked = flows
    .map((f) => ({
      f,
      n:
        parts(f.title).filter((w) => query.includes(w) && w.length > 2).length +
        (f.title.toLowerCase() === text.toLowerCase() ? 100 : 0),
    }))
    .sort((a, b) => b.n - a.n)
  return ranked[0]?.n && ranked[0].n !== ranked[1]?.n ? ranked[0].f : undefined
}
