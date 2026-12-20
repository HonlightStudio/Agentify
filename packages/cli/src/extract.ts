import type { Manifest } from './index.js'

// Serialized by Playwright. Keep all helpers inside this function.
export function extract(exclusions: string[]) {
  const skip = [
    '[data-agent-sensitive]',
    '[data-agent-ignore]',
    '[data-agentify]',
    '[contenteditable]',
    '[hidden]',
    '[inert]',
    '[aria-hidden=true]',
    'input[type=password]',
    'input[type=hidden]',
    ...exclusions,
  ].join(',')
  const privateField =
    /password|passcode|secret|token|cc-|one-time|credit|card.?number|payment|session|cvv|cvc|auth|otp|api.?key/i
  const safe = (input: string | null | undefined) => {
    const value = (input || '').trim().replace(/\s+/g, ' ')
    return /@|[a-z\d_-]{32}|\d{7}|bearer |sk-|password|token|secret|(?:\d[ -]?){12}/i.test(
      value,
    )
      ? ''
      : value.slice(0, 160)
  }
  function forbidden(el: Element) {
    if (el.closest(skip)) return true
    for (
      let parent: Element | null = el;
      parent;
      parent = parent.parentElement
    ) {
      const node = parent
      if (
        privateField.test(
          [
            'id',
            'name',
            'autocomplete',
            'data-agent',
            'aria-label',
            'placeholder',
            'type',
          ]
            .map((k) => node.getAttribute(k))
            .join(' '),
        )
      )
        return true
    }
    return false
  }
  function label(el: Element | null) {
    if (!el || forbidden(el)) return ''
    const pieces: string[] = []
    function walk(node: Node) {
      if (node.nodeType === Node.TEXT_NODE) pieces.push(node.textContent || '')
      else if (
        node instanceof HTMLElement &&
        !node.matches('textarea,input,select,script,style,noscript') &&
        !forbidden(node) &&
        node.checkVisibility({ checkVisibilityCSS: true })
      )
        node.childNodes.forEach(walk)
    }
    walk(el)
    return safe(pieces.join(' '))
  }
  const all = [
    ...document.querySelectorAll(
      'a[href],button,input,textarea,select,form,dialog,[role],[data-agent]',
    ),
  ]
  const elements: Manifest['elements'] = []
  const links: { id: string; to: string }[] = []
  const route = location.pathname
  const ids = new Map(
    all.map((el, i) => [
      el,
      safe(el.getAttribute('data-agent')) || safe(el.id) || 'e' + i,
    ]),
  )
  for (const el of all) {
    if (
      !(el instanceof HTMLElement) ||
      forbidden(el) ||
      !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) ||
      !el.getClientRects().length
    )
      continue
    const id = ids.get(el)!
    const attr = (k: string) => safe(el.getAttribute(k))
    const attrs = (keys: string[]) =>
      Object.fromEntries(
        keys.filter((k) => el.hasAttribute(k)).map((k) => [k, attr(k)]),
      )
    const field =
      el instanceof HTMLInputElement ||
      el instanceof HTMLSelectElement ||
      el instanceof HTMLTextAreaElement
    const form = field || el instanceof HTMLButtonElement ? el.form : null
    const by = attr('aria-labelledby')
      .split(' ')
      .map((key) => label(document.getElementById(key)))
      .join(' ')
      .trim()
    const name = safe(
      by ||
        attr('aria-label') ||
        (field
          ? [...(el.labels || [])].map(label).join(' ') || attr('placeholder')
          : el.matches('button,a,[role=tab],[role=menuitem],[role=button]')
            ? label(el)
            : '') ||
        attr('title'),
    )
    if (privateField.test(name)) continue
    const role =
      attr('role') ||
      (el instanceof HTMLAnchorElement
        ? 'link'
        : el instanceof HTMLInputElement
          ? ['radio', 'checkbox'].includes(el.type)
            ? el.type
            : ['submit', 'button', 'reset'].includes(el.type)
              ? 'button'
              : 'textbox'
          : el instanceof HTMLSelectElement
            ? 'combobox'
            : el instanceof HTMLTextAreaElement
              ? 'textbox'
              : el.localName)
    const hint = attr('data-agent')
    const locators = [
      hint && '[data-agent="' + CSS.escape(hint) + '"]',
      safe(el.id) && '#' + CSS.escape(el.id),
      name && role + ':' + name,
      field &&
        attr('name') &&
        el.localName + '[name="' + CSS.escape(attr('name')) + '"]',
    ].filter((s): s is string => !!s && s.length <= 200)
    elements.push({
      id,
      role,
      name,
      route,
      locators,
      visible: true,
      enabled: !el.matches(':disabled,[aria-disabled=true]'),
      description: attr('data-agent-description'),
      context: safe(
        el.closest('[data-agent-context]')?.getAttribute('data-agent-context'),
      ),
      source: hint ? 'developer' : 'browser',
      confidence: hint ? 1 : el.id?.length ? 0.9 : 0.7,
      relationships: {
        ...attrs(['aria-controls', 'aria-labelledby', 'aria-describedby']),
        ...(form && ids.has(form) && !forbidden(form)
          ? { form: ids.get(form)! }
          : {}),
      },
      validation: attrs([
        'type',
        'required',
        'min',
        'max',
        'minlength',
        'maxlength',
        'step',
        'aria-required',
      ]),
      aria: attrs([
        'aria-selected',
        'aria-expanded',
        'aria-checked',
        'aria-haspopup',
      ]),
      action: attr('data-agent-action'),
    })
    if (
      el instanceof HTMLAnchorElement &&
      el.origin === location.origin &&
      !el.search &&
      !el.username &&
      !el.password &&
      !el.download &&
      !el.hasAttribute('download')
    )
      links.push({ id, to: el.pathname })
  }
  return { title: safe(document.title), elements, links }
}
