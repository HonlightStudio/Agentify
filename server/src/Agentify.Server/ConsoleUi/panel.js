'use strict'
const $ = (id) => document.getElementById(id)
const labels = {
  login: ['Developer access', 'ورود به پنل توسعه‌دهنده'],
  intro: [
    'Paste the private key from the terminal that started this console.',
    'کلید دسترسی را از ترمینالی که پنل را اجرا کرده کپی کنید.',
  ],
  key: ['Access key', 'کلید دسترسی'],
  enter: ['Unlock console', 'ورود به پنل'],
  lock: ['Lock', 'قفل کردن'],
  report: ['Overview', 'گزارش عملکرد'],
  logs: ['Activity log', 'رویدادها'],
  settings: ['Settings', 'تنظیمات'],
  refresh: ['Refresh', 'به‌روزرسانی'],
  download: ['Export JSON', 'دریافت JSON'],
  volume: ['Request volume', 'تعداد درخواست‌ها'],
  window: ['Last hour', 'یک ساعت اخیر'],
  bucket: ['Requests per 5 minutes · local time', 'درخواست‌ها در بازه‌های ۵ دقیقه‌ای به وقت محلی'],
  actions: ['Top responses', 'پاسخ‌های پرتکرار'],
  all: ['View all', 'مشاهدهٔ همه'],
  recent: ['Recent events', 'آخرین رویدادها'],
  time: ['Local time', 'زمان محلی'],
  kind: ['Event', 'رویداد'],
  result: ['Result', 'نتیجه'],
  latency: ['Duration (ms)', 'زمان (میلی‌ثانیه)'],
  prev: ['Previous', 'قبلی'],
  next: ['Next', 'بعدی'],
  runtime: ['Runtime limits', 'محدودیت‌های اجرا'],
  temporary: [
    'Changes affect subsequent requests until restart. The context limit applies to model providers only.',
    'تغییرات روی درخواست‌های بعدی تا زمان راه‌اندازی مجدد اعمال می‌شوند. سقف متن فقط برای مدل‌های زبانی است.',
  ],
  timeout: ['Timeout · seconds (1–120)', 'مهلت پاسخ به ثانیه (۱ تا ۱۲۰)'],
  context: ['Context · characters (256–65,536)', 'حداکثر نویسه‌های متن مدل (۲۵۶ تا ۶۵٬۵۳۶)'],
  apply: ['Apply changes', 'اعمال تغییرات'],
  discard: ['Discard', 'لغو تغییرات'],
  deployment: ['Server configuration', 'پیکربندی سرور'],
  env: [
    'Read only · edit the server environment and restart to change these values.',
    'فقط خواندنی است. برای تغییر، متغیرهای محیطی سرور را ویرایش و سرور را دوباره اجرا کنید.',
  ],
  retention: [
    'Latest 500 events in server memory · no prompts, field values or IP addresses · locks after 10 minutes of inactivity',
    '۵۰۰ رویداد اخیر در حافظهٔ سرور، بدون پیام‌ها، مقادیر فرم یا آدرس IP · قفل خودکار پس از ۱۰ دقیقه عدم فعالیت',
  ],
  requests: ['Requests', 'درخواست‌ها'],
  success: ['HTTP success', 'پاسخ موفق HTTP'],
  errors: ['Errors', 'خطاها'],
  p95: ['P95 latency (ms)', 'صدک ۹۵ زمان پاسخ (ms)'],
  updated: ['Last refreshed', 'آخرین به‌روزرسانی'],
  request: ['Agent request', 'درخواست دستیار'],
  any: ['All events', 'همهٔ رویدادها'],
  codes: ['All statuses', 'همهٔ وضعیت‌ها'],
  ok: ['Success', 'موفق'],
  failed: ['Errors', 'خطاها'],
  none: ['No matching events', 'رویدادی با این فیلتر پیدا نشد'],
  empty: [
    'Send a request to /api/agent, then refresh. Offline tours stay in the browser.',
    'درخواستی به /api/agent بفرستید و پنل را به‌روز کنید. راهنماهای آفلاین در مرورگر اجرا می‌شوند.',
  ],
  provider: ['Provider', 'ارائه‌دهنده'],
  model: ['Model', 'مدل'],
  credential: ['Provider key', 'کلید مدل'],
  set: ['Configured', 'تنظیم شده'],
  unset: ['Unset', 'تنظیم نشده'],
  rpm: ['Requests per minute', 'درخواست در دقیقه'],
  origins: ['Allowed origins', 'مبدأهای مجاز'],
  pages: ['Pages', 'صفحه‌ها'],
  elements: ['Controls', 'کنترل‌ها'],
  links: ['Navigation links', 'پیوندها'],
  saved: ['Limits updated.', 'محدودیت‌ها به‌روز شدند.'],
  conflict: [
    'Settings changed in another tab. Discard edits and refresh.',
    'تنظیمات در پنجرهٔ دیگری تغییر کرده است. تغییرات را لغو و پنل را به‌روز کنید.',
  ],
  unauthorized: ['Access denied. Check the key.', 'کلید دسترسی را بررسی کنید.'],
  limited: ['Too many attempts. Wait one minute.', 'تعداد تلاش‌ها زیاد است. یک دقیقه صبر کنید.'],
  offline: [
    'Request failed. Check the console process and retry.',
    'درخواست انجام نشد. اجرای پنل را بررسی و دوباره تلاش کنید.',
  ],
  dirty: ['Discard unsaved changes?', 'تغییرات ذخیره‌نشده لغو شوند؟'],
  preview: ['Review new values', 'مقادیر جدید'],
  sample: ['Last hour · retained requests', 'یک ساعت اخیر · درخواست‌های ثبت‌شده'],
}
let fa = true,
  token = '',
  data = null,
  tab = 'report',
  page = 0,
  idle,
  generation = 0,
  busy = false
