import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { chromium } from '@playwright/test'

const hosts = [
  ['node', ['examples/vanilla/serve.mjs'], 4200, '.'],
  ['dotnet', ['examples/aspnet/bin/Debug/net10.0/ReadingList.dll', '--urls', 'http://127.0.0.1:4201'], 4201, '.'],
  ['node', ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4202', '--strictPort'], 4202, 'examples/react'],
]
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL })
try {
  for (const [command, args, port, cwd] of hosts) {
    const url = 'http://127.0.0.1:' + port
    const online = () => fetch(url, { signal: AbortSignal.timeout(1000) }).then(() => true, () => false)
    assert.equal(await online(), false, 'Port already in use: ' + port)
    const app = spawn(command, args, { cwd, windowsHide: true, stdio: 'inherit' })
    try {
      for (let i = 0; i < 60 && !(await online()); i++) {
        assert.equal(app.exitCode, null, 'Failed to launch ' + url)
        await sleep(250)
      }
      const page = await browser.newPage()
      page.setDefaultTimeout(5000)
      const errors = []
      page.on('pageerror', err => errors.push(err))
      await page.goto(url)
      await page.getByText('Start tour').click()
      await page.getByText('Select Save for later.').waitFor()
      await page.getByRole('button', { name: 'Save for later' }).click()
      await page.getByText('Saved to your reading list for this visit.').waitFor()
      await page.getByText('Select Save for later.').waitFor({ state: 'hidden' })
      assert.equal(await page.locator('[data-agentify]').count(), 1)
      assert.deepEqual(errors, [])
      await page.close()
      console.log('Tour passed on ' + url)
    } finally {
      app.kill()
    }
  }
} finally {
  await browser.close()
}
