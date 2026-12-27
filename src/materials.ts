import { asset } from './assets'
import * as T from 'three'

const loader = new T.TextureLoader()
const pool = new Map<string, T.Texture>()
const loaded: Promise<T.Texture>[] = []
export function materialMap(name: string, repeat = 1, srgb = true, sky = false) {
  const key = [name, repeat, srgb, sky].join(':')
  let tex = pool.get(key)
  if (tex) return tex
  let accept!: (t: T.Texture) => void
  const ready = new Promise<T.Texture>((resolve) => (accept = resolve))
  tex = loader.load(asset('materials/' + name + '.webp'), accept, undefined, () => {
    console.warn('材质未加载', name)
    accept(tex!)
  })
  tex.name = name
  tex.wrapS = T.RepeatWrapping
  if (!sky) tex.wrapT = T.RepeatWrapping
  tex.repeat.setScalar(repeat)
  tex.anisotropy = sky ? 1 : 6
  if (srgb) tex.colorSpace = T.SRGBColorSpace
  loaded.push(ready)
  pool.set(key, tex)
  return tex
}
export const readyMaps = () => Promise.all(loaded)
