import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { spawn, execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { tmpdir } from 'node:os'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { once } from 'node:events'

test(
  'scanned links let the running demo agent navigate to a non-visible page',
  { timeout: 60000 },
  async (t) => {
    const cwd = await mkdtemp(join(tmpdir(), 'agentify-graph-'))
    const site = createServer((req, res) => {
      res.setHeader('content-type', 'text/html')
      res.end(
        req.url === '/'
          ? '<a href="/shop" data-agent="store">Catalog</a>'
          : req.url === '/shop'
            ? '<a href="/orders">History</a>'
            : '<title>Orders</title>',
      )
    })
    site.listen(0, '127.0.0.1')
    await once(site, 'listening')
    let agent
    t.after(async () => {
      site.close()
      if (agent?.pid && agent.exitCode === null && agent.signalCode === null) {
        const exited = once(agent, 'exit')
        agent.kill()
        await exited
      }
      await rm(cwd, { recursive: true, force: true })
    })
    const baseUrl = 'http://127.0.0.1:' + site.address().port
    await writeFile(
      join(cwd, 'agentify.config.mjs'),
      'export default ' + JSON.stringify({ baseUrl, scan: { settleMs: 20 } }),
    )
    await promisify(execFile)(
      process.execPath,
      [resolve('packages/cli/dist/cli.js'), 'scan'],
      { cwd, timeout: 30000 },
    )
    agent = spawn(
      'dotnet',
      [
        resolve(
          'server/src/Agentify.Server/bin/Debug/net10.0/Agentify.Server.dll',
        ),
        '--urls',
        'http://127.0.0.1:0',
      ],
      {
        cwd,
        env: {
          ...process.env,
          AGENTIFY_AI_PROVIDER: 'demo',
          AGENTIFY_MANIFEST: join(cwd, '.agentify', 'manifest.json'),
        },
        windowsHide: true,
      },
    )

    const url = await new Promise((ok, fail) => {
      let log = ''
      agent.once('error', fail)
      agent.once('exit', (code) =>
        fail(Error('Agent exited ' + code + ' ' + log)),
      )
      agent.stderr.on('data', (data) => {
        log += data
      })
      agent.stdout.on('data', (data) => {
        log += data
        const match = /Now listening on: (http:\/\/127\.0\.0\.1:\d+)\s/.exec(
          log,
        )
        if (match) ok(match[1])
      })
    })
    const response = await fetch(url + '/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Orders',
        route: '/',
        language: 'en',
        elements: [
          {
            id: 'store',
            role: 'link',
            enabled: true,
            name: 'Catalog',
            description: '',
          },
        ],
        flows: [],
        history: [],
        tools: [],
        status: 'idle',
      }),
    })
    assert.equal(response.status, 200)
    const reply = await response.json()
    assert.equal(reply.type, 'guide')
    assert.equal(reply.steps[0].targetId, 'store')
  },
)
