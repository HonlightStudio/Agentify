import { readFileSync, mkdirSync, mkdtempSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
const size = readFileSync('packages/sdk/dist/agentify.min.js')
console.log('Standalone bytes', size.length, 'gzip', gzipSync(size).length)
if (gzipSync(size).length > 32768) throw Error('32 KiB gzip budget exceeded')
mkdirSync('.local', { recursive: true })
const cwd = mkdtempSync(resolve('.local/consumer-'))
const npm = (args, dir) =>
  execFileSync('npm', args, { cwd: dir, shell: process.platform === 'win32', encoding: 'utf8' })
const archives = ['sdk', 'cli'].map((name) => {
  const args = ['pack', '--json', './packages/' + name]
  const [pkg] = JSON.parse(npm([...args, '--dry-run']))
  console.log(
    pkg.name,
    pkg.files.map((f) => f.path),
  )
  for (const file of [
    'dist/index.d.ts',
    'dist/index.js',
    name === 'sdk' ? 'dist/agentify.min.js' : 'dist/cli.js',
    'LICENSE',
  ])
    if (!pkg.files.some((f) => f.path === file)) throw Error(file)
  return JSON.parse(npm([...args, '--pack-destination', '.local']))[0].filename
})
npm(['init', '-y'], cwd)
npm(
  ['install', '--no-audit', '--no-fund', '--prefer-offline', ...archives.map((a) => '../' + a)],
  cwd,
)
execFileSync(
  process.execPath,
  [
    '--input-type=module',
    '-e',
    "import {Agentify} from '@agentify/sdk'; import {scanSite} from '@agentify/cli'; if(!Agentify.init||!scanSite)process.exit(1)",
  ],
  { cwd },
)
execFileSync(process.execPath, ['node_modules/@agentify/cli/dist/cli.js', 'init'], {
  cwd,
  stdio: 'inherit',
})
