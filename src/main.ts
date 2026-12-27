import './style.css'
import { loadRelief } from './relief'
import { World } from './world'
import { readCity, maps, cities, forget, goCity } from './localdata'
import { Hud, el } from './ui'
import { openAtlas } from './map-ui'
import { bindPicking } from './picking'
import { mount } from './activities'

async function boots() {
  const city = readCity()
  el('boot').querySelector('b')!.textContent = cities[city]
  document.title = cities[city] + ' · ' + (city === 'bantian' ? '星河双子塔' : '城市漫游')
  const [{ map, override }, relief] = await Promise.all([
    maps(city),
    city === 'bantian' ? loadRelief() : undefined,
  ])
  const canvas = el('world') as HTMLCanvasElement
  const world = new World(canvas, city, map, override, relief)
  const hud = new Hud(world)
  hud.openMap = () => openAtlas(hud)
  mount(hud)
  bindPicking(world, hud.interact)
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    hud.message('显卡正在恢复场景，若持续黑屏请刷新页面。', 10000)
  })
  canvas.addEventListener('webglcontextrestored', () => location.reload())
  await world.start()
  el('boot').classList.add('fade')
  setTimeout(() => el('boot').remove(), 300)
  document.body.dataset.ready = '1'
  if (import.meta.env.DEV) Object.assign(window, { play: world, hud })
  world.resume()
}
boots().catch((e) => {
  console.error(e)
  el('boot').innerHTML =
    '<b>漫游暂未启动</b><p id="reason"></p><button id="reload">重试</button><button id="home">使用坂田内置地图</button>'
  el('reason').textContent = String(e.message || e).includes('WebGL')
    ? '需要支持 WebGL 2 的浏览器，请打开硬件加速。'
    : e.message
  el('reload').onclick = () => location.reload()
  el('home').onclick = () => {
    forget('map.bantian')
    goCity('bantian')
  }
})
