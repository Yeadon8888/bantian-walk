import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { neighbourhood } from './custom'

let errors: string[] = []
const click = (p: Page, id: string) => p.locator('#' + id).click()
const key = (p: Page, k: string) => p.keyboard.press(k)
async function ready(p: Page) {
  await expect(p.locator('body')).toHaveAttribute('data-ready', '1', { timeout: 35000 })
  await expect(p.locator('#boot')).toHaveCount(0)
  await expect(p.locator('#world')).toBeVisible()
}
async function visit(p: Page, opt = '') {
  await p.goto((process.env.PORTABLE === '1' ? '' : './') + opt, { waitUntil: 'domcontentloaded' })
  await ready(p)
}
const where = (p: Page, s: string) => expect(p.locator('#location')).toHaveText(s)
const can = (p: Page, s: string) => expect(p.locator('#use')).toContainText(s)
async function go(p: Page, id: string, how = 'direct') {
  await click(p, 'map')
  await click(p, 'poi-' + id)
  await click(p, how)
  await expect(p.locator('[role=dialog]')).toHaveCount(0)
  if (how !== 'guide') await p.waitForTimeout(290)
}
async function hold(p: Page, key: string, ms: number) {
  await p.keyboard.down(key)
  await p.waitForTimeout(ms)
  await p.keyboard.up(key)
}
test.beforeEach(({ page }) => {
  errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /材质未加载|WebGL: INVALID|GL_INVALID|feedback loop/i.test(m.text()))
      errors.push(m.text().slice(0, 220))
  })
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().includes('overpass-api'))
      errors.push(String(r.status()) + ' ' + r.url().split('?')[0])
  })
})
test.afterEach(() => {
  expect(errors).toEqual([])
})
test('walk, rotate, change time, frame a landmark and land', async ({ page: p }) => {
  await visit(p)
  await where(p, '棕榈大道')
  const map = () => p.locator('#minimap').evaluate((m) => (m as HTMLCanvasElement).toDataURL())
  const origin = await map()
  await hold(p, 'w', 740)
  await expect.poll(map).not.toBe(origin)
  await p.mouse.move(470, 355)
  await p.mouse.down()
  await p.mouse.move(640, 446, { steps: 8 })
  await p.mouse.up()
  await click(p, 'sun')
  await expect(p.locator('#sun')).toHaveAttribute('title', /日落/)
  await go(p, 'court', 'scene')
  await where(p, '木棉水庭')
  await go(p, 'court')
  await can(p, '拨动风铃')
  await key(p, 'e')
  await expect(p.locator('#alert')).toContainText('风铃响了')
  await go(p, 'vista')
  await where(p, '双塔全景')
  await expect(p.locator('#fly')).toHaveAttribute('aria-pressed', 'true')
  await click(p, 'walk')
  await where(p, '棕榈大道')
  await click(p, 'fly')
  const ground = await map()
  await hold(p, 'e', 810)
  await expect.poll(map).not.toBe(ground)
  await key(p, 'f')
  await expect(p.locator('#walk')).toHaveAttribute('aria-pressed', 'true')
  await key(p, 'h')
  await expect(p.locator('#map')).not.toBeVisible()
  await key(p, 'Escape')
  await expect(p.locator('#map')).toBeVisible()
})
test('enter west lobby, follow a route, design and print, persist progress', async ({ page: p }) => {
  await visit(p)
  await go(p, 'work')
  await can(p, '进入西座大堂')
  await click(p, 'use')
  await where(p, '西座 · 迎宾厅')
  await go(p, 'lift', 'guide')
  await expect(p.locator('#travel')).toContainText('高速电梯')
  await can(p, '上 36 层')
  await key(p, 'e')
  await where(p, '36F · 云上工作室')
  await go(p, 'screen')
  await can(p, '设计海报')
  await click(p, 'use')
  await click(p, 'theme2')
  await click(p, 'proof')
  await expect(p.locator('#alert')).toContainText('预览')
  await go(p, 'print', 'guide')
  await can(p, '打印海报')
  await key(p, 'e')
  await expect(p.locator('#alert')).toContainText('海报已挂起')
  await go(p, 'light')
  await can(p, '切换灯光')
  await click(p, 'use')
  await expect(p.locator('#alert')).toContainText('会议灯已关闭')
  await key(p, 'Escape')
  await where(p, '双子塔 · 西座')
  await p.reload()
  await ready(p)
  await click(p, 'settings')
  await click(p, 'journal')
  await expect(p.locator('#go-work small')).toHaveText('云端')
})
test('play the theatre keyboard, collect a rooftop postcard and download a rendered photo', async ({
  page: p,
}) => {
  await visit(p)
  await go(p, 'music', 'scene')
  await where(p, '文化艺术中心')
  await expect(p.locator('#fly')).toHaveAttribute('aria-pressed', 'true')
  await click(p, 'walk')
  await where(p, '文化艺术中心')
  await can(p, '走进小剧场')
  await go(p, 'music')
  await can(p, '走进小剧场')
  await key(p, 'e')
  await where(p, '星河 · 小剧场')
  await go(p, 'piano')
  await can(p, '演奏旋律')
  await click(p, 'use')
  for (const note of '13565321') await key(p, note)
  await expect(p.locator('#cue')).toContainText('旋律完整了')
  await click(p, 'pianoEnd')
  await click(p, 'fly')
  await where(p, '文化艺术中心')
  await go(p, 'deck')
  await can(p, '直达观景台')
  await click(p, 'use')
  await where(p, '东座 · 观景台')
  await go(p, 'photo')
  await can(p, '拍纪念照')
  await click(p, 'use')
  await expect(p.locator('.photograph')).toContainText('云上见')
  const photo = p.locator('#shot')
  await expect(photo).toBeVisible()
  expect(await photo.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(640)
  const pictures = new Set([await photo.getAttribute('src')])
  for (const i of [1, 2]) {
    await click(p, 'lens' + i)
    await expect(p.locator('#lens' + i)).toHaveAttribute('aria-pressed', 'true')
    await expect(photo).toBeVisible()
    pictures.add(await photo.getAttribute('src'))
  }
  expect(pictures.size).toBe(3)
  const [download] = await Promise.all([p.waitForEvent('download'), p.locator('a[download]').click()])
  const bytes = await readFile(await download.path())
  expect(bytes.readUInt16BE(0)).toBe(0xffd8)
  expect(bytes.length).toBeGreaterThan(10000)
  await click(p, 'backPhoto')
  await key(p, 'Escape')
  await where(p, '双子塔 · 东座')
})
test('compose three character portraits without changing the walking camera or costume', async ({
  page: p,
}) => {
  await visit(p, '?spot=court&time=sunset')
  await where(p, '木棉水庭')
  const subject = p.locator('#character')
  await expect(subject).not.toHaveClass(/on/)
  await click(p, 'take')
  const picture = p.locator('#shot')
  const captures = new Set([await picture.getAttribute('src')])
  for (const pose of ['wave', 'dance', 'cheer']) {
    await click(p, 'pose-' + pose)
    await expect(p.locator('#pose-' + pose)).toHaveAttribute('aria-pressed', 'true')
    await expect(picture).toBeVisible()
    captures.add(await picture.getAttribute('src'))
  }
  expect(captures.size).toBe(4)
  await click(p, 'pose-normal')
  await click(p, 'backPhoto')
  await where(p, '木棉水庭')
  await expect(subject).not.toHaveClass(/on/)
  await go(p, 'vista')
  await click(p, 'take')
  await expect(p.locator('#pose-wave')).toHaveCount(0)
  await click(p, 'backPhoto')
})
test('meet the cat, sit, play the fountain, make tea, transfer and visit the lake', async ({
  page: p,
}) => {
  await visit(p)
  await go(p, 'cat')
  await can(p, '摸摸阿饼')
  await click(p, 'use')
  await can(p, '和阿饼道别')
  await key(p, 'e')
  await can(p, '摸摸阿饼')
  await go(p, 'bench')
  await can(p, '坐下')
  await click(p, 'use')
  await can(p, '起身')
  await click(p, 'use')
  await go(p, 'plaza')
  await can(p, '打开音乐喷泉')
  await click(p, 'use')
  await can(p, '关闭音乐喷泉')
  await click(p, 'use')
  await go(p, 'tea')
  await can(p, '调一杯果茶')
  await click(p, 'use')
  await expect(p.locator('#brew')).toBeDisabled()
  await click(p, 'fruit1')
  await click(p, 'base0')
  await click(p, 'brew')
  await expect(p.locator('#alert')).toContainText('青柠乌龙')
  await go(p, 'rail')
  await can(p, '选择站口')
  await click(p, 'use')
  await click(p, 'rail-railA1')
  await where(p, '雅宝站 · A1 口')
  await go(p, 'lake')
  await can(p, '呼唤小黄鸭')
  // The ducks drift relative to the camera, so aim along the waterline.
  const cursor = p.locator('#world')
  let caught = false
  for (let x = 636; x < 1010; x += 24) {
    await p.mouse.move(x, 384)
    if (await cursor.evaluate((o) => o.style.cursor === 'pointer')) {
      await p.mouse.click(x, 384)
      caught = true
      break
    }
  }
  expect(caught).toBe(true)
  await expect(p.locator('#alert')).toContainText('小鸭子')
})
test('export an articulated GLB and finish all nine scooter gates', async ({ page: p }) => {
  await visit(p)
  await click(p, 'character')
  await click(p, 'suit2')
  await expect(p.locator('#character')).toHaveClass(/on/)
  await click(p, 'character')
  const [file] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), click(p, 'glb')])
  const model = await readFile(await file.path())
  expect(model.toString('ascii', 0, 4)).toEqual('glTF')
  expect(model.readUInt32LE(4)).toEqual(2)
  expect(model.readUInt32LE(8)).toEqual(model.length)
  const data = JSON.parse(model.toString('utf8', 20, 20 + model.readUInt32LE(12)))
  const nodes = data.nodes.map((r: { name: string }) => r.name)
  expect(nodes).toEqual(
    expect.arrayContaining([
      'Head',
      'Spine',
      'Eye.R',
      'Eye.L',
      'Leg.L',
      'Leg.R',
      'Arm.R',
      'Arm.L',
      'Daypack',
    ]),
  )
  expect(nodes).not.toContain('contact shadow')
  expect(nodes).not.toContain('Kick scooter')
  expect(data.animations.map((a: { name: string }) => a.name)).toEqual([
    'Idle',
    'Walk',
    'Run',
    'Wave',
    'Dance',
    'Jump',
    'Sit',
    'Fly',
  ])
  for (const a of data.animations) {
    expect(a.channels.length).toBeGreaterThan(4)
    for (const { target } of a.channels) expect(nodes[target.node]).toBeTruthy()
  }
  for (const mesh of data.meshes)
    for (const primitive of mesh.primitives) {
      expect(data.accessors[primitive.attributes.POSITION].count).toBeGreaterThan(2)
    }
  await click(p, 'close')
  await go(p, 'race')
  await can(p, '滑板计时赛')
  await click(p, 'use')
  await click(p, 'raceStart')
  await expect(p.locator('#travel')).toContainText('1 / 9')
  await p.keyboard.down('w')
  try {
    await expect(p.locator('#alert')).toContainText('完赛', { timeout: 29000 })
  } finally {
    await p.keyboard.up('w')
  }
  await expect(p.locator('#route')).not.toBeVisible()
  await click(p, 'settings')
  await click(p, 'journal')
  await expect(p.locator('.dialog p')).toContainText('滑板')
})
test('export, read, reopen and restore a local map without a map service', async ({ page: p }) => {
  await visit(p)
  await click(p, 'settings')
  await click(p, 'about')
  const [file] = await Promise.all([p.waitForEvent('download'), click(p, 'getData')])
  const data = await readFile(await file.path())
  await click(p, 'mapSelect')
  await p
    .locator('#snapshotFile')
    .setInputFiles({ name: 'wrong.json', mimeType: 'application/json', buffer: Buffer.from('[1,2]') })
  await expect(p.locator('#taskMsg')).toContainText('无法读取地图')
  const [pick] = await Promise.all([p.waitForEvent('filechooser'), click(p, 'loadSnapshot')])
  await pick.setFiles({ name: 'export.json', mimeType: 'application/json', buffer: data })
  await expect(p.locator('[role=dialog] h3')).toHaveText('坂田精细场景')
  await Promise.all([p.waitForEvent('domcontentloaded'), click(p, 'openSnapshot')])
  await ready(p)
  await click(p, 'settings')
  await click(p, 'places')
  await expect(p.locator('#original')).toBeVisible()
  await Promise.all([p.waitForEvent('domcontentloaded'), click(p, 'original')])
  await ready(p)
  await click(p, 'settings')
  await click(p, 'places')
  await expect(p.locator('#original')).toHaveCount(0)
})

