import { build } from 'vite'
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('..', import.meta.url))
process.chdir(root)
const data = (name, type) =>
  'data:' + type + ';base64,' + readFileSync('public/' + name).toString('base64')
const resources = {}
for (const n of ['bantian', 'dubai', 'surround', 'terrain'])
  resources['data/' + n + '.json'] = data('data/' + n + '.json', 'application/json')
for (const n of readdirSync('public/materials').filter((n) => n.endsWith('.webp')))
  resources['materials/' + n] = data('materials/' + n, 'image/webp')
for (const n of ['three-LICENSE.txt', 'MaShanZheng-OFL.txt', 'materials/README.md', 'data/README.md'])
  resources[n] = readFileSync('public/' + n, 'utf8')
const result = await build({
  configFile: false,
  base: './',
  build: {
    target: 'es2022',
    write: false,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 1200,
    modulePreload: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const files = result.output
const scripts = files.filter((f) => f.type === 'chunk')
if (scripts.length !== 1 || scripts[0].imports.length || scripts[0].dynamicImports.length)
  throw Error('Offline game must be self-contained')
const font = data('wordmark.woff2', 'font/woff2')
const css = String(files.find((f) => f.fileName.endsWith('.css')).source).replaceAll(
  '../wordmark.woff2',
  font,
)
if (!css.includes(font)) throw Error('Unresolved font')
const code = ('window.__walkFiles=' + JSON.stringify(resources) + ';\n' + scripts[0].code).replace(
  /<\/script/gi,
  '<\\/script',
)
let html = readFileSync('index.html', 'utf8')
  .replace('./wordmark.woff2', font)
  .replace('./icon.svg', data('icon.svg', 'image/svg+xml'))
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    /<script[^>]+src="\.\/src\/main\.ts"[^>]*><\/script>/,
    () => '<script type="module">' + code + '</script>',
  )
if (html.includes('src="./src/main.ts"') || !html.includes('__walkFiles'))
  throw Error('Missing inline player')
mkdirSync('portable', { recursive: true })
writeFileSync('portable/坂田漫游.html', html)
console.log('portable/坂田漫游.html', Buffer.byteLength(html), 'bytes')
