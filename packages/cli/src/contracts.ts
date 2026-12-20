import { z } from 'zod'

const token = z.string().regex(/^[A-Za-z0-9_-]{1,60}$/)
const text = z.string().max(200)
const route = z.string().regex(/^\/(?!\/)[^?#\\]*$/)
export const configuration = z
  .object({
    baseUrl: z
      .string()
      .url()
      .refine((value) => {
        const u = new URL(value)
        return (
          ['http:', 'https:'].includes(u.protocol) &&
          !u.username &&
          !u.password &&
          !u.search &&
          !u.hash
        )
      }, 'Use an HTTP(S) URL without credentials, query or hash'),
    scan: z
      .object({
        maxPages: z.number().int().min(1).max(1000).default(100),
        maxDepth: z.number().int().min(0).max(20).default(5),
        include: z.array(z.string()).default(['/**']),
        exclude: z.array(z.string()).default(['/logout', '/payment/**']),
        respectRobotsTxt: z.boolean().default(true),
        settleMs: z.number().int().min(0).max(30000).default(400),
        timeoutMs: z.number().int().min(1000).max(120000).default(15000),
        routes: z.array(route).default([]),
      })
      .strict()
      .default({}),
    privacy: z
      .object({
        ignoreInputValues: z.literal(true).default(true),
        excludeSelectors: z.array(z.string().min(1)).default([]),
      })
      .strict()
      .default({}),
    output: z.string().min(1).default('.agentify'),
    profiles: z
      .record(token, z.object({ storageState: z.string().min(1) }).strict())
      .default({}),
    sources: z.array(z.string()).default([]),
    overrides: z.string().default('agentify.overrides.json'),
  })
  .strict()
export type Config = z.input<typeof configuration>
export function defineConfig(config: Config) {
  return config
}

const metadata = z.object({
  source: z.enum(['browser', 'developer', 'ast', 'inferred']),
  confidence: z.number().min(0).max(1),
})
const page = metadata.extend({
  route,
  title: text,
  fingerprint: z.string().length(64),
})
const element = metadata.extend({
  id: text.min(1),
  route,
  role: text,
  name: text,
  description: text,
  enabled: z.boolean(),
  visible: z.boolean(),
  context: text,
  locators: z.array(text),
  relationships: z.record(text),
  validation: z.record(text),
  action: text,
  aria: z.record(text),
})
const edge = metadata.extend({ id: text, from: route, to: route })
const workflow = metadata.extend({
  id: text,
  route,
  title: text,
  targets: z.array(text),
  verified: z.literal(false),
})
export const findings = metadata.extend({
  kind: z.enum(['route', 'field', 'hint', 'action']),
  value: text,
  file: text,
  line: z.number().int().positive(),
})
export const overrides = z
  .object({
    elements: z
      .array(
        z
          .object({
            id: text,
            route,
            name: text.optional(),
            description: text.optional(),
          })
          .strict(),
      )
      .default([]),
  })
  .strict()
export const manifest = z
  .object({
    version: z.literal(1),
    profile: token,
    baseUrl: z.string().url(),
    pages: z.array(page).min(1),
    elements: z.array(element),
    navigation: z.array(edge),
    workflows: z.array(workflow),
    staticFindings: z.array(findings),
  })
  .strict()
  .superRefine((m, ctx) => {
    const routes = new Set(m.pages.map((p) => p.route))
    const ids = new Set<string>()
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message })
    if (routes.size !== m.pages.length) fail('Duplicate page')
    for (const e of m.elements) {
      const key = e.route + '#' + e.id
      if (!routes.has(e.route) || ids.has(key))
        fail('Unknown route or duplicated element ' + key)
      ids.add(key)
    }
    for (const edge of m.navigation)
      if (!ids.has(edge.from + '#' + edge.id)) fail('Navigation source missing')
    for (const w of m.workflows)
      if (w.targets.some((t) => !ids.has(w.route + '#' + t)))
        fail('Missing workflow target')
  })
export type Manifest = z.infer<typeof manifest>