test('open an exact-centre custom crop offline, walk it and return to the curated district', async ({
  page: p,
}) => {
  await visit(p)
  await click(p, 'settings')
  await click(p, 'places')
  await p.locator('#snapshotFile').setInputFiles({
    name: 'crop.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(neighbourhood())),
  })
  await expect(p.locator('[role=dialog] h3')).toHaveText('自选街区')
  await Promise.all([p.waitForEvent('domcontentloaded'), click(p, 'openSnapshot')])
  await ready(p)
  await where(p, '自选街区')
  await expect(p.locator('#fly')).toHaveAttribute('aria-pressed', 'true')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(250)
  await click(p, 'walk')
  await expect(p.locator('#walk')).toHaveAttribute('aria-pressed', 'true')
  const mini = () => p.locator('#minimap').evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  const start = await mini()
  await hold(p, 'w', 620)
  await expect.poll(mini).not.toBe(start)
  const east = 'snap1190193567'
  await go(p, east, 'scene')
  await expect(p.locator('#fly')).toHaveAttribute('aria-pressed', 'true')
  await where(p, '深圳星河双子塔东座')
  await click(p, 'walk')
  await can(p, '街拍打卡')
  await p.setViewportSize({ width: 1280, height: 750 })
  await click(p, 'use')
  await expect(p.locator('.photograph')).toContainText('已获得「街拍」印记')
  await expect(p.locator('#shot')).toBeVisible()
  await click(p, 'pose-wave')
  await expect(p.locator('#shot')).toHaveAttribute('src', /^data:image\/jpeg/)
  await click(p, 'backPhoto')
  await expect(p.locator('#visits')).toHaveText('街拍 1 / 6')
  await p.reload()
  await ready(p)
  await expect(p.locator('#visits')).toHaveText('街拍 1 / 6')
  await click(p, 'settings')
  await click(p, 'journal')
  await expect(p.locator('#go-' + east + ' small')).toHaveText('街拍')
  await click(p, 'go-' + east)
  await can(p, '街拍打卡')
  await click(p, 'settings')
  await click(p, 'places')
  await expect(p.locator('#city-custom')).toHaveClass(/on/)
  await Promise.all([p.waitForEvent('domcontentloaded'), click(p, 'city-bantian')])
  await ready(p)
  await where(p, '棕榈大道')
  await go(p, 'court')
  await can(p, '拨动风铃')
})
test('switch to Dubai and return, test input validation and export attribution data', async ({
  page: p,
}) => {
  await visit(p)
  await click(p, 'settings')
  await click(p, 'places')
  await p.fill('#pasteCoords', 'https://maps.app.goo.gl/shortlink')
  await expect(p.locator('#taskMsg')).toContainText('短链接')
  await p.fill('#pasteCoords', 'https://www.google.com/maps/@22.607457,114.056587,15z')
  await expect(p.locator('#lat')).toHaveValue('22.6074570')
  await expect(p.locator('#lon')).toHaveValue('114.0565870')
  await expect(p.locator('#nearby')).toContainText('双塔全景')
  await click(p, 'nearby')
  await where(p, '双塔全景')
  await click(p, 'settings')
  await click(p, 'places')
  await p.fill('#lat', '98')
  await expect(p.locator('#nearby')).toBeHidden()
  await click(p, 'build')
  await expect(p.locator('#taskMsg')).toContainText('纬度')
  await click(p, 'city-dubai')
  await p.waitForURL(/dubai/)
  await ready(p)
  await where(p, '哈利法塔')
  await click(p, 'walk')
  await go(p, 'dub2')
  await can(p, '吹口哨')
  await click(p, 'use')
  await click(p, 'settings')
  await click(p, 'about')
  const [file] = await Promise.all([p.waitForEvent('download'), click(p, 'getData')])
  const map = JSON.parse(await readFile(await file.path(), 'utf-8'))
  expect(map.ways.length).toBeGreaterThan(500)
  expect(map.origin.lat).toBeCloseTo(25.197, 2)
  await click(p, 'mapSelect')
  await click(p, 'city-bantian')
  await p.waitForURL((u) => !u.search.includes('dubai'))
  await ready(p)
  await where(p, '棕榈大道')
})