const t = (k) => labels[k][fa ? 1 : 0]
const time = (ts) => new Date(ts).toLocaleTimeString('en-GB', { hour12: false })
const node = (tag, text, cls = '') => {
  const el = document.createElement(tag)
  el.className = cls
  if (text !== undefined) el.textContent = text
  return el
}
function notice(key) {
  $('notice').hidden = !key
  $('notice').textContent = key ? t(key) : ''
}
function language() {
  document.documentElement.lang = fa ? 'fa' : 'en'
  document.documentElement.dir = fa ? 'rtl' : 'ltr'
  $('lang').textContent = fa ? 'English' : 'فارسی'
  document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)))
  for (const [id, keys] of [
    ['kind', ['any', 'request', 'settings']],
    ['status', ['codes', 'ok', 'failed']],
  ]) {
    const current = $(id).value
    $(id).replaceChildren(...keys.map((k) => new Option(t(k), k)))
    if (current) $(id).value = current
  }
  if (data) render()
}
function lock() {
  generation++
  token = ''
  data = null
  page = 0
  tab = 'report'
  busy = false
  clearTimeout(idle)
  $('login').hidden = false
  $('workspace').hidden = $('lock').hidden = true
  for (const id of ['key', 'context', 'timeout']) $(id).value = ''
  for (const id of [
    'rows',
    'details',
    'stats',
    'breakdown',
    'stamp',
    'bars',
    'changes',
    'axis',
    'count',
    'empty',
  ])
    $(id).replaceChildren()
  $('kind').selectedIndex = $('status').selectedIndex = 0
  notice(null)
  $('key').focus()
}
function touch() {
  clearTimeout(idle)
  if (token) idle = setTimeout(lock, 600000)
}
for (const name of ['pointerdown', 'keydown', 'wheel'])
  document.addEventListener(name, touch, { passive: true })
