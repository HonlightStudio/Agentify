import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const files = new Map([
  ['/', ['text/html', await readFile(new URL('./index.html', import.meta.url))]],
  ['/agentify.min.js', ['text/javascript', await readFile(new URL('../../packages/sdk/dist/agentify.min.js', import.meta.url))]],
])
createServer((req, res) => {
  const match = files.get(req.url)
  if (!match) return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': match[0] + '; charset=utf-8' }).end(match[1])
}).listen(4200, '127.0.0.1', () => console.log('http://127.0.0.1:4200'))