test.describe('phone', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  })
  test('land, walk with the virtual joystick, rotate, open the map and take a portrait', async ({
    page: p,
  }) => {
    await visit(p)
    await where(p, '双塔全景')
    const tap = (id: string) => p.locator('#' + id).tap()
    await tap('walk')
    await expect(p.locator('#walk')).toHaveAttribute('aria-pressed', 'true')
    const box = await p.locator('#joy').boundingBox()
    expect(box).toBeTruthy()
    const before = () => p.locator('#minimap').evaluate((m) => (m as HTMLCanvasElement).toDataURL())
    const start = await before()
    const session = await p.context().newCDPSession(p)
    const touch = async (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
      })
    if (!box) throw Error('No joystick')
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2
    await touch('touchStart', x, y)
    await touch('touchMove', x, y - 44)
    await p.waitForTimeout(780)
    await touch('touchEnd')
    await expect.poll(before).not.toBe(start)
    const moved = await before()
    await touch('touchStart', 305, 369)
    await touch('touchMove', 229, 414)
    await touch('touchEnd')
    await expect.poll(before).not.toBe(moved)
    await tap('mini')
    await tap('poi-court')
    await tap('scene')
    await where(p, '木棉水庭')
    await tap('map')
    await tap('mobileClose')
    await tap('character')
    await tap('suit3')
    await tap('take')
    await expect(p.locator('#shot')).toBeVisible()
    await tap('pose-wave')
    await expect(p.locator('#pose-wave')).toHaveAttribute('aria-pressed', 'true')
    await expect(p.locator('#shot')).toBeVisible()
    await tap('backPhoto')
    await expect(p.locator('#character')).toHaveClass(/on/)
    await p.setViewportSize({ width: 844, height: 390 })
    await tap('map')
    await tap('poi-work')
    await tap('direct')
    await can(p, '进入西座大堂')
    await tap('use')
    await where(p, '西座 · 迎宾厅')
    await tap('fly')
    await where(p, '双子塔 · 西座')
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
})

