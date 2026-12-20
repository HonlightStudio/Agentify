// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest'
import { Agentify, validParameters, states } from '../../packages/sdk/src/index'
import { match, parseResponse, validateConfig, validateFlow } from '../../packages/sdk/src/schema'
import { snapshot, resolve } from '../../packages/sdk/src/dom'
import { Machine } from '../../packages/sdk/src/guide'
import { fa } from '../../packages/sdk/src/locale'
const flow = { id: 'a', title: 'Save draft', steps: [{ target: 'save', message: 'Save' }] }
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})
it('rejects invalid config and navigation', () => {
  expect(() => validateConfig({ maxElements: -1 })).toThrow()
  expect(() =>
    validateFlow({ ...flow, steps: [{ ...flow.steps[0], route: '//bad.test' }] }),
  ).toThrow()
  expect(() => validateFlow({ ...flow, steps: [] })).toThrow()
})
it('traverses conditional steps and guards branch bounds', () => {
  const g = new Machine({
    ...flow,
    steps: [{ ...flow.steps[0], when: () => false }, ...flow.steps],
  })
  g.enter(0)
  expect(g.index).toBe(1)
  g.enter(2)
  expect(g.phase).toBe('completed')
  expect(() => g.enter(-1)).toThrow()
})
it('keeps ties unresolved', () => {
  expect(match([flow, flow], 'save')).toBeUndefined()
  expect(match([flow], 'how to save a draft')).toBe(flow)
})
it('rejects extra model capabilities', () => {
  expect(() => parseResponse({ type: 'explain', message: 'hi', script: 'alert()' })).toThrow()
  expect(() =>
    parseResponse({
      type: 'guide',
      message: 'hi',
      steps: [{ action: 'click', targetId: 'a', waitFor: 'click', instruction: 'ok' }],
    }),
  ).toThrow()
})
it('validates parameters and denies undeclared keys', () => {
  const schema = { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }
  expect(validParameters(schema, { id: 'a' })).toBe(true)
  expect(validParameters(schema, { id: 5 })).toBe(false)
  expect(validParameters(schema, { id: 'a', role: 'owner' })).toBe(false)
})
it('excludes credentials, ignored descendants and control values', () => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 20, 20))
  vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList)
  document.body.innerHTML =
    '<label for="n">Name</label><input id="n" value="secret"><input type=password><input autocomplete="cc-number"><button>Save<span data-agent-ignore>Private</span></button>'
  const items = snapshot().map((x) => x.item)
  expect(items.map((i) => i.name)).toEqual(['Name', 'Save'])
  expect(JSON.stringify(items)).not.toContain('secret')
})
it('prefers explicit hints and refuses duplicates', () => {
  vi.stubGlobal('CSS', { escape: (s: string) => s })
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 20, 20))
  vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList)
  document.body.innerHTML =
    '<button data-agent="save">Draft</button><button id="save">Publish</button>'
  expect(resolve('save')?.textContent).toBe('Draft')
  document.body.insertAdjacentHTML('beforeend', '<button data-agent="save">Other</button>')
  expect(resolve('save')).toBeUndefined()
})
it('updates, localizes, unsubscribes and disposes singleton', () => {
  vi.stubGlobal('matchMedia', () => new EventTarget())
  const a = Agentify.init(),
    fn = vi.fn()
  expect(Agentify.init({ language: 'fa' })).toBe(a)
  const root = document.querySelector('[data-agentify]')!.shadowRoot!
  a.on('open', fn)
  a.open()
  a.off('open', fn)
  a.open()
  expect(fn).toHaveBeenCalledTimes(1)
  expect(root.textContent).toContain(fa['What would you like to do?'])
  for (const state of states) {
    a.setState(state)
    expect(root.querySelector('svg')?.dataset.state).toBe(state)
  }
  a.destroy()
  expect(document.querySelector('[data-agentify]')).toBeNull()
})
