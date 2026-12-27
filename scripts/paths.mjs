/** Test routes after the complete 3D scene has registered its furniture and landscaping. */
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'
import { chromium } from '@playwright/test'
const server = await createServer({
  server: { port: 0, host: '127.0.0.1', open: false },
  logLevel: 'error',
})
await server.listen()
let b
try {
  b = await chromium.launch({
    channel: process.env.CHROMIUM === 'bundled' ? undefined : 'chrome',
    args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
  })
  const page = await b.newPage({ viewport: { width: 1270, height: 768 } })
  page.on('pageerror', (e) => {
    console.error(e.message.slice(-180))
    process.exitCode = 1
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(-420))
      process.exitCode = 1
    }
  })
  const crop = JSON.parse(readFileSync('public/data/bantian.json', 'utf8'))
  crop.bounds = [-417, -417, 417, 417]
  for (const key of ['ways', 'nodes'])
    crop[key] = crop[key].filter((f) => f.pts.some(([x, z]) => Math.abs(x) <= 417 && Math.abs(z) <= 417))
  await page.addInitScript(
    (snapshot) => localStorage.setItem('bantian.3d.v1:map.custom', snapshot),
    JSON.stringify(crop),
  )
  for (const query of ['', '?dubai', '?local=1']) {
    await page.goto(server.resolvedUrls.local[0] + query)
    await page.waitForFunction(() => window.play && !document.querySelector('#boot'))
    const results = await page.evaluate(() => {
      const w = window.play,
        errors = [],
        timings = [],
        counts = {},
        main = w.stops
      const s = w.outdoor
      if (w.city === 'custom' && main.length < 4) errors.push(['no photo stops', main.length])
      const attempt = (src, target, log) => {
        const start = performance.now()
        w.pos = src.slice()
        w.routeTo(target)
        counts[log] = (counts[log] || 0) + 1
        const dt = performance.now() - start
        const end = w.nav.at(-1)
        timings.push([dt, src, target.id])
        if (!end) {
          errors.push([src, target.id, 'no route'])
          return
        }
        let p = src.slice()
        for (const e of w.nav) {
          const step = s.move(p, e[0] - p[0], e[1] - p[1])
          if (Math.hypot(...step.map((v, i) => v - e[i])) > 0.063) {
            errors.push([src, target.id, 'stuck', e, step])
            return
          }
          p = step
        }
        w.pos = p
        w.nav = []
        w.next = undefined
        w.checkPOI()
        if (target.id !== 'walkTo' && w.near?.id !== target.id)
          errors.push([src, target.id, 'arrived at', w.near?.id])
      }
      if (w.fly) w.toggleFly(false)
      const origins = [[...w.pos]]
      for (const spot of main) {
        w.arrive(spot)
        if (w.near?.id !== spot.id) errors.push(['direct', spot.id, w.near?.id])
        if (s.hit(...w.pos, 0.46)) errors.push(['spawn', spot.id])
        origins.push(w.pos.slice())
      }
      for (let i = 0; i < origins.length; i++) {
        const source = origins[i]
        for (let j = 0; j < main.length; j++) {
          if (j === i - 1) continue
          attempt(source, main[j], 'routes')
        }
      }
      let pos = origins[0]
      for (const at of w.street.line) {
        attempt(pos, { id: 'walkTo', at, name: 'star' }, 'starlight')
        pos = at
      }
      return {
        counts,
        errors: errors.slice(0, 14),
        errorCount: errors.length,
        slow: timings.sort((a, b) => b[0] - a[0]).slice(0, 2),
      }
    })
    console.log('district', query || 'Bantian', JSON.stringify(results))
    if (results.errorCount) process.exitCode = 1
  }
} finally {
  await b?.close()
  await server.close()
}
