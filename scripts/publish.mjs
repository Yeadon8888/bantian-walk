/** Manual GitHub Pages release. Use a private index, keep the working tree on main. */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'
const root = fileURLToPath(new URL('..', import.meta.url))
const dist = join(root, 'dist')
function git(...args) {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  }).trim()
}
if (
  !existsSync(join(dist, '.nojekyll')) ||
  !readFileSync(join(dist, 'index.html'), 'utf8').includes('./assets/')
)
  throw Error('Build the static application first.')
const ref = 'refs/heads/gh-pages'
const local = 'refs/remotes/origin/gh-pages'
const sha = git('rev-parse', 'HEAD')
if (git('status', '--porcelain') || git('branch', '--show-current') !== 'main')
  throw Error('Commit source changes on main before publishing.')
if (sha !== git('rev-parse', 'origin/main')) throw Error('Push main before publishing.')
const remote = git('ls-remote', '--heads', 'origin', ref).split(/\s/)[0]
if (remote) git('fetch', '--quiet', 'origin', ref + ':' + local)
const dir = mkdtempSync(join(tmpdir(), 'bantian-pages-'))
try {
  const env = {
    ...process.env,
    GIT_INDEX_FILE: join(dir, 'index'),
    GIT_WORK_TREE: dist,
    GIT_DIR: resolve(root, git('rev-parse', '--git-dir')),
  }
  const index = (...args) => execFileSync('git', args, { env, cwd: dist, encoding: 'utf8' }).trim()
  index('read-tree', '--empty')
  index('add', '--all', '--', '.')
  const files = index('ls-files').split('\n')
  for (const path of files) {
    if (
      !/^(index\.html|\.nojekyll|wordmark\.woff2|icon\.svg|[A-Za-z0-9-]+\.txt|assets\/[A-Za-z0-9_.-]+\.(js|css)|materials\/(README\.md|[a-z0-9_]+\.webp)|data\/(README\.md|bantian\.json|dubai\.json|terrain\.json|surround\.json))$/.test(
        path,
      )
    )
      throw Error('Unexpected file in dist: ' + path)
  }
  const tree = index('write-tree')
  if (remote && tree === git('rev-parse', remote + '^{tree}')) {
    console.log('No change in static output.')
  } else {
    const out = git(
      'commit-tree',
      tree,
      ...(remote ? ['-p', remote] : []),
      '-m',
      'Publish Bantian Walk from ' + sha.slice(0, 10),
    )
    git('push', 'origin', out + ':' + ref)
    console.log('Published', files.length, 'files at', out.slice(0, 10))
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
