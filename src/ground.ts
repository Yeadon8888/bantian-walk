import * as T from 'three'
import { type District, type Feature, type Point, outline, roadWidth, random } from './geo'
import { Batch, Surfaces, makeMesh, texture, tau } from './kit'
import { dist, interpolate, rect, ring } from './space'
import { type Weather } from './sky'
import { materialMap } from './materials'
import { glow, wash } from './lighting'

function tileSet(type: 'stone' | 'grass' | 'road' | 'deck') {
  if (type !== 'deck') {
    const cfg: Record<string, [string, number, number, number, number]> = {
      stone: ['concrete_pavement', 0.253, 2.22, 2.456, 2.811],
      grass: ['grass_ground', 0.153, 1.058, 1.89, 0.92],
      road: ['clean_asphalt', 0.235, 1.37, 1.405, 1.55],
    }
    const [name, scale, r, g, b] = cfg[type]
    const m = new T.MeshLambertMaterial({
      map: materialMap(name, scale),
      vertexColors: true,
      side: T.DoubleSide,
      color: new T.Color().setRGB(r, g, b),
    })
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\nfloat variation=texture2D(map,vMapUv*.115).g; diffuseColor.rgb*=.82+.23*smoothstep(.019,.46,variation);',
      )
    }
    return m
  }
  const r = random(867)
  const tex = texture(512, 512, (g, W, H) => {
    g.fillStyle = '#5b493e'
    g.fillRect(0, 0, W, H)
    for (let j = 0; j < 512; j += 32)
      for (let i = -256; i < 512; i += 256) {
        const a = i + ((j / 32) % 2) * 128
        g.fillStyle = 'hsl(27 38% ' + (48 + r() * 16) + '%)'
        g.fillRect(a + 1, j + 1, 254, 30)
        g.fillStyle = '#ffffff66'
        g.fillRect(a + 1, j + 1, 254, 1)
        for (let k = 0; k < 38; k++) {
          g.fillStyle = '#6d342321'
          g.fillRect(a + 1 + r() * 40, j + 1 + r() * 29, r() * 194, r() * 1.4 + 0.2)
        }
        for (const k of [7, 248])
          for (const z of [6, 22]) {
            g.fillStyle = '#683520'
            g.fillRect(a + k, j + z, 2, 2)
          }
      }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.setScalar(0.237)
  return new T.MeshLambertMaterial({ map: tex, vertexColors: true, side: T.DoubleSide })
}
import { boardwalk, deckLevel, shorePath } from './shore'
import { promenade } from './boardwalk'
import { Water } from './water'
function path(geom: Surfaces, a: Point, b: Point, width: number, y: number, c: number, cap = 0.01) {
  const l = dist(a, b)
  if (l < 0.05) return
  geom.horizontal(
    rect((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, l + cap, width, -Math.atan2(b[1] - a[1], b[0] - a[0])),
    y,
    c,
  )
}
export function offset(a: Point, b: Point, d: number, t: number): Point {
  const [x, z] = interpolate(a, b, t),
    l = dist(a, b) || 1
  return [x - ((b[1] - a[1]) * d) / l, z + ((b[0] - a[0]) * d) / l]
}
export function ground(scene: T.Group, b: Batch, map: District, bt: boolean, env: Weather) {
  const grass = new Surfaces(),
    paving = new Surfaces(),
    roads = new Surfaces(),
    pool = new Water(env),
    varnish = new Surfaces(),
    deck = new Surfaces()
  if (!env.relief && !env.desert) grass.horizontal(rect(0, 0, 5200, 5200), -0.044, 0xcadec0)
  if (env.desert) paving.horizontal(rect(0, 0, 9400, 9400), -0.04, 0xffedcd)
  const light = 0xf3f1e4
  const roadList: Feature[] = []
  const tile = tileSet('stone')
  const grassTile = tileSet('grass')
  for (const f of map.ways) {
    const t = f.t,
      pts = outline(f.pts)
    if (t.natural === 'water' && pts.length >= 3) {
      pool.add(pts, 0.066 - 0.032)
      continue
    }
    if (pts.length > 2) {
      if (
        t.landuse === 'residential' ||
        t.landuse === 'industrial' ||
        t.landuse === 'education' ||
        t.landuse === 'commercial'
      )
        paving.horizontal(
          pts,
          -0.029 + (f.id % 29) * 0.0002,
          t.landuse === 'industrial' ? 0xcccbc7 : 0xe4e5df,
        )
      if (t.natural === 'wood' || t.leisure === 'park' || t.landuse === 'grass' || t.leisure === 'garden')
        grass.horizontal(pts, -0.005, 0x77b090)
      if (t.leisure === 'pitch' && bt) paving.horizontal(pts, 0.001, 0x7ec99c)
    }
    if (!t.highway) continue
    const width = roadWidth(t)
    if (width < 0.3) continue
    const car = width >= 4 && !['pedestrian', 'footway', 'steps', 'path', 'cycleway'].includes(t.highway)
    const road = car ? roads : paving
    if (car) roadList.push(f)
    const y = car ? 0.045 : 0.025
    for (let i = 1; i < f.pts.length; i++) {
      const a = f.pts[i - 1],
        d = f.pts[i],
        l = dist(a, d)
      if (l < 0.1) continue
      if (car && width >= 6) path(paving, a, d, width + 6, 0.014, 0xe0e1de, 1.4)
      path(road, a, d, width, y, car ? 0xffffff : 0xf0eee3, 0.18)
      if (i > 1 && l > 1.2)
        road.horizontal(ring(a[0], a[1], width * 0.498, width * 0.498, 10), y, 0xffffff)
      if (!car || width < 5 || l < 2.5) continue
      if (env.desert && l < 1400) {
        for (let j = 4; j < l; j += 15.6) {
          const [x, z] = offset(a, d, (width * 0.5 + 0.26) * (j % 2 > 0.94 ? 1 : -1), j / l)
          glow(b, x, 0.46, z, 5.6, 0xffb054, 1.15)
          wash(b, x, z, 13.2, 0xffab63, 0.413)
        }
      }
      const edge = width * 0.5 - 0.23
      for (const u of [-edge, edge]) {
        const v = Math.min(0.14, 1.9 / l)
        path(varnish, offset(a, d, u, v), offset(a, d, u, 1 - v), 0.125, 0.064, 0xe7eae1)
      }
      if (t.oneway !== 'yes') {
        path(varnish, a, d, 0.155, 0.064, 0xf9b440, -0.55)
      }
      if (l > 6 && width > 6) {
        const marks = t.oneway === 'yes' ? [0] : width > 11 ? [-width * 0.23, width * 0.23] : []
        for (let j = 2; j < l - 3; j += 6.8)
          for (const u of marks)
            path(varnish, offset(a, d, u, j / l), offset(a, d, u, (j + 3) / l), 0.144, 0.065, 0xf5f2da)
      }
    }
  }
  for (const f of map.ways) {
    if (!f.t.building || f.t.building === 'train_station') continue
    const pts = f.pts
    if (pts.length < 3) continue
    paving.horizontal(outline(pts), -0.01, 0xc1c8cc)
  }
  const cross = (x: number, z: number, l: number, turn = 0) => {
    for (let k = -l / 2 + 0.65; k < l / 2; k += 0.91) {
      const dx = Math.cos(turn) * k,
        dz = -Math.sin(turn) * k
      varnish.horizontal(rect(x + dx, z + dz, 0.43, 4.65, turn), 0.072, light)
    }
  }
  if (bt) {
    paving.horizontal(rect(-4, 69, 277, 279), 0.003, 0xfefeff)
    paving.horizontal(rect(-165, 106, 23, 213), 0.005, 0xebe7dc)
    paving.horizontal(rect(-96, 261, 73, 62), -0.002, 0xd4dcd8)
    paving.horizontal(rect(0, 147, 45, 156), 0.012, 0xfff9eb)
    for (const xx of [-19, -15.7, 15.7, 19]) {
      path(paving, [xx, 17], [xx, 216], 0.72, 0.023, 0xaba796)
      path(varnish, [xx, 17], [xx, 216], 0.077, 0.029, 0xfff6d0)
    }
    for (const [x, z, w, d] of [
      [-41, 85, 63, 14],
      [33, 84, 49, 14],
      [-104, 105, 65, 12],
      [34, 132, 34, 14],
      [23, 11, 6, 31],
      [-23, 11, 6, 31],
    ]) {
      paving.horizontal(rect(x, z, w, d), 0.019, 0xe4dacc)
    }
    for (const [x, z, w, d] of [
      [-114, 22, 39, 120],
      [113, 18, 28, 125],
      [-67, -52, 82, 22],
      [67, -52, 82, 22],
      [-49, 65, 42, 18],
      [50, 64, 47, 19],
      [-39, 131, 19, 60],
      [41, 176, 25, 58],
      [-87, 200, 77, 18],
      [-5, -39, 20, 32],
    ]) {
      grass.horizontal(rect(x, z, w, d), 0.032, 0xcce9af)
    }
    cross(-148, 110, 11.7, 0.017)
    cross(-149, 8, 11.4, 0.01)
    cross(-148, 211, 11.4, 0)
    cross(2, 223.5, 8.4, Math.PI / 2)
    cross(126, 223, 9, Math.PI / 2)
    cross(-4, -81, 14.5, Math.PI / 2)
    deck.horizontal(boardwalk, deckLevel, 0xffffff)
    path(paving, shorePath[1], shorePath[2], 5.5, 0.046, 0xede2ce)
    path(paving, shorePath[1], shorePath[0], 5.5, 0.044, 0xe4cba3)
    promenade(scene, b)
    const pl = ring(0, 74, 10.8, 10.8, 60)
    paving.horizontal(pl, 0.043, 0xb4c3bb)
    for (let i = 0; i < 60; i++) {
      for (const r of [5.5, 9.9, 10.65]) {
        const a = (i * tau) / 60,
          c = a + tau / 60
        path(
          varnish,
          [r * Math.cos(a), 74 + r * Math.sin(a)],
          [r * Math.cos(c), 74 + r * Math.sin(c)],
          0.13,
          0.055,
          0xffefba,
        )
      }
    }
  } else {
    for (const f of map.ways)
      if (f.t.highway === 'pedestrian' && f.pts.length >= 4 && dist(f.pts[0], f.pts.at(-1)!) < 0.05)
        paving.horizontal(outline(f.pts), 0.01, 0xffefd8)
  }
  if (grass.pos.length) makeMesh(scene, grass.build(), grassTile, false).layers.enable(2)
  if (paving.pos.length) makeMesh(scene, paving.build(), tile, false).layers.enable(2)
  if (roads.pos.length) makeMesh(scene, roads.build(), tileSet('road'), false).layers.enable(2)
  if (deck.pos.length) makeMesh(scene, deck.build(), tileSet('deck'), false)
  if (varnish.pos.length)
    makeMesh(
      scene,
      varnish.build(),
      new T.MeshLambertMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
      false,
    )
  pool.build(scene, bt)
  return { roadList, pool }
}
