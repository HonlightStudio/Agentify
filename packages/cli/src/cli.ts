#!/usr/bin/env node
import { parseArgs } from 'node:util'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { writeFile } from 'node:fs/promises'
import { configuration, manifest, scanSite } from './index.js'
import { directory, readJson } from './scanner.js'

const starter = `export default {
  baseUrl: 'http://localhost:3000',
  scan: {
    maxPages: 100,
    maxDepth: 5,
    include: ['/**'],
    exclude: ['/logout', '/payment/**'],
    respectRobotsTxt: true
  },
  privacy: { ignoreInputValues: true, excludeSelectors: [] },
  output: './.agentify'
}
`
async function run() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      config: { type: 'string', default: 'agentify.config.mjs' },
      profile: { type: 'string', default: 'public' },
      update: { type: 'boolean' },
      help: { type: 'boolean' },
      json: { type: 'boolean' },
    },
  })
  const [command] = positionals
  if (values.help || !command) {
    console.log(
      'Agentify · init | scan [--update] | validate | inspect | preview [--profile NAME] [--config FILE] [--json]',
    )
    return
  }
  if (
    positionals.length !== 1 ||
    !['init', 'scan', 'validate', 'inspect', 'preview'].includes(command)
  )
    throw Error('Unknown command. Run agentify --help.')
  const file = resolve(values.config)
  if (command === 'init') {
    await writeFile(file, starter, { flag: 'wx' })
    console.log('Created ' + file + '. Edit baseUrl before scanning.')
    return
  }
  const config = configuration.parse(
    (await import(pathToFileURL(file).href)).default,
  )
  const dir = directory(config, values.profile)
  if (command === 'scan') {
    const { report } = await scanSite(config, {
      profile: values.profile,
      update: values.update,
      progress: values.json ? undefined : console.error,
    })
    console.log(
      values.json
        ? JSON.stringify(report)
        : 'Agentify · ' + dir + ' · ' + JSON.stringify(report.counts),
    )
    return
  }
  const data = manifest.parse(await readJson(join(dir, 'manifest.json')))
  if (
    data.profile !== values.profile ||
    data.baseUrl !== new URL(config.baseUrl).href
  )
    throw Error('Manifest profile or base URL mismatch')
  if (values.json) {
    console.log(JSON.stringify(data))
    return
  }
  if (command === 'validate') {
    console.log(
      'Valid Agentify manifest v' + data.version + ' · ' + data.profile,
    )
    return
  }
  // Escape terminal control characters in inspected website data.
  const quote = (s: string) => JSON.stringify(s)
  for (const page of data.pages) {
    console.log(quote(page.route) + ' · ' + quote(page.title))
    if (command === 'inspect') {
      for (const e of data.elements.filter((e) => e.route === page.route))
        console.log(
          '  ' + [e.id, e.role, e.name, e.description].map(quote).join(' '),
        )
    } else {
      for (const edge of data.navigation.filter((n) => n.from === page.route))
        console.log('  → ' + quote(edge.to) + ' via ' + quote(edge.id))
      for (const w of data.workflows.filter((w) => w.route === page.route))
        console.log(
          '  ? inferred ' +
            quote(w.title) +
            ': ' +
            w.targets.map(quote).join(' → '),
        )
    }
  }
}
run().catch((error: Error) => {
  console.error('Agentify · ' + error.message)
  process.exitCode = 1
})
