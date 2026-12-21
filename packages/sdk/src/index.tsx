import type { Step } from './schema'
import { render } from 'preact'
import { Validator } from '@cfworker/json-schema'
import { styles } from './style'
import { fa } from './locale'
import { snapshot, rect, info, clean } from './dom'
import {
  validateConfig,
  validateFlow,
  match,
  parseResponse,
  type Config,
  type Tool,
  type Flow,
} from './schema'
import { CharacterView, type State, type Options } from './mascot'
import { Guide, resume, type Phase } from './guide'
export * from './mascot'
export type { Config, Tool, Flow, Step } from './schema'
type Events = {
  open: void
  close: void
  destroy: void
  state: State
  progress: { phase: Phase; index: number; id: string }
  message: string
  error: unknown
  result: unknown
}
type Turn = { role: 'user' | 'assistant'; content: string }
type Pending = { tool: Tool<unknown>; args: Record<string, unknown> }
const clamp = (x: number, max: number) => Math.max(12, Math.min(x, max - 12))
function create(c: Config) {
  validateConfig(c)
  c = { ...c }
  const host = document.createElement('div')
  host.setAttribute('data-agentify', '')
  const root = host.attachShadow({ mode: 'open' })
  document.documentElement.append(host)
  const flows = new Map<string, Flow>(),
    tools = new Map<string, Tool<unknown>>(),
    events = new Map<string, Set<Function>>()
  const system = matchMedia('(prefers-color-scheme: dark)'),
    life = new AbortController(),
    opts = { signal: life.signal }
  let lastQuestion = '',
    opened = false,
    hidden = false,
    destroyed = false,
    state: State = 'idle',
    turns: Turn[] = [],
    guide: Guide | undefined,
    request: AbortController | undefined,
    pending: Pending | undefined,
    failed = '',
    spent = 0,
    timer = 0,
    previous: HTMLElement | null = null
  const emit = <K extends keyof Events>(name: K, value: Events[K]) =>
    events.get(name)?.forEach((f) => f(value))
  const t = (key: string) =>
    c.translations?.[key] ?? (c.language === 'fa' ? fa[key] : undefined) ?? key
  const options = (): Options =>
    typeof c.mascot === 'string' ? { preset: c.mascot } : c.mascot || {}
  const get = (s: string) => root.querySelector<HTMLElement>(s)
  function place() {
    const next = get('.entry-next') as HTMLButtonElement | null
    if (next && guide) next.disabled = !guide.entryReady
    const tip = get('.tip'),
      ring = get('.ring'),
      launch = get('.launch')
    if (!launch) return
    const o = options(),
      w = innerWidth,
      h = innerHeight,
      size = c.mascot === false ? 48 : (o.size ?? 66)
    let x = o.position === 'bottom-left' ? 18 : w - size - 18,
      y = h - size - 18
    const r = guide?.target && rect(guide.target)
    if (tip) {
      const tw = tip.offsetWidth,
        th = tip.offsetHeight
      let tx = (w - tw) / 2,
        ty = h - th - 26
      if (r && ring) {
        Object.assign(ring.style, {
          top: r.top - 6 + 'px',
          left: r.left - 6 + 'px',
          width: r.width + 12 + 'px',
          height: r.height + 12 + 'px',
          boxShadow:
            (guide?.step.mode ?? c.mode) === 'highlight' ? 'none' : '0 0 0 200vmax #10172e66',
        })
        const gap = 20
        const right = w - r.right >= tw + gap + 12,
          left = r.left >= tw + gap + 12
        if (right || left) {
          tx = right ? r.right + gap : r.left - tw - gap
          ty = r.top + (r.height - th) / 2
        } else {
          tx = r.left + (r.width - tw) / 2
          ty = h - r.bottom >= th + 32 ? r.bottom + gap : r.top - th - gap
        }
        tx = clamp(tx, w - tw)
        ty = clamp(ty, h - th)
        if (state === 'guiding' && o.followTarget !== false) {
          const direction: State = right
            ? 'pointing-left'
            : left
              ? 'pointing-right'
              : ty < r.top
                ? 'pointing-down'
                : 'pointing-up'
          queueMicrotask(() => {
            if (guide?.target && state === 'guiding' && !destroyed) setState(direction)
          })
        }
        if (o.followTarget !== false) {
          x = tx + tw - size
          y = ty - size - 4
          if (y < 8 || (!right && !left && ty > r.bottom)) y = ty + th + 4
        }
        const arrow = get('.arrow')
        if (arrow) arrow.textContent = right ? '←' : left ? '→' : ty < r.top ? '↓' : '↑'
        const collision = (a: number, b: number, u: number, v: number) =>
          x + size > a && x < a + u && y + size > b && y < b + v
        if (
          y + size > h ||
          collision(tx, ty, tw, th) ||
          collision(r.left, r.top, r.width, r.height)
        ) {
          x = tx > size + 12 ? tx - size - 6 : tx + tw + 6
          y = ty
          launch.style.visibility =
            x + size > w || collision(r.left, r.top, r.width, r.height) ? 'hidden' : ''
        } else launch.style.visibility = ''
      } else launch.style.visibility = 'hidden'
      Object.assign(tip.style, { left: tx + 'px', top: ty + 'px' })
    } else launch.style.visibility = ''
    const before = launch.getBoundingClientRect()
    Object.assign(launch.style, {
      left: x + 'px',
      top: y + 'px',
      width: size + 'px',
      height: size + 'px',
    })
    if (
      before.width &&
      Math.abs(before.x - x) + Math.abs(before.y - y) > 30 &&
      o.animations !== false &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches &&
      !launch.getAnimations().length
    )
      launch.animate(
        [{ transform: `translate(${before.x - x}px,${before.y - y}px)` }, { transform: 'none' }],
        { duration: 280, easing: 'ease-out' },
      )
  }
  function setState(next: State) {
    clearTimeout(timer)
    state = next
    emit('state', state)
    draw()
    if (!guide && !request && next !== 'sleeping')
      timer = window.setTimeout(
        () => setState(next === 'idle' ? 'sleeping' : 'idle'),
        next === 'idle' ? 60000 : 3000,
      )
  }
  function add(content: string, role: Turn['role'] = 'assistant') {
    turns = [...turns, { content, role }].slice(-30)
    emit('message', content)
    draw()
    const log = get('.log')
    if (log) log.scrollTop = log.scrollHeight
  }
  function abort() {
    request?.abort()
    request = undefined
    pending = undefined
    setState('idle')
  }
  function open() {
    if (!opened)
      previous =
        document.activeElement === host ? get('.launch') : (document.activeElement as HTMLElement)
    opened = true
    hidden = false
    setState('greeting')
    get('input')?.focus()
    emit('open', undefined)
  }
  function close() {
    const restore = opened
    opened = false
    abort()
    if (restore) {
      previous?.focus?.({ preventScroll: true })
      emit('close', undefined)
    }
  }
  function stopFlow() {
    guide?.cancel()
  }
  function start(f: Flow, index = 0, pins?: Element[]) {
    stopFlow()
    close()
    hidden = false
    guide = new Guide(
      f,
      c,
      () => {
        const g = guide!
        emit('progress', { phase: g.phase, index: g.index, id: g.flow.id })
        if (g.phase === 'completed' || g.phase === 'cancelled') {
          guide = undefined
          if (g.phase === 'completed') {
            add(t('Done!'))
            setState('success')
          } else setState('idle')
        } else setState(g.phase === 'recovering' ? 'confused' : g.target ? 'guiding' : 'waiting')
      },
      place,
      pins,
    )
    guide.go(index)
  }
  function startFlow(id: string) {
    const f = flows.get(id)
    if (!f) throw Error('Unknown flow')
    start(f)
  }
  async function run(work: (signal: AbortSignal) => Promise<void>, retry = '') {
    const current = (request = new AbortController())
    failed = ''
    setState('thinking')
    const timeout = window.setTimeout(() => current.abort(), c.timeout ?? 25000)
    try {
      await Promise.race([
        work(current.signal),
        new Promise((_, reject) =>
          current.signal.addEventListener('abort', () => reject(Error('Cancelled')), {
            once: true,
          }),
        ),
      ])
      if (current === request) {
        request = undefined
        setState('speaking')
      }
    } catch (e) {
      if (current === request) {
        request = undefined
        failed = retry
        emit('error', e)
        add(t(!navigator.onLine ? 'Offline' : retry ? 'Request failed' : 'Tool failed'))
        setState('error')
      }
    } finally {
      clearTimeout(timeout)
    }
  }
  async function confirmTool() {
    if (!pending) return
    const { tool, args } = pending
    pending = undefined
    await run(async (signal) => {
      if (tools.get(tool.name) !== tool) throw Error('Unregistered')
      const result = await tool.execute(args, signal)
      if (signal.aborted) return
      emit('result', result)
      add(t('Tool finished'))
    })
  }
  async function ask(input: string) {
    const message = input.trim().slice(0, 2000)
    if (!message || destroyed) return
    lastQuestion = message
    abort()
    if (!opened) open()
    const history = turns.slice(-6).map((turn) => ({ ...turn, content: clean(turn.content, c) }))
    add(message, 'user')
    const list = [...flows.values()],
      local = match(list, message)
    if (local) return start(local)
    if (!c.endpoint) {
      add(t(list.length ? 'Choose a guide below.' : 'No matching guide.'))
      return
    }
    if (++spent > (c.budget ?? 30)) {
      add(t('Request limit reached'))
      return
    }
    const endpoint = c.endpoint
    await run(async (signal) => {
      const rows = snapshot(c, message)
      const res = await fetch(endpoint, {
        method: 'POST',
        signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: c.redact?.(message) ?? message,
          language: c.language ?? 'en',
          route: clean(location.pathname, c),
          status: guide?.phase ?? 'idle',
          elements: rows.map((r) => r.item),
          flows: list.map(({ id, title, description }) => ({ id, title, description })),
          tools: [...tools.values()].map(({ name, description, parameters }) => ({
            name,
            description,
            parameters,
          })),
          history,
        }),
      })
      if (!res.ok) throw Error('HTTP ' + res.status)
      if (res.headers.get('content-type')?.startsWith('text/plain') && res.body) {
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
        const turn: Turn = { role: 'assistant', content: '' }
        turns.push(turn)
        try {
          while (!signal.aborted) {
            const { done, value } = await reader.read()
            if (done) break
            if (turn.content.length + value.length > 4000) throw Error('Reply too long')
            turn.content += value
            draw()
            const log = get('.log')
            if (log) log.scrollTop = log.scrollHeight
          }
        } finally {
          await reader.cancel()
        }
        if (!signal.aborted) emit('message', turn.content)
        return
      }
      const a = parseResponse(await res.json())
      if (signal.aborted) return
      add(a.message)
      if (a.type === 'start_flow') startFlow(a.flowId)
      if (a.type === 'guide') {
        const pins = a.steps.map((s) => {
          const row = rows.find((r) => r.item.id === s.targetId)
          if (!row || !row.item.enabled || !info(row.el, 0, c)?.enabled)
            throw Error('Unknown target')
          return row.el
        })
        start(
          {
            id: 'agent',
            title: a.message,
            steps: a.steps.map((s) => ({
              message: s.instruction,
              target: s.targetId,
              mode:
                s.action === 'spotlight'
                  ? 'spotlight'
                  : s.action === 'highlight'
                    ? 'highlight'
                    : undefined,
              waitFor:
                (
                  {
                    wait_for_click: 'click',
                    wait_for_navigation: 'navigation',
                    wait_for_element: 'element',
                    wait_for_change: 'change',
                  } as Partial<Record<string, Step['waitFor']>>
                )[s.action] ?? s.waitFor,
            })),
          },
          0,
          pins,
        )
      }
      if (a.type === 'request_tool') {
        const tool = tools.get(a.name)
        if (!tool || !validParameters(tool.parameters, a.parameters)) throw Error('Invalid tool')
        pending = { tool, args: a.parameters }
      }
    }, message)
  }
  function draw() {
    if (destroyed) return
    const o = options(),
      rtl = c.language === 'fa',
      dark = c.theme === 'dark' || (c.theme !== 'light' && system.matches),
      g = guide
    const vv = window.visualViewport,
      bottom = innerHeight - (vv?.height ?? innerHeight) - (vv?.offsetTop ?? 0) + 16
    const button = (label: string, action: () => void, icon?: string, primary = false) => (
      <button
        type="button"
        class={primary ? 'primary' : ''}
        aria-label={t(label)}
        title={t(label)}
        onClick={action}
      >
        {icon ?? t(label)}
      </button>
    )
    render(
      <>
        <style>{styles}</style>
        <div
          class={`ui ${dark ? 'dark' : ''} ${o.animations === false ? 'still' : ''} ${document.hidden ? 'paused' : ''}`}
          hidden={hidden}
          dir={rtl ? 'rtl' : 'ltr'}
          lang={c.language ?? 'en'}
          style={{ '--agentify-highlight': c.highlightColor }}
        >
          <button
            class={'launch' + (c.mascot === false ? ' primary' : '')}
            aria-label={t('Open assistant')}
            aria-expanded={opened}
            onClick={() => (opened ? close() : open())}
            onMouseEnter={() => !g && !request && setState('hover')}
          >
            {c.mascot === false ? '?' : <CharacterView options={o} state={state} />}
          </button>
          {opened ? (
            <section
              class="card chat"
              role="dialog"
              aria-label={c.brand ?? 'Agentify'}
              style={{
                [o.position === 'bottom-left' ? 'left' : 'right']: 14,
                bottom: bottom + 72,
                maxHeight: Math.max(165, (vv?.height ?? innerHeight) - 110),
              }}
            >
              <header>
                <strong>
                  {c.brand ?? o.name ?? 'Agentify'}
                  <small>{t(c.endpoint ? 'Connected mode' : 'Local guides')}</small>
                </strong>
                {button(
                  'Clear',
                  () => {
                    turns = []
                    failed = ''
                    abort()
                  },
                  '↺',
                )}
                {button('Minimize', close, '−')}
                {button('Close', close, '×')}
              </header>
              <div class="log" role="log" aria-live="polite">
                {!turns.length && <p>{t('What would you like to do?')}</p>}
                {turns.map((m) => (
                  <p class={m.role} dir="auto">
                    {m.content}
                  </p>
                ))}
                {request ? (
                  <div>••• {button('Cancel', abort)}</div>
                ) : pending ? (
                  <div>
                    <b>
                      {t('Allow tool')} {pending.tool.name}?
                    </b>
                    <p>
                      {pending.tool.description}
                      {'\n'}
                      {JSON.stringify(pending.args)}
                    </p>
                    {button('Confirm', confirmTool, undefined, true)} {button('Cancel', abort)}
                  </div>
                ) : (
                  <>
                    {failed && button('Retry', () => ask(failed))}
                    {[...flows.values()].map((f) => (
                      <button class="chip" onClick={() => start(f)}>
                        {f.title} {rtl ? '←' : '→'}
                      </button>
                    ))}
                  </>
                )}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const input = get('input') as HTMLInputElement
                  void ask(input.value)
                  input.value = ''
                }}
              >
                <footer>
                  <input
                    aria-label={t('Ask a question')}
                    placeholder={t('Ask a question')}
                    maxLength={2000}
                    onFocus={() => !request && setState('listening')}
                  />
                  <button class="primary" aria-label={t('Send')}>
                    ↑
                  </button>
                </footer>
              </form>
            </section>
          ) : g ? (
            <>
              {g.target && <div class="ring" />}
              <section class="card tip" role="region" aria-live="polite">
                <small>
                  <span class="arrow" /> {t('Step')} {g.index + 1} / {g.flow.steps.length}
                </small>
                <b>
                  {g.phase === 'paused'
                    ? t('Paused')
                    : g.phase === 'navigating'
                      ? t('Open {page} to continue.').replace('{page}', () => g.hint!)
                      : g.phase === 'recovering'
                        ? t('Let’s find the next step.')
                        : g.target
                          ? g.step.message
                          : t('Looking for the control…')}
                </b>
                <div class="row">
                  {g.index > 0 && button('Back', () => g.go(g.index - 1))}
                  {g.phase === 'recovering' &&
                    g.flow.id === 'agent' &&
                    lastQuestion &&
                    button('Replan', () => {
                      stopFlow()
                      void ask(lastQuestion)
                    })}
                  {g.phase === 'navigating' && !g.target && g.step.route && (
                    <a class="primary" href={g.step.route}>
                      {t('Continue')}
                    </a>
                  )}
                  {g.phase === 'recovering' || g.phase === 'paused' ? (
                    button(
                      g.phase === 'paused' ? 'Resume' : 'Retry',
                      () => g.go(g.index),
                      undefined,
                      true,
                    )
                  ) : (
                    <>
                      {g.phase === 'waiting' &&
                        g.step.waitFor === 'next' &&
                        button('Next', () => g.next(), undefined, true)}
                      {g.entryField ? (
                        <button
                          type="button"
                          class="primary entry-next"
                          disabled={!g.entryReady}
                          onPointerDown={(event) => event.preventDefault()}
                          onClick={() => g.confirmEntry()}
                        >
                          {t('Next')}
                        </button>
                      ) : (
                        button('Pause', () => g.pause())
                      )}
                      {button('Skip', () => g.next())}
                    </>
                  )}
                  {button('Cancel', stopFlow)}
                </div>
              </section>
            </>
          ) : null}
        </div>
      </>,
      root,
    )
    place()
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        if (opened) close()
        else stopFlow()
      }
    },
    opts,
  )
  document.addEventListener('visibilitychange', draw, opts)
  window.addEventListener('resize', draw, opts)
  window.visualViewport?.addEventListener('resize', draw, opts)
  system.addEventListener('change', draw, opts)
  setState('idle')
  return {
    open,
    close,
    ask,
    setState,
    startFlow,
    stopFlow,
    toggle() {
      if (opened) close()
      else open()
    },
    hide() {
      hidden = true
      draw()
    },
    show() {
      hidden = false
      draw()
    },
    registerFlow(f: Flow) {
      validateFlow(f)
      flows.set(f.id, f)
      const i = resume(f)
      if (i !== undefined && !guide) start(f, i)
      else draw()
    },
    registerTool<T = Record<string, unknown>>(tool: Tool<T>) {
      if (!tool.name || tool.parameters.type !== 'object') throw Error('Object schema required')
      tools.set(tool.name, tool as Tool<unknown>)
      return () => tools.delete(tool.name)
    },
    updateConfig(next: Config) {
      validateConfig({ ...c, ...next })
      Object.assign(c, next)
      draw()
    },
    on<K extends keyof Events>(name: K, handler: (value: Events[K]) => void) {
      if (!events.has(name)) events.set(name, new Set())
      events.get(name)!.add(handler)
      return () => events.get(name)?.delete(handler)
    },
    off<K extends keyof Events>(name: K, handler: (value: Events[K]) => void) {
      events.get(name)?.delete(handler)
    },
    destroy() {
      if (destroyed) return
      stopFlow()
      destroyed = true
      guide?.clear()
      life.abort()
      request?.abort()
      request = undefined
      clearTimeout(timer)
      render(null, root)
      host.remove()
      instance = undefined
      emit('destroy', undefined)
      events.clear()
      tools.clear()
      flows.clear()
    },
  }
}
export function validParameters(schema: Record<string, unknown>, args: unknown) {
  if (
    !args ||
    typeof args !== 'object' ||
    Array.isArray(args) ||
    JSON.stringify(args).match(/"(?:__proto__|prototype|constructor)"\s*:/)
  )
    return false
  return new Validator({ additionalProperties: false, ...schema }).validate(args).valid
}
export type Assistant = ReturnType<typeof create>
let instance: Assistant | undefined
export const Agentify = {
  init(config: Config = {}) {
    if (instance) instance.updateConfig(config)
    else instance = create(config)
    return instance
  },
}
if (typeof document !== 'undefined' && document.currentScript instanceof HTMLScriptElement) {
  const d = document.currentScript.dataset
  Object.assign(window, { Agentify })
  if (d.endpoint || d.auto !== undefined)
    Agentify.init({ endpoint: d.endpoint, language: d.language === 'fa' ? 'fa' : 'en' })
}
