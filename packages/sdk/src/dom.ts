export type Privacy = {
  excludeSelectors?: string[]
  redact?: (text: string) => string
  maxElements?: number
}
const selector = 'a[href],button,input,textarea,select,form,dialog,[role],[data-agent]'
const secret =
  /pass(word|code)?\b|token|payment|credit|cc-|card.?number|cvc|cvv|otp|one-time|secret|auth|api.?key/i
export function clean(text: string, p: Privacy = {}) {
  return (p.redact?.(text) ?? text)
    .replace(/\S+@\S+|(?:\d[ -]?){12,}|(?:Bearer |sk-)\S+|[A-Za-z0-9_-]{32,}/gi, '…')
    .trim()
    .slice(0, 120)
}
function privateNode(el: Element, p: Privacy): boolean {
  const frame = el.ownerDocument.defaultView?.frameElement
  if (frame && privateNode(frame, p)) return true
  for (let n: Element | null = el; n; n = n.parentElement ?? (n.getRootNode() as ShadowRoot).host) {
    if (
      n.matches(
        [
          '[data-agent-ignore]',
          '[data-agent-sensitive]',
          '[data-agentify]',
          '[contenteditable]',
          '[hidden]',
          '[aria-hidden=true]',
          '[inert]',
          ...(p.excludeSelectors ?? []),
        ].join(','),
      ) ||
      secret.test(
        ['id', 'name', 'autocomplete', 'type', 'data-agent', 'aria-label', 'placeholder']
          .map((a) => n!.getAttribute(a))
          .join(' '),
      )
    )
      return true
  }
  return false
}
function textOf(el: Element | null, p: Privacy): string {
  if (
    !el ||
    privateNode(el, p) ||
    getComputedStyle(el).display === 'none' ||
    getComputedStyle(el).visibility === 'hidden' ||
    el.matches('select,input,textarea,script,style,form,dialog')
  )
    return ''
  return Array.from(el.childNodes, (n) =>
    n.nodeType === 3 ? n.textContent : n.nodeType === 1 ? textOf(n as Element, p) : '',
  )
    .join('')
    .slice(0, 160)
}
export function info(el: Element, index: number, p: Privacy = {}) {
  if (
    privateNode(el, p) ||
    !el.getClientRects().length ||
    !el.getBoundingClientRect().width ||
    !el.getBoundingClientRect().height ||
    getComputedStyle(el).visibility !== 'visible'
  )
    return
  const refs = el
    .getAttribute('aria-labelledby')
    ?.split(/\s+/)
    .map((id) => textOf((el.getRootNode() as Document).getElementById(id), p))
    .join(' ')
  const name = clean(
    refs ||
      el.getAttribute('aria-label') ||
      textOf((el as HTMLInputElement).labels?.[0] ?? null, p) ||
      textOf(el, p) ||
      el.getAttribute('title') ||
      '',
    p,
  )
  if (secret.test(name)) return
  const id = clean(el.getAttribute('data-agent') || el.id || 'e' + index, p)
  const role =
    el.getAttribute('role') ||
    (
      { a: 'link', input: 'textbox', select: 'combobox', textarea: 'textbox' } as Record<
        string,
        string
      >
    )[el.localName] ||
    el.localName
  return {
    id,
    role: clean(role, p),
    name,
    enabled: !el.matches(':disabled,[aria-disabled=true]'),
    description: clean(
      el.getAttribute('data-agent-description') ||
        el.closest('[data-agent-context]')?.getAttribute('data-agent-context') ||
        '',
      p,
    ),
  }
}
export function roots() {
  const list: (Document | ShadowRoot)[] = [document]
  for (const root of list)
    for (const e of root.querySelectorAll('*')) {
      if (e.shadowRoot && !e.hasAttribute('data-agentify')) list.push(e.shadowRoot)
      // A disconnected or foreign frame exposes no document.
      if (
        e.localName === 'iframe' &&
        getComputedStyle(e).visibility === 'visible' &&
        !privateNode(e, {}) &&
        (e as HTMLIFrameElement).contentDocument &&
        e.getClientRects().length
      )
        list.push((e as HTMLIFrameElement).contentDocument!)
    }
  return list
}
export function snapshot(p: Privacy = {}, query = '') {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2)
  const rows = roots()
    .flatMap((root) => Array.from(root.querySelectorAll(selector)))
    .flatMap((el, i) => {
      const item = info(el, i, p)
      return item
        ? [
            {
              item,
              el,
              score: terms.filter((t) =>
                (item.name + ' ' + item.description).toLowerCase().includes(t),
              ).length,
            },
          ]
        : []
    })
  const counts = new Map<string, number>()
  for (const { item } of rows) counts.set(item.id, (counts.get(item.id) ?? 0) + 1)
  return rows
    .filter((r) => r.item.id && counts.get(r.item.id) === 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, p.maxElements ?? 60)
}
export function resolve(target: string, p: Privacy = {}) {
  const all = roots()
  const escape = CSS.escape(target)
  for (const css of ['[data-agent="' + escape + '"]', '#' + escape, target]) {
    let found: Element[]
    try {
      found = all
        .flatMap((root) => Array.from(root.querySelectorAll(css)))
        .filter((e) => info(e, 0, p)?.enabled)
    } catch {
      break
    }
    if (found.length) return found.length === 1 ? found[0] : undefined
  }
  const matches = snapshot(p).filter(
    ({ item }) => item.role + ':' + item.name === target || item.name === target,
  )
  return matches.length === 1 ? matches[0].el : undefined
}
export function rect(el: Element) {
  const r = el.getBoundingClientRect()
  let x = r.left,
    y = r.top,
    frame = el.ownerDocument.defaultView?.frameElement
  while (frame) {
    const f = frame.getBoundingClientRect()
    x += f.left + frame.clientLeft
    y += f.top + frame.clientTop
    frame = frame.ownerDocument.defaultView?.frameElement
  }
  return new DOMRect(x, y, r.width, r.height)
}
