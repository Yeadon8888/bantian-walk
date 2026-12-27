/** Download the four in-game GLBs from the production build, then play and check each clip. */
import { chromium } from '@playwright/test'
import { mkdir, readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve, join } from 'node:path'
import { AnimationMixer, Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import assert from 'node:assert/strict'
import validator from 'gltf-validator'

const out = resolve('portable', '团团模型')
await mkdir(out, { recursive: true })
const offline = pathToFileURL(resolve('portable/坂田漫游.html')).href
const browser = await chromium.launch({
  channel: process.env.CHROMIUM === 'bundled' ? undefined : 'chrome',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  const p = await browser.newPage({
    viewport: { width: 1120, height: 712 },
    acceptDownloads: true,
    offline: true,
  })
  p.on('pageerror', (e) => console.error(e.message))
  p.on('console', (m) => {
    if (m.type() === 'warning' || m.type() === 'error') console.log(m.text().slice(0, 221))
  })
  await p.goto(offline)
  await p.waitForSelector('body[data-ready="1"]', { state: 'attached', timeout: 30000 })
  await p.locator('#boot').waitFor({ state: 'detached' })
  const click = (id) => p.locator('#' + id).click()
  for (let i = 0; i < 4; i++) {
    await click('character')
    const label = await p.locator('#suit' + i).textContent()
    await click('suit' + i)
    await click('character')
    const [file] = await Promise.all([p.waitForEvent('download', { timeout: 16000 }), click('glb')])
    assert.equal(file.suggestedFilename(), '团团-' + label + '.glb')
    const target = join(out, file.suggestedFilename())
    await file.saveAs(target)
    const bytes = await readFile(target)
    const { issues } = await validator.validateBytes(new Uint8Array(bytes), { maxIssues: 8 })
    if (issues.numErrors || issues.numWarnings) console.log(issues.messages)
    assert.equal(issues.numErrors, 0)
    assert.equal(issues.numWarnings, 0)
    const { scene, animations } = await new GLTFLoader().parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      '',
    )
    const mixer = new AnimationMixer(scene),
      nodes = new Set()
    let faces = 0
    scene.traverse((o) => {
      if (o.isMesh) faces += (o.geometry.index || o.geometry.attributes.position).count / 3
      if (o.name) nodes.add(o.name)
    })
    assert.deepEqual(
      animations.map((a) => a.name),
      ['Idle', 'Walk', 'Run', 'Wave', 'Dance', 'Jump', 'Sit', 'Fly'],
    )
    const stats = []
    for (const clip of animations) {
      assert.ok(clip.validate())
      assert.ok(clip.tracks.length >= 5)
      const action = mixer.clipAction(clip)
      action.play()
      for (const track of clip.tracks) {
        assert.ok(nodes.has(track.name.split('.')[0]), 'Missing joint ' + track.name)
        const size = track.getValueSize()
        for (let i = 0; i < size; i++)
          assert.equal(track.values[i], track.values[track.values.length - size + i])
      }
      const bounds = new Box3(),
        heights = []
      const arm = scene.getObjectByName('ArmR')
      const shoulder = []
      assert.ok(arm, 'Right shoulder')
      for (let f = 0; f < 31; f++) {
        mixer.setTime((clip.duration * f) / 31)
        const box = new Box3().setFromObject(scene, true)
        bounds.union(box)
        heights.push(box.min.y)
        shoulder.push(arm.quaternion.z)
      }
      const size = bounds.getSize(new Vector3())
      if (clip.name === 'Idle') assert.ok(size.y > 1.31 && size.y < 1.54)
      assert.ok(size.y > 1 && size.y < 3.5 && size.x < 3 && size.z < 3)
      if (clip.name === 'Jump') assert.ok(Math.max(...heights) - Math.min(...heights) > 0.8)
      if (clip.name === 'Wave') assert.ok(Math.max(...shoulder) - Math.min(...shoulder) > 0.08)
      stats.push(clip.name + ' ' + clip.tracks.length + ' ' + size.y.toFixed(2))
      action.stop()
    }
    console.log(file.suggestedFilename(), bytes.length, 'bytes', faces, 'triangles', stats.join(', '))
    await click('close')
  }
} finally {
  await browser.close()
}
