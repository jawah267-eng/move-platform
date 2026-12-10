import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const BASE = 'http://localhost:5173'
const PORT = 9333
const ROOT = resolve('demo')
const PROFILE = join(process.env.TEMP || '.', `aera-rec-${Date.now()}`)

const sessions = {
  office: { id: 'usr_demo_office', name: 'AERA Rental Office', role: 'office' },
  dispute: { id: 'usr_demo_dispute', name: 'AERA Dispute Desk', role: 'dispute' },
  renter: { id: 'usr_demo_renter', name: 'Rana Haddad', role: 'renter' },
}

function launch() {
  return spawn(
    CHROME,
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${PROFILE}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--disable-gpu',
      '--force-device-scale-factor=1',
      '--window-size=1440,900',
      '--font-render-hinting=none',
      'about:blank',
    ],
    { stdio: 'ignore' },
  )
}

async function waitForDevtools() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`)
      if (res.ok) return await res.json()
    } catch {
      // still booting
    }
    await sleep(250)
  }
  throw new Error('Chrome DevTools did not start')
}

async function newTarget() {
  const res = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })
  if (!res.ok) throw new Error(`Could not create target: ${res.status}`)
  return res.json()
}

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url)
    this.id = 0
    this.pending = new Map()
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data)
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) reject(new Error(msg.error.message))
        else resolve(msg.result)
      }
    })
  }
  ready() {
    return new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true })
      this.ws.addEventListener('error', reject, { once: true })
    })
  }
  send(method, params = {}) {
    this.id += 1
    const id = this.id
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }
}

function frameDir(name) {
  const dir = join(ROOT, name)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  return dir
}

async function run() {
  launch()
  await waitForDevtools()
  const target = await newTarget()
  const cdp = new CDP(target.webSocketDebuggerUrl)
  await cdp.ready()
  await cdp.send('Page.enable')
  await cdp.send('Runtime.enable')
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  })

  const evaluate = async (expression) => {
    const res = await cdp.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.text)
    return res.result?.value
  }

  const boot = async (role) => {
    await cdp.send('Page.navigate', { url: `${BASE}/login` })
    await sleep(900)
    const session = sessions[role]
    await evaluate(
      `localStorage.setItem('aera.lang','ar');localStorage.setItem('aera.session.v1',${JSON.stringify(
        JSON.stringify(session),
      )});void 0`,
    )
  }

  const nav = async (path) => {
    await cdp.send('Page.navigate', { url: `${BASE}${path}` })
    await sleep(400)
    for (let i = 0; i < 40; i += 1) {
      const state = await evaluate('document.readyState')
      if (state === 'complete') break
      await sleep(150)
    }
    await evaluate(
      `Promise.all(Array.from(document.images).map((img) => img.complete ? 1 : new Promise((r) => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); setTimeout(r, 2500) }))).then(() => document.fonts.ready).then(() => 1)`,
    )
    await sleep(650)
  }

  const shot = async (dir, index, label) => {
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' })
    const file = join(dir, `${String(index).padStart(3, '0')}-${label}.png`)
    writeFileSync(file, Buffer.from(data, 'base64'))
    return file
  }

  const capture = async (dir, counter, label, y) => {
    await evaluate(`window.scrollTo({ top: ${Math.max(0, Math.round(y))}, behavior: 'instant' })`)
    await sleep(380)
    counter.value += 1
    await shot(dir, counter.value, label)
  }

  const sectionY = async (id) =>
    evaluate(`(document.getElementById('${id}')?.getBoundingClientRect().top ?? 0) + window.scrollY - 80`)

  const clickText = async (text, tag = 'a,button') => {
    const ok = await evaluate(`(() => {
      const nodes = Array.from(document.querySelectorAll(${JSON.stringify(tag)}));
      const el = nodes.find((n) => (n.textContent || '').trim().includes(${JSON.stringify(text)}));
      if (!el) return false;
      el.click();
      return true;
    })()`)
    if (!ok) throw new Error(`Could not click: ${text}`)
    await sleep(900)
  }

  const typeInto = async (selector, text, index = 0) => {
    const ok = await evaluate(`(() => {
      const el = document.querySelectorAll(${JSON.stringify(selector)})[${index}];
      if (!el) return false;
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, ${JSON.stringify(text)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.focus();
      return true;
    })()`)
    if (!ok) throw new Error(`Could not type into ${selector}`)
    await sleep(450)
  }

  const clickHref = async (href) => {
    const ok = await evaluate(`(() => {
      const el = document.querySelector('a[href="${href}"]');
      if (!el) return false;
      el.click();
      return true;
    })()`)
    if (!ok) throw new Error(`Could not click href: ${href}`)
    await sleep(1100)
  }

  const cardY = async (href) =>
    evaluate(
      `(() => { const el = document.querySelector('a[href="${href}"]'); if (!el) return 0; return el.getBoundingClientRect().top + window.scrollY - 240 })()`,
    )

  const build = async (dir, counter) => {
    // Frame sequence to MP4 with crossfades.
    const files = counter.files
    const per = 2.2
    const fade = 0.45
    const args = ['-y']
    files.forEach((file) => args.push('-loop', '1', '-t', String(per), '-i', file))
    const parts = []
    files.forEach((_, i) => parts.push(`[${i}:v]scale=1440:900,setsar=1,fps=30[v${i}]`))
    let last = 'v0'
    for (let i = 1; i < files.length; i += 1) {
      const offset = i * (per - fade)
      const out = i === files.length - 1 ? 'outv' : `x${i}`
      parts.push(`[${last}][v${i}]xfade=transition=fade:duration=${fade}:offset=${offset.toFixed(3)}[${out}]`)
      last = out
    }
    args.push(
      '-filter_complex',
      parts.join(';'),
      '-map',
      `[${last}]`,
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '20',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      join(ROOT, 'videos', `${dir}.mp4`),
    )
    await new Promise((res, rej) => {
      const proc = spawn('ffmpeg', args, { stdio: 'ignore' })
      proc.on('exit', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}`))))
      proc.on('error', rej)
    })
  }

  mkdirSync(join(ROOT, 'videos'), { recursive: true })

  // ---------------------------------------------------------------- office
  {
    const dir = frameDir('office')
    const counter = { value: 0, files: [] }
    const rec = async (label, y) => {
      counter.value += 1
      counter.files.push(await (async () => {
        await evaluate(`window.scrollTo({ top: ${Math.max(0, Math.round(y))}, behavior: 'instant' })`)
        await sleep(420)
        await shot(dir, counter.value, label)
        return join(dir, `${String(counter.value).padStart(3, '0')}-${label}.png`)
      })())
    }

    await boot('office')
    await evaluate(`localStorage.removeItem('aera.scenario.v1'); void 0`)
    await nav('/office')
    await rec('dashboard', 0)
    await rec('demo-card', await cardY('/office/scenario'))
    await clickText('فتح حالة الإرجاع')
    await rec('hero', 0)
    await rec('claim', 620)
    await rec('contract', await sectionY('case-summary'))
    await rec('handover', await sectionY('case-handover'))
    await rec('return', await sectionY('case-return'))
    await rec('statements', await sectionY('case-statements'))
    await typeInto(
      'textarea',
      'راجعنا صور الإرجاع: الخدش في المصد الخلفي بطول ١٢ سم ويظهر في صور التسليم نفسها. نطلب مقارنة الصور من مراجع بشري، ونؤكد أن الرسوم المتفق عليها ٥٠ وحدة فقط، ويبقى ١٢٠ وحدة مجمّدة حتى القرار.',
    )
    await rec('reply-draft', (await sectionY('case-statements')) + 260)
    await clickText('إرسال الرد وطلب المراجعة البشرية')
    await rec('reply-sent', (await sectionY('case-statements')) + 120)
    await rec('ledger', await sectionY('case-ledger'))
    await rec('timeline', await sectionY('case-timeline'))
    await rec('hero-review', 0)
    await build('office', counter)
  }

  // --------------------------------------------------------------- dispute
  {
    const dir = frameDir('dispute')
    const counter = { value: 0, files: [] }
    const rec = async (label, y) => {
      counter.value += 1
      await evaluate(`window.scrollTo({ top: ${Math.max(0, Math.round(y))}, behavior: 'instant' })`)
      await sleep(420)
      await shot(dir, counter.value, label)
      counter.files.push(join(dir, `${String(counter.value).padStart(3, '0')}-${label}.png`))
    }

    await boot('dispute')
    await nav('/disputes')
    await rec('dashboard', 0)
    await rec('demo-card', await cardY('/disputes/scenario'))
    await clickText('فتح حالة الأدلة')
    await rec('hero', 0)
    await rec('steps', 560)
    await rec('evidence', await sectionY('case-evidence'))
    await rec('evidence-table', (await sectionY('case-evidence')) + 720)
    await rec('statements', await sectionY('case-statements'))
    await typeInto(
      'textarea',
      'طابقت الصورتين: اللوح نفسه، الطول ١٢ سم، والحافة السطحية نفسها. الخدش موثّق قبل التسليم، لذلك أرجّح رد المطالبة. سأعرض النتيجتين ثم أثبّت القرار.',
    )
    await rec('note-draft', (await sectionY('case-statements')) + 300)
    await clickText('إضافة ملاحظة داخلية')
    await rec('ledger-frozen', await sectionY('case-ledger'))
    await clickText('رفض المطالبة')
    await rec('preview-reject', await sectionY('case-ledger'))
    await rec('decision-preview', await sectionY('case-decision'))
    await clickText('قبول ٨٠ وحدة')
    await rec('preview-partial', await sectionY('case-ledger'))
    await rec('decision', await sectionY('case-decision'))
    await typeInto(
      'textarea',
      'قبلت ٨٠ وحدة من قيمة الإصلاح بعد مقارنة الصور. يُفرج عن ٤٠ وحدة من المبلغ المجمّد، وتبقى الرسوم المتفق عليها ٥٠ وحدة خارج النزاع.',
      1,
    )
    await rec('decision-note', (await sectionY('case-decision')) + 290)
    await clickText('تثبيت القرار البشري')
    await rec('resolved', await sectionY('case-decision'))
    await rec('ledger-result', await sectionY('case-ledger'))
    await rec('timeline', await sectionY('case-timeline'))
    await build('dispute', counter)
  }

  // -------------------------------------------------------------- customer
  {
    const dir = frameDir('customer')
    const counter = { value: 0, files: [] }
    const rec = async (label, y) => {
      counter.value += 1
      await evaluate(`window.scrollTo({ top: ${Math.max(0, Math.round(y))}, behavior: 'instant' })`)
      await sleep(420)
      await shot(dir, counter.value, label)
      counter.files.push(join(dir, `${String(counter.value).padStart(3, '0')}-${label}.png`))
    }

    await boot('renter')
    await nav('/cars')
    await rec('browse', 0)
    await typeInto('input[type="search"]', 'اللاذقية')
    await rec('filtered', 240)
    await clickHref('/cars/car_city_01')
    await rec('car-detail', 0)
    await rec('car-detail-specs', 520)
    await evaluate(
      `(() => { const el = document.querySelector('a[href="/scenario/customer"]'); if (el) el.scrollIntoView({ block: 'center' }); return !!el })()`,
    )
    await sleep(400)
    await rec('car-detail-demo', await evaluate('window.scrollY'))
    await clickText('افتح ملف الحالة التجريبي لهذه السيارة')
    await rec('hero', 0)
    await rec('summary', 600)
    await rec('journey', 780)
    await rec('contract', await sectionY('case-summary'))
    await rec('handover', await sectionY('case-handover'))
    await rec('return', await sectionY('case-return'))
    await rec('evidence', await sectionY('case-evidence'))
    await rec('statements', await sectionY('case-statements'))
    await rec('ledger', await sectionY('case-ledger'))
    await rec('decision', await sectionY('case-decision'))
    await rec('timeline', await sectionY('case-timeline'))
    await build('customer', counter)
  }

  console.log('done')
  cdp.ws.close()
}

run()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