window.addEventListener('pagehide', lock)
async function sync(update) {
  if (busy) return
  busy = true
  const session = generation
  const headers = { Authorization: 'Bearer ' + token }
  async function send(path, options = {}) {
    const response = await fetch('/api/' + path, {
      headers,
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
      ...options,
    })
    if (!response.ok) throw response.status
    return response
  }
  notice(null)
  try {
    if (update) {
      headers['Content-Type'] = 'application/json'
      await send('settings', { method: 'PUT', body: JSON.stringify(update) })
      if (session !== generation) return
    }
    const state = await (await send('state')).json()
    if (session !== generation) return
    data = state
    $('login').hidden = true
    $('workspace').hidden = $('lock').hidden = false
    reset()
    page = 0
    render()
    touch()
    if (update) notice('saved')
  } catch (status) {
    if (session !== generation) return
    if (!data || status === 401 || status === 403) lock()
    notice(
      { 401: 'unauthorized', 403: 'unauthorized', 429: 'limited', 409: 'conflict' }[status] ||
        'offline',
    )
  } finally {
    if (session === generation) busy = false
  }
}
function limits() {
  return {
    revision: data.revision,
    timeoutSeconds: $('timeout').valueAsNumber,
    contextChars: $('context').valueAsNumber,
  }
}
function changed() {
  return (
    data &&
    (limits().timeoutSeconds !== data.timeoutSeconds || limits().contextChars !== data.contextChars)
  )
}
function preview() {
  $('save').disabled = $('reset').disabled = !changed()
  $('changes').textContent =
    changed() && $('limits').checkValidity()
      ? t('preview') + ' · ' + limits().timeoutSeconds + ' s / ' + limits().contextChars
      : ''
}
function reset() {
  $('timeout').value = data.timeoutSeconds
  $('context').value = data.contextChars
  preview()
}
function report() {
  const now = Date.parse(data.now)
  const requests = data.events.filter(
    (e) => e.kind === 'request' && now - Date.parse(e.at) < 3600000,
  )
  const total = requests.length,
    ok = requests.filter((e) => e.status < 400).length
  const durations = requests.map((e) => e.ms).sort((a, b) => a - b)
  const p95 = durations[Math.ceil(total * 0.95) - 1]
  const metrics = {
    requests: total,
    success: total ? Math.round((ok / total) * 1000) / 10 + '%' : '—',
    errors: total - ok,
    p95: p95 ?? '—',
  }
  const buckets = Array(12).fill(0),
    actions = new Map()
  for (const e of requests) {
    buckets[11 - Math.max(0, Math.floor((now - Date.parse(e.at)) / 300000))]++
    if (e.status < 400) actions.set(e.result, (actions.get(e.result) || 0) + 1)
  }
  return { metrics, buckets, actions: Object.fromEntries([...actions].sort((a, b) => b[1] - a[1])) }
}
function chart() {
  const { metrics, buckets, actions } = report()
  $('stats').replaceChildren(
    ...Object.entries(metrics).map(([k, v]) => {
      const card = node('div', undefined, 'card')
      card.append(node('small', t(k)), node('strong', v))
      return card
    }),
  )
  $('bars').replaceChildren(
    ...buckets.map((n, i) => {
      const bar = node('div')
      bar.style.height = (100 * n) / Math.max(1, ...buckets) + '%'
      bar.title = time(Date.parse(data.now) - (12 - i) * 300000) + ' · ' + n
      bar.setAttribute('aria-label', bar.title)
      bar.setAttribute('role', 'img')
      return bar
    }),
  )
  $('axis').replaceChildren(
    ...[60, 30, 0].map((m) => node('span', time(Date.parse(data.now) - m * 60000).slice(0, 5))),
  )
  $('breakdown').replaceChildren()
  if (!Object.keys(actions).length) $('breakdown').append(node('p', t('empty')))
  for (const [k, n] of Object.entries(actions).slice(0, 5)) {
    const row = node('div', undefined, 'bar'),
      meter = node('meter')
    row.append(node('code', k), node('b', n))
    meter.max = metrics.requests
    meter.value = n
    meter.setAttribute('aria-label', k)
    $('breakdown').append(row, meter)
  }
}
function filtered() {
  const kind = $('kind').value,
    status = $('status').value
  return data.events.filter(
    (e) =>
      (kind === 'any' || e.kind === kind) &&
      (status === 'codes' || (status === 'ok') === e.status < 400),
  )
}
function table() {
  const logs = tab === 'logs',
    items = logs ? filtered() : data.events
  $('logtitle').textContent = t(logs ? 'logs' : 'recent')
  $('filters').hidden = !logs
  $('more').hidden = logs
  const rows = items.slice(page * 12, page * 12 + (logs ? 12 : 5))
  $('rows').replaceChildren(
    ...rows.map((e) => {
      const row = node('tr')
      for (const v of [
        new Date(e.at).toLocaleDateString('en-GB', { month: '2-digit', day: '2-digit' }) +
          ' ' +
          time(e.at),
        t(e.kind),
        node('code', e.result),
        node('span', e.status, 'badge' + (e.status >= 400 ? ' bad' : '')),
        e.kind === 'settings' ? '—' : String(e.ms),
      ]) {
        const cell = node('td')
        cell.append(v)
        row.append(cell)
      }
      return row
    }),
  )
  $('empty').hidden = !!rows.length
  $('empty').textContent = t(data.events.length ? 'none' : 'empty')
  $('pager').hidden = !logs || items.length <= 12
  $('count').textContent = page + 1 + ' / ' + Math.ceil(items.length / 12)
  $('prev').disabled = !page
  $('next').disabled = (page + 1) * 12 >= items.length
}
function render() {
  for (const button of document.querySelectorAll('[data-tab]'))
    button.setAttribute('aria-current', tab === button.dataset.tab ? 'page' : 'false')
  $('title').textContent = t(tab)
  $('stamp').textContent =
    t('updated') + ' ' + time(data.now) + (tab === 'report' ? ' · ' + t('sample') : '')
  $('settings').hidden = tab !== 'settings'
  $('report').hidden = tab !== 'report'
  $('activity').hidden = $('download').hidden = tab === 'settings'
  if (tab === 'report') chart()
  if (tab !== 'settings') table()
  else {
    const values = {
      provider: data.provider,
      model: data.model || '—',
      credential: t(data.keyConfigured ? 'set' : 'unset'),
      rpm: data.requestsPerMinute,
      origins: data.origins.join('\n'),
      pages: data.pages,
      elements: data.elements,
      links: data.links,
    }
    $('details').replaceChildren(
      ...Object.entries(values).map(([k, v]) => {
        const row = node('div'),
          dd = node('dd', v)
        dd.dir = 'auto'
        row.append(node('dt', t(k)), dd)
        return row
      }),
    )
    preview()
  }
}
function navigate(key) {
  if (busy || !data || (changed() && !confirm(t('dirty')))) return
  reset()
  tab = key
  page = 0
  notice(null)
  render()
}
$('login').onsubmit = (e) => {
  e.preventDefault()
  if (busy) return
  token = $('key').value.trim()
  $('key').value = ''
  touch()
  sync()
}
$('lang').onclick = () => {
  fa = !fa
  notice(null)
  language()
}
$('lock').onclick = lock
$('limits').oninput = preview
$('limits').onsubmit = (e) => {
  e.preventDefault()
  if (changed()) sync(limits())
}
$('reset').onclick = reset
$('refresh').onclick = () => {
  if (!changed() || confirm(t('dirty'))) sync()
}
for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => navigate(b.dataset.tab)
$('more').onclick = () => navigate('logs')
$('kind').onchange = $('status').onchange = () => {
  page = 0
  table()
}
$('prev').onclick = () => {
  page--
  table()
}
$('next').onclick = () => {
  page++
  table()
}
$('download').onclick = () => {
  const output =
    tab === 'logs'
      ? { at: data.now, events: filtered() }
      : { at: data.now, minutes: 60, bucketMinutes: 5, ...report() }
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(output, null, 2)], { type: 'application/json' }),
  )
  const a = node('a')
  a.href = url
  a.download = 'agentify-' + tab + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
language()