test('aim at the sky canopy to control its lights and double-click a walkable path', async ({
  page: p,
}) => {
  await visit(p, '?spot=arcade&time=night')
  await where(p, '星光雨廊')
  await go(p, 'arcade')
  await can(p, '切换灯光秀')
  await p.mouse.click(683, 317)
  await expect(p.locator('#alert')).toContainText('流金')
  for (const theme of ['碧海', '晚霞', '已关闭']) {
    await key(p, 'e')
    await expect(p.locator('#alert')).toContainText(theme)
  }
  await go(p, 'cat', 'scene')
  const image = () => p.locator('#minimap').evaluate((m) => (m as HTMLCanvasElement).toDataURL())
  const before = await image()
  await p.mouse.dblclick(604, 577, { delay: 37 })
  await expect.poll(image).not.toBe(before)
  await expect(p.locator('#route')).not.toBeVisible()
  await go(p, 'cat')
  await can(p, '摸摸阿饼')
  await p.mouse.click(683, 398)
  await can(p, '和阿饼道别')
  await key(p, 'c')
  await go(p, 'arcade')
  await can(p, '切换灯光秀')
  await go(p, 'plaza')
  await can(p, '打开音乐喷泉')
  await go(p, 'work')
  await can(p, '进入西座大堂')
})
