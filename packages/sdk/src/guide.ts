import type { Flow, Config } from './schema'
import { resolve, roots, info } from './dom'
export type Phase =
  'idle' | 'locating' | 'waiting' | 'recovering' | 'paused' | 'completed' | 'cancelled'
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
      frame = 0
    const move = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0
          this.position()
        })
    }
    const scan = () => {
      if (signal.aborted) return
      if (step.complete?.() || (wait === 'navigation' && location.href !== start))
        return this.next()
      if (step.route && step.route !== location.pathname) return this.recover()
      const pin = this.pinned?.[this.index]
      if (pin && (!pin.isConnected || !info(pin, 0, this.config)?.enabled)) return this.recover()
      const el = pin ? pin : resolve(step.target, this.config)
      if (!el && step.optional) return this.next()
      if (el && wait === 'element') return this.next()
      if (this.target === el) {
        move()
        return
      }
      this.unbind()
      this.target = el
      this.phase = el ? 'waiting' : 'locating'
      if (el) {
        const observed = new AbortController()
        const resize = new ResizeObserver(move),
          intersect = new IntersectionObserver(move)
        resize.observe(el)
        intersect.observe(el)
        if (wait !== 'next' && wait !== 'navigation')
          el.addEventListener(
            wait,
            () => {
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
    const timer = window.setTimeout(
      () => (step.optional ? this.next() : this.recover()),
      step.timeout ?? 45000,
    )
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
