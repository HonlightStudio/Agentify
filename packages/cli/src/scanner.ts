import { chromium } from 'playwright'
import { minimatch } from 'minimatch'
import robotsParser from 'robots-parser'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile, mkdir, writeFile, rename } from 'node:fs/promises'
import { join } from 'node:path'
import {
  configuration,
  manifest,
  overrides,
  type Config,
  type Manifest,
} from './contracts.js'
import { extract } from './extract.js'
import { analyzeSources, type SourceAdapter } from './source.js'

export async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, 'utf8'))
}
export function directory(input: Config, profile = 'public') {
  const cfg = configuration.parse(input)
  if (profile === 'public') return cfg.output
  if (
    !/^[a-zA-Z0-9_-]+$/.test(profile) ||
    !Object.hasOwn(cfg.profiles, profile)
  )
    throw Error('Unknown role profile')
  return join(cfg.output, 'profiles', profile)
}

export async function scanSite(
  input: Config,
  options: {
    profile?: string
    update?: boolean
    progress?: (message: string) => void
    adapters?: SourceAdapter[]
  } = {},
) {
  const profile = options.profile ?? 'public'
  const dir = directory(input, profile)
  const cfg = configuration.parse(input)
  const base = new URL(cfg.baseUrl)
  const { scan } = cfg
  const path = join(dir, 'manifest.json')
  const prior =
    options.update && existsSync(path)
      ? manifest.parse(await readJson(path))
      : undefined
  if (prior && (prior.profile !== profile || prior.baseUrl !== base.href))
    throw Error('Previous scan belongs to a different project or profile')
  const patches = overrides.parse(
    existsSync(cfg.overrides) ? await readJson(cfg.overrides) : {},
  )
  const agent = 'Agentify'
  const url = base.origin + '/robots.txt'
  let robots: ReturnType<typeof robotsParser> | undefined
  if (scan.respectRobotsTxt) {
    const res = await fetch(url, {
      headers: { 'user-agent': agent },
      redirect: 'error',
      signal: AbortSignal.timeout(scan.timeoutMs),
    })
    if (!res.ok && res.status !== 404)
      throw Error('Cannot read robots.txt, HTTP ' + res.status)
    if (res.ok) robots = robotsParser(url, await res.text())
  }
  function allowed(route: string, document = true) {
    let decoded: string
    try {
      decoded = decodeURIComponent(route)
    } catch {
      return false
    }
    if (
      !/^\/(?!\/)/.test(decoded) ||
      (document && /@|\d{7}|[a-z\d_-]{32}/i.test(decoded)) ||
      /[?#\\%]|logout|sign[-_]?out|delete|purchase|checkout|payment|remove|token|password|session|secret|unsubscribe|confirm|activate|destroy/i.test(
        decoded,
      )
    )
      return false
    return (
      !scan.exclude.some((g) => minimatch(decoded, g, { nocase: true })) &&
      (!document || scan.include.some((g) => minimatch(decoded, g))) &&
      robots?.isAllowed(base.origin + route, agent) !== false
    )
  }
  const result: Manifest = {
    version: 1,
    profile,
    baseUrl: base.href,
    pages: [],
    elements: [],
    navigation: [],
    workflows: [],
    staticFindings: await analyzeSources(cfg.sources, options.adapters),
  }
  const queue = [
    base.pathname,
    ...scan.routes.map((p) => new URL(base.origin + p).pathname),
  ].map((route) => ({ route, depth: 0 }))
  const visited = new Set<string>()
  const unchanged: string[] = [],
    changed: string[] = []
  const browser = await chromium.launch({
    channel: process.env.AGENTIFY_CHROMIUM_CHANNEL,
  })
  try {
    const context = await browser.newContext({
      storageState:
        profile === 'public' ? undefined : cfg.profiles[profile].storageState,
      userAgent: agent,
      serviceWorkers: 'block',
      acceptDownloads: false,
    })
    await context.addInitScript(() => {
      document.addEventListener('submit', (e) => e.preventDefault(), true)
      HTMLFormElement.prototype.submit = function () {
        /* scanning never submits forms */
      }
    })
    await context.routeWebSocket('**/*', (ws) => ws.close())
    await context.route('**/*', async (handler) => {
      const request = handler.request()
      const u = new URL(request.url())
      const permit =
        u.origin === base.origin &&
        ['GET', 'HEAD'].includes(request.method()) &&
        !u.username &&
        !u.password &&
        (!request.isNavigationRequest() || !u.search) &&
        allowed(u.pathname, request.isNavigationRequest())
      if (!permit) return handler.abort()
      // Do not follow an unchecked redirect with the test profile.
      try {
        const response = await handler.fetch({
          maxRedirects: 0,
          timeout: scan.timeoutMs,
        })
        try {
          if (response.status() >= 300 && response.status() < 400)
            return handler.abort()
          return await handler.fulfill({ response })
        } finally {
          await response.dispose()
        }
      } catch (error) {
        options.progress?.(
          'Network failure on ' +
            u.origin +
            ' (' +
            (error instanceof Error ? error.name : 'request') +
            ')',
        )
        return handler.abort()
      }
    })
    for (const { route, depth } of queue) {
      if (result.pages.length >= scan.maxPages) break
      if (visited.has(route) || !allowed(route)) continue
      visited.add(route)
      options.progress?.('Scanning ' + route)
      const page = await context.newPage()
      const response = await page.goto(base.origin + route, {
        waitUntil: 'domcontentloaded',
        timeout: scan.timeoutMs,
      })
      if (!response?.ok())
        throw Error(
          'Cannot load ' + route + ' (HTTP ' + response?.status() + ')',
        )
      await page.waitForTimeout(scan.settleMs)
      const current = new URL(page.url())
      if (
        current.origin !== base.origin ||
        current.search ||
        !allowed(current.pathname)
      )
        throw Error('Unexpected redirect from ' + route)
      const actual = current.pathname
      if (result.pages.some((p) => p.route === actual)) {
        await page.close()
        continue
      }
      const snapshot = await page.evaluate(
        extract,
        cfg.privacy.excludeSelectors,
      )
      await page.close()
      const links = snapshot.links.filter(
        (l) => allowed(l.to) && l.to !== actual,
      )
      for (const l of links)
        if (depth < scan.maxDepth && !visited.has(l.to))
          queue.push({ route: l.to, depth: depth + 1 })
      const fingerprint = createHash('sha256')
        .update(JSON.stringify([snapshot, patches, links]))
        .digest('hex')
      const old = prior?.pages.find(
        (p) => p.route === actual && p.fingerprint === fingerprint,
      )
      if (prior && old) {
        unchanged.push(actual)
        result.pages.push(old)
        result.elements.push(
          ...prior.elements.filter((e) => e.route === actual),
        )
        result.navigation.push(
          ...prior.navigation.filter((e) => e.from === actual),
        )
        result.workflows.push(
          ...prior.workflows.filter((w) => w.route === actual),
        )
        continue
      }
      changed.push(actual)
      result.pages.push({
        route: actual,
        title: snapshot.title,
        fingerprint,
        source: 'browser',
        confidence: 1,
      })
      for (const element of snapshot.elements) {
        const patch = patches.elements.find(
          (p) => p.route === actual && p.id === element.id,
        )
        result.elements.push(
          patch
            ? { ...element, ...patch, source: 'developer', confidence: 1 }
            : element,
        )
        if (element.role === 'form') {
          const targets = snapshot.elements
            .filter((e) => e.relationships.form === element.id && e.enabled)
            .map((e) => e.id)
          if (targets.length)
            result.workflows.push({
              id: element.id,
              route: actual,
              title: element.name || element.description || 'Form',
              targets,
              verified: false,
              source: 'inferred',
              confidence: 0.45,
            })
        }
      }
      for (const l of links)
        result.navigation.push({
          ...l,
          from: actual,
          source: 'browser',
          confidence: 0.95,
        })
    }
  } finally {
    await browser.close()
  }
  if (!result.pages.length)
    throw Error('No eligible pages. Check include, exclude and robots rules.')
  const data = manifest.parse(result)
  const report = {
    profile,
    changed,
    unchanged,
    removed:
      prior?.pages
        .filter(
          (p) =>
            !visited.has(p.route) &&
            !result.pages.some((page) => page.route === p.route),
        )
        .map((p) => p.route) ?? [],
    counts: {
      pages: data.pages.length,
      elements: data.elements.length,
      links: data.navigation.length,
      workflows: data.workflows.length,
      hints: data.staticFindings.length,
    },
  }
  await mkdir(dir, { recursive: true, mode: 0o700 })
  for (const [name, value] of Object.entries({
    pages: data.pages,
    elements: data.elements,
    navigation: data.navigation,
    workflows: data.workflows,
    report,
    manifest: data,
  })) {
    const file = join(dir, name + '.json')
    await writeFile(file + '.tmp', JSON.stringify(value, null, 2) + '\n', {
      mode: 0o600,
    })
    await rename(file + '.tmp', file)
  }
  return { manifest: data, report }
}
