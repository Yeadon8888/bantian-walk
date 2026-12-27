import { frame, origin, type LatLon } from './geo'

/** Parse only coordinates explicitly present in the pasted text. Never follow a URL. */
export function parseCoordinate(value: string): LatLon | undefined {
  let text = value.trim()
  if (!text || text.length > 4096) return
  try {
    text = decodeURIComponent(text)
  } catch {
    return
  }
  const float = '([-+]?\\d{1,3}(?:\\.\\d+)?)'
  const pair = float + '\\s*[,，/ ]\\s*' + float
  const forms = [
    new RegExp('^' + pair + '$'),
    new RegExp('!3d' + float + '!4d' + float + '(?=$|[!&#])'),
    new RegExp('(?:[?&](?:query|q|center|ll)=|@|#map=\\d+(?:\\.\\d+)?/)' + pair + '(?=$|[/?&#, ])'),
  ]
  for (const form of forms) {
    const pair = text.match(form)
    if (!pair) continue
    const lat = Number(pair[1]),
      lon = Number(pair[2])
    if (Math.abs(lat) <= 84 && Math.abs(lon) <= 179.94) return { lat, lon }
  }
}

// Known viewpoints are offered locally. The player can still query fresh OSM
// geometry at any coordinate without substituting a hand-picked destination.
const anchors: [string, number, number, number][] = [
  ['vista', 0, 0, 32],
  ['work', -59, 1, 59],
  ['deck', 59, -1, 59],
  ['music', -82, 149, 60],
  ['lake', 206, 329, 126],
  ['tea', -216, 99, 83],
  ['rail', -132, 116, 49],
  ['court', 65, 115, 52],
  ['plaza', 0, 74, 40],
  ['cat', 0, 151, 51],
  ['vista', 0, 198, 48],
]
export function nearbyView(point: LatLon) {
  const [x, z] = frame(origin).project(point)
  let nearest = '',
    best = Infinity
  for (const [id, u, v, radius] of anchors) {
    const d = Math.hypot(x - u, z - v)
    if (d <= radius && d < best) {
      best = d
      nearest = id
    }
  }
  return nearest
}
