import { readFile, writeFile, rename } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { bbox, convert, origin, query, square, validateCore } from '../src/geo'
const get = (key: string) => {
  const i = process.argv.indexOf('--' + key)
  return i < 0 ? undefined : process.argv[i + 1]
}
const local = get('from'),
  name = get('name') ?? 'bantian'
if (!/^[a-z][a-z0-9-]{1,32}$/.test(name)) throw Error('Use a simple lowercase district name.')
const main = name === 'bantian'
const o = main ? origin : { lat: Number(get('lat')), lon: Number(get('lon')) }
const bounds = main ? bbox : square(o, Number(get('radius') || 500))
const q = query(bounds)
const raw = local
  ? await readFile(local, 'utf8')
  : execFileSync(
      'curl',
      [
        '-fsSL',
        '--max-time',
        '65',
        '-A',
        'BantianWalk/1.0 (github.com/Yeadon8888/bantian-walk)',
        '--get',
        'https://overpass-api.de/api/interpreter',
        '--data-urlencode',
        'data=' + q,
      ],
      { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 },
    )
const map = convert(JSON.parse(raw), o, bounds)
if (main) validateCore(map)
const path = 'public/data/' + name + '.json'
await writeFile(path + '.tmp', JSON.stringify(map) + '\n')
await rename(path + '.tmp', path)
console.log(path, map.at, map.bounds, map.ways.length, 'ways', map.nodes.length, 'nodes')
