import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
import { tmpdir } from 'node:os'
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises'
import {
  configuration,
  scanSite,
  manifest,
  typescriptAdapter,
} from '../dist/index.js'

test('config rejects unknown keys and credential collection', () => {
  for (const bad of [
    { privacy: { ignoreInputValues: false } },
    { baseUrl: 'https://user@example.com' },
    { scan: { maxPges: 10 } },
  ])
    assert.throws(() =>
      configuration.parse({ baseUrl: 'http://localhost', ...bad }),
    )
})
test('AST detects literals and skips dynamic expressions and private fields', () => {
  const source =
    '<Route path="/products"><input name="search" data-agent="filter" data-agent-action="open"/><input name="password"/><Link to={custom}/><aside data-agent-ignore><input name="ignored"/></aside></Route>'
  assert.deepEqual(
    typescriptAdapter.parse('x.tsx', source).map((f) => f.value),
    ['/products', 'search', 'filter', 'open'],
  )
  assert.equal(
    typescriptAdapter.parse('x.js', 'const route={path:"/home"}')[0].value,
    '/home',
  )
})

test('local discovery, privacy, role state, incremental reuse and CLI', async (t) => {
  const cwd = await mkdtemp(join(tmpdir(), 'agentify-'))
  const cli = (...args) =>
    promisify(execFile)(
      process.execPath,
      [resolve(import.meta.dirname, '../dist/cli.js'), ...args],
      {
        cwd,
      },
    )
  const hits = []
  let content = 'First'
  const server = createServer((req, res) => {
    hits.push(req.method + ' ' + req.url)
    if (req.url === '/@vite/client') {
      res.setHeader('content-type', 'application/javascript')
      return res.end('document.getElementById("ready").textContent="Dynamic"')
    }
    if (req.url === '/robots.txt')
      return res.end('User-agent: *\nDisallow: /internal')
    res.setHeader('content-type', 'text/html')
    if (req.url === '/shop')
      return res.end(
        '<title>' + content + '</title><button>' + content + '</button>',
      )
    res.end(`<a href="/shop" data-agent="store">Shop</a><a href="/shop#section">Again</a>
 <a href="/internal">Internal</a><a href="/logout">Sign out</a><a href="/other?secret=a">Other</a>
 <form id="new"><label for="q">Find it</label><input id="q" required value="CANARY"><input type=password id="CANARY">
 <input type=hidden id="CANARY2"><textarea id="notes">CANARY</textarea>
 <button data-agent-sensitive>CANARY</button><button>OK</button></form>
 <div data-agent-ignore><button>CANARY</button></div><button hidden>CANARY</button><button class="private">CANARY</button>
 <button id="ready">Starting</button><script src="/@vite/client"></script><script>fetch('/mutate',{method:'POST'}); setTimeout(()=>document.body.insertAdjacentHTML('beforeend','<button id="later">Ready</button>'),10)</script>`)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    server.close()
    await rm(cwd, { recursive: true, force: true })
  })
  const baseUrl = 'http://127.0.0.1:' + server.address().port
  const overrides = join(cwd, 'patch.json'),
    storageState = join(cwd, 'auth.json')
  await writeFile(storageState, JSON.stringify({ cookies: [], origins: [] }))
  await writeFile(
    overrides,
    JSON.stringify({
      elements: [{ route: '/', id: 'q', description: 'Search field' }],
    }),
  )
  const cfg = {
    baseUrl,
    output: join(cwd, 'out'),
    privacy: { excludeSelectors: ['.private'] },
    scan: { settleMs: 150 },
    overrides,
    profiles: { editor: { storageState } },
  }
  await cli('init')
  await assert.rejects(cli('init'), /EEXIST/)
  await writeFile(
    join(cwd, 'agentify.config.mjs'),
    'export default ' + JSON.stringify(cfg),
  )
  const first = await cli('scan', '--profile', 'editor', '--json')
  assert.equal(JSON.parse(first.stdout).counts.pages, 2)
  const path = join(cfg.output, 'profiles', 'editor', 'manifest.json')
  const data = manifest.parse(JSON.parse(await readFile(path, 'utf8')))
  assert.equal(data.profile, 'editor')
  assert.doesNotMatch(JSON.stringify(data), /CANARY/)
  assert.deepEqual(
    data.navigation.map((e) => e.to),
    ['/shop', '/shop'],
  )
  assert.ok(data.elements.some((e) => e.id === 'ready' && e.name === 'Dynamic'))
  const q = data.elements.find((e) => e.id === 'q')
  assert.equal(q.name, 'Find it')
  assert.equal(q.description, 'Search field')
  assert.ok('required' in q.validation)
  assert.ok(data.workflows[0].targets.includes('q'))
  assert.equal(data.workflows[0].verified, false)
  assert.throws(() => manifest.parse({ ...data, elements: [] }))
  content = 'Changed'
  const updated = await scanSite(cfg, { profile: 'editor', update: true })
  assert.deepEqual(updated.report.unchanged, ['/'])
  assert.deepEqual(updated.report.changed, ['/shop'])
  assert.ok(!hits.some((hit) => /POST|internal|logout|other/.test(hit)))
  assert.match((await cli('inspect', '--profile', 'editor')).stdout, /Changed/)
  assert.match((await cli('preview', '--profile', 'editor')).stdout, /inferred/)
  assert.match((await cli('validate', '--profile', 'editor')).stdout, /Valid/)
  await writeFile(path, '{}')
  await assert.rejects(cli('validate', '--profile', 'editor'))
})
