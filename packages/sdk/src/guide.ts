import type { Flow, Config } from './schema'
import { resolve, roots, info } from './dom'
export type Phase =
  | 'idle'
  | 'locating'
  | 'navigating'
  | 'waiting'
  | 'recovering'
  | 'paused'
  | 'completed'
  | 'cancelled'

// Use the nearest reachable navigation step without replaying form or business actions.
function routeHint(flow: Flow, index: number, route: string, config: Config) {
  const links = Array.from(document.links).filter(
    (link) =>
      link.origin === location.origin &&
      !link.search &&
      !link.hash &&
      !link.hasAttribute('download') &&
      (!link.target || link.target === '_self'),
  )
  let destination = route
  for (let i = index; i >= 0; i--) {
    const candidates = links.filter(
      (link) => link.pathname === destination && info(link, 0, config)?.enabled,
    )
    const link = candidates.find((link) => link.closest('nav,[role=navigation]')) ?? candidates[0]
    if (link) return { link, label: info(link, 0, config)?.name || destination }
    const previous = flow.steps[i - 1]
    if (previous?.route === destination) continue
    if (
      !previous?.route ||
      previous.route === location.pathname ||
      !['click', 'navigation'].includes(previous.waitFor ?? 'click')
    )
      break
    destination = previous.route
  }
  return { link: undefined, label: route }
}
export class Machine {
  phase: Phase = 'idle'
  index = 0
  constructor(public flow: Flow) {}
  enter(index: number) {
    const steps = this.flow.steps
    if (!Number.isInteger(index) || index < 0 || index > steps.length) throw Error('Invalid branch')
    while (steps[index]?.when && !steps[index].when!()) index++
    this.index = index
    this.phase = index === steps.length ? 'completed' : 'locating'
  }
  get step() {
    return this.flow.steps[this.index]
  }
}
const key = 'agentify.step'
function storage(value?: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key)
    else if (value) sessionStorage.setItem(key, value)
    else return JSON.parse(sessionStorage.getItem(key) ?? 'null')
  } catch (e) {
    if (!(e instanceof DOMException || e instanceof SyntaxError)) throw e
  }
}
export function resume(f: Flow) {
  const saved = storage()
  if (
    saved?.id === f.id &&
    saved.version === (f.version ?? 1) &&
    saved.expires > Date.now() &&
    Number.isInteger(saved.index) &&
    f.steps[saved.index]
  )
    return f.steps[saved.index].waitFor === 'navigation' &&
      f.steps[saved.index + 1]?.route === location.pathname
      ? saved.index + 1
      : (saved.index as number)
}
export function watchNavigation(change: () => void) {
  const { pushState, replaceState } = history
  const wrap = (fn: History['pushState']): History['pushState'] =>
    function (...args) {
      fn.apply(history, args)
      change()
    }
  const push = (history.pushState = wrap(pushState)),
    replace = (history.replaceState = wrap(replaceState))
  window.addEventListener('popstate', change)
  window.addEventListener('hashchange', change)
  return () => {
    if (history.pushState === push) history.pushState = pushState
    if (history.replaceState === replace) history.replaceState = replaceState
    window.removeEventListener('popstate', change)
    window.removeEventListener('hashchange', change)
  }
}
export class Guide extends Machine {
  target?: Element
  get entryField() {
    const el = this.target as HTMLInputElement | HTMLTextAreaElement | undefined
    if (this.phase !== 'waiting' || this.step.waitFor !== 'change' || this.step.complete || !el)
      return
    if (
      el.localName === 'textarea' ||
      (el.localName === 'input' &&
        ['text', 'search', 'number', 'email', 'url', 'tel'].includes(el.type))
    )
      return el
  }
  get entryReady() {
    const field = this.entryField
    return (
      !!field &&
      field.isConnected &&
      !field.disabled &&
      !field.readOnly &&
      field.validity.valid &&
      !!field.value.trim() &&
      (this.step.canAdvance?.() ?? true)
    )
  }
  confirmEntry() {
    const field = this.entryField
    if (!field || !this.entryReady) return
    // Let native change handlers run first. A committed change may already advance the guide.
    field.blur()
    if (this.entryField === field && this.entryReady) this.next()
  }
  hint?: string
  private stop = () => {}
  private unbind = () => {}
  private jumps = 0
  constructor(
    flow: Flow,
    private config: Config,
    private render: () => void,
    private position: () => void,
    private pinned?: Element[],
  ) {
    super(flow)
  }
  clear() {
    this.stop()
    this.unbind()
    this.target = undefined
    this.hint = undefined
  }
  cancel() {
    this.clear()
    storage(null)
    this.phase = 'cancelled'
    this.render()
  }
  pause() {
    this.clear()
    this.phase = 'paused'
    this.render()
  }
  recover() {
    this.clear()
    this.phase = 'recovering'
    this.render()
  }
  next() {
    const next = this.step.next?.() ?? this.index + 1
    if (next <= this.index && ++this.jumps > 20) return this.recover()
    this.go(next)
  }
  go(index: number) {
    this.clear()
    this.enter(index)
    if (this.phase === 'completed') {
      storage(null)
      this.render()
      return
    }
    if (!this.pinned)
      storage(
        JSON.stringify({
          id: this.flow.id,
          index: this.index,
          version: this.flow.version ?? 1,
          expires: Date.now() + 1800000,
        }),
      )
    const step = this.step,
      wait = step.waitFor ?? 'click',
      start = location.href
    const controller = new AbortController(),
      signal = controller.signal
    let queued = 0,
      frame = 0,
      timer = 0
    let navigationStart = start
    const armTimeout = () => {
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        if (step.optional) return this.next()
        if (this.target) {
          if (step.timeout) this.recover()
          return
        }
        // Keep listening for late rendering and route changes, even after timeout.
        this.phase = 'recovering'
        this.render()
      }, step.timeout ?? 45000)
    }
    const move = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0
          this.position()
        })
    }
    const scan = () => {
      if (signal.aborted) return
      if (
        step.complete?.() ||
        (wait === 'navigation' && this.phase === 'waiting' && location.href !== navigationStart)
      )
        return this.next()
      const detour =
        step.route && step.route !== location.pathname
          ? routeHint(this.flow, this.index, step.route, this.config)
          : undefined
      const pin = this.pinned?.[this.index]
      if (pin && (!pin.isConnected || !info(pin, 0, this.config)?.enabled)) return this.recover()
      const el = detour ? detour.link : (pin ?? resolve(step.target, this.config))
      if (!detour && !el && step.optional) return this.next()
      if (!detour && el && wait === 'element') return this.next()
      if (this.target === el && this.hint === detour?.label) {
        move()
        return
      }
      this.unbind()
      this.target = el
      this.hint = detour?.label
      this.phase = detour ? 'navigating' : el ? 'waiting' : 'locating'
      navigationStart = location.href
      clearTimeout(timer)
      if (!detour) armTimeout()
      if (el) {
        const observed = new AbortController()
        const resize = new ResizeObserver(move),
          intersect = new IntersectionObserver(move)
        resize.observe(el)
        intersect.observe(el)
        if (this.entryField)
          el.addEventListener('input', this.position, { signal: observed.signal })
        if (!detour && wait !== 'next' && wait !== 'navigation')
          el.addEventListener(
            wait,
            () => {
              if (this.entryField && !this.entryReady) return
              if (!step.complete) this.next()
              else schedule()
            },
            { signal: observed.signal, capture: true },
          )
        el.ownerDocument.addEventListener('scroll', move, {
          signal: observed.signal,
          capture: true,
        })
        this.unbind = () => {
          observed.abort()
          resize.disconnect()
          intersect.disconnect()
        }
        el.scrollIntoView({
          block: 'center',
          inline: 'nearest',
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        })
      }
      this.render()
      if (
        el &&
        document.activeElement === document.body &&
        el.matches('button,a[href],select,input,textarea,[tabindex]')
      )
        (el as HTMLElement).focus({ preventScroll: true })
    }
    const schedule = () => {
      if (!queued)
        queued = window.setTimeout(() => {
          queued = 0
          scan()
        }, 70)
    }
    const observer = new MutationObserver(schedule)
    for (const root of roots())
      observer.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        characterData: true,
      })
    const off = watchNavigation(schedule),
      detach = this.config.router?.(schedule)
    window.addEventListener('resize', move, { signal })
    window.addEventListener('scroll', move, { capture: true, signal })
    const poll = step.complete
      ? window.setInterval(() => {
          if (step.complete?.()) this.next()
        }, 350)
      : undefined
    armTimeout()
    this.stop = () => {
      controller.abort()
      off()
      detach?.()
      observer.disconnect()
      clearInterval(poll)
      clearTimeout(timer)
      clearTimeout(queued)
      cancelAnimationFrame(frame)
    }
    this.render()
    schedule()
  }
}
