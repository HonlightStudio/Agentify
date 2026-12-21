import { randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
const token = randomBytes(32).toString('base64url')
const port = process.env.AGENTIFY_CONSOLE_PORT || '5081'
if (!process.stdout.isTTY && !process.env.AGENTIFY_CONSOLE_TOKEN) {
  console.error('Use an interactive terminal to avoid writing a generated key to logs.')
  process.exit(1)
}
const service = spawn('dotnet', ['run', '--project', 'server/src/Agentify.Server'], {
  stdio: 'inherit',
  env: { ...process.env, AGENTIFY_CONSOLE_TOKEN: process.env.AGENTIFY_CONSOLE_TOKEN || token },
})
console.log('Agentify Console  http://127.0.0.1:' + port)
if (!process.env.AGENTIFY_CONSOLE_TOKEN) console.log('Private access key (this run only)  ' + token)
service.on('exit', (code) => (process.exitCode = code ?? 1))
