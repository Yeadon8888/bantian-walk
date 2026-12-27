import { readSnapshot, maxFileBytes } from './snapshot'
import { poses, captions } from './portrait'
import { asset } from './assets'
import { Hud, el, button, listen, toggle, safe } from './ui'
import { goCity, getMap, save, forget, load, cities } from './localdata'
import { clockNames } from './world'
import { icon } from './icons'
import { suits } from './doll'
import { shows } from './arcade'
import { posterNames } from './rooms'
import { lenses, stationExits, findPlace, type Spot } from './places'

import { parseCoordinate, nearbyView } from './coordinates'
import { checkImported } from './validation'

const choice = (id: string, value: string, img: string, on: boolean) =>
  '<button id="' + id + '" aria-pressed="' + on + '">' + (img ? icon(img, 17) : '') + value + '</button>'
const row = (a: string, b: string) => '<div class="field"><span>' + a + '</span>' + b + '</div>'
const choices = (html: string) => '<div class="choices">' + html + '</div>'
function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
export function mount(ui: Hud) {
  const w = ui.game
  const badge = (id: string, description: string) => {
    const spot = findPlace(id)
    const unlock = spot.badge && w.mark(id, true)
    ui.message(description + (unlock ? ' · 获得「' + spot.badge + '」' : ''), 3250)
  }
  ui.picker = () => {
    const avatar = w.avatar
    ui.dialog(
      'costume',
      '漫游视角',
      '<div class="choices">' +
        choice('first', '第一人称', 'walk', !avatar) +
        choice('third', '奶娃团团', 'avatar', avatar) +
        '</div>' +
        '<hr><h3>团团的衣橱</h3><div class="palette">' +
        suits
          .map(
            (s, i) =>
              '<button id="suit' +
              i +
              '" class="' +
              (w.suit === i && avatar ? 'on' : '') +
              '"><span class="swatch" style="background:#' +
              s.base.toString(16).padStart(6, '0') +
              '"></span>' +
              s.name +
              '</button>',
          )
          .join('') +
        '</div>' +
        '<p class="fine" style="margin-top:12px">' +
        (w.city === 'bantian'
          ? '带团团收集散落在街区的 ' + w.street.tokens.length + ' 颗星光。'
          : '带团团在新街区散步。') +
        '按 C 切换视角，G 挥手，滚轮调节跟随距离。</p>' +
        '<div class="actions">' +
        button('wave', '挥手', 'hand') +
        button('dance', '跳舞', 'music') +
        (!w.fly && !w.room ? button('scoot', w.ride ? '下车' : '滑板车', 'spark') : '') +
        '</div>' +
        '<div class="linkrow">' +
        button('glb', '导出团团 · GLB 含 8 个动作', 'download', 'linkbtn') +
        '</div>',
    )
    const choose = (show: boolean, suit = w.suit) => {
      ui.close()
      if (w.seated) w.stand()
      w.setAvatar(show, suit)
      w.changed = true
      if (show) w.setPose('wave', 1.74)
      ui.message(show ? suits[suit].name + ' · 团团' : '第一人称', 1800)
    }
    listen('first', () => choose(false))
    listen('third', () => choose(true))
    suits.forEach((_, i) => listen('suit' + i, () => choose(true, i)))
    listen('wave', () => {
      choose(true)
      w.ride = false
      w.setPose('wave')
    })
    listen('dance', () => {
      choose(true)
      w.ride = false
      w.setPose('dance', 4.2)
      w.audio.bells()
    })
    listen('scoot', () => {
      const v = w.ride
      choose(true)
      w.ride = !v
      w.poseTill = 0
      w.doll.root.rotation.y = Math.PI - w.yaw
      ui.message(w.ride ? '滑板车 · K 下车' : '已收起滑板车')
    })
    listen('glb', async () => {
      const btn = el('glb') as HTMLButtonElement
      btn.disabled = true
      btn.textContent = '正在打包…'
      try {
        const suit = w.suit
        const { exportDoll } = await import('./model-export')
        download(await exportDoll(suit), '团团-' + suits[suit].name + '.glb')
        btn.disabled = false
        btn.textContent = '再下载一次 · GLB 含 8 个动作'
      } catch {
        btn.disabled = false
        btn.textContent = '导出未完成，点此重试'
      }
    })
  }
  ui.settings = () => {
    ui.dialog(
      'settings',
      '漫游设置',
      '<div class="settings">' +
        row(
          '光照',
          choices(
            clockNames.map((label, i) => choice('light' + i, label, '', w.sky.mode === i)).join(''),
          ),
        ) +
        row(
          '画面精度',
          choices(
            ['流畅', '均衡', '高清']
              .map((label, i) => choice('render' + i, label, '', w.quality === i))
              .join(''),
          ),
        ) +
        row(
          '环顾灵敏度',
          '<input id="sensitivity" type="range" aria-label="环顾灵敏度" min=".45" max="2" value="' +
            w.input.sensitivity +
            '" step=".05">',
        ) +
        row('奶娃视角', toggle('useDoll', w.avatar, '奶娃视角')) +
        row('交互音效', toggle('audio', w.audio.on, '交互音效')) +
        row('当前街区', button('places', cities[w.city], 'map', 'linkbtn')) +
        '</div><div class="actions">' +
        button('reset', '回到起点', 'reset') +
        button('zen', '纯景模式', 'expand', 'filled') +
        '</div>' +
        '<div class="linkrow">' +
        button('journal', '收集册', 'spark', 'linkbtn') +
        button('help', '操作说明', 'info', 'linkbtn') +
        button('about', '数据来源', '', 'linkbtn') +
        '</div>',
    )
    for (let i = 0; i < 3; i++) {
      listen('light' + i, () => {
        w.setTime(i)
        ui.close()
        ui.message(clockNames[i], 1350)
      })
      listen('render' + i, () => {
        w.setQuality(i)
        ui.close()
      })
    }
    el('sensitivity').oninput = (e) => {
      w.input.sensitivity = Number((e.target as HTMLInputElement).value)
      save('sensitivity', w.input.sensitivity)
    }
    listen('audio', () => {
      w.audio.on = !w.audio.on
      save('audio', w.audio.on)
      el('audio').setAttribute('aria-pressed', String(w.audio.on))
      if (w.audio.on) {
        w.audio.unlock()
        w.audio.tone(7)
      }
    })
    listen('useDoll', () => {
      w.setAvatar(!w.avatar)
      ui.close()
    })
    listen('places', mapOptions)
    listen('journal', journal)
    listen('reset', () =>
      ui.change(() => {
        if (w.room) w.setRoom('outside')
        w.resetMotion()
        if (w.city === 'custom') w.customView()
        else w.takeView(findPlace(w.city === 'dubai' ? 'dub1' : 'cat'))
      }),
    )
    listen('zen', () => {
      ui.close()
      ui.hide(true)
    })
    listen('help', help)
    listen('about', about)
  }
  function help() {
    ui.dialog(
      'help',
      '操作说明',
      '<p>拖动场景环顾，滚轮或双指缩放。用 WASD 移动，Shift 加速，方向键调整视角。地面按空格跳跃，靠近提示按 E 互动。也可以点选猫咪、风铃、旋转门等物体，双击或双点空地可短距离自动行走。</p><p>按 F 切换步行和飞行，飞行中按 E 上升、Q 下降。M 打开地图，点编号可直接到达，也能选择步行引导。按移动键会停止引导。</p><p>C 切换奶娃，G 挥手，K 切换滑板车。N 更换时段，P 拍照，H 隐藏或显示界面。Esc 关闭面板、取消路线或离开房间。</p><p>触屏左侧摇杆控制方向，推至外圈加速。点右侧按钮跳跃或升降。室内点右下角「返回」即可离开。</p><div class="actions">' +
        button('backSettings', '回到设置', 'back') +
        button('ok', '继续漫游', '', 'filled') +
        '</div>',
    )
    listen('backSettings', ui.settings)
    listen('ok', ui.close)
  }
  function journal() {
    const stamps = w.districtStops.filter((s) => s.badge)
    ui.dialog(
      'journal',
      '行走收集册',
      '<p>到访 ' +
        w.count +
        ' / ' +
        w.total +
        (w.street.tokens.length
          ? '　星光 ' + w.record.stars.length + ' / ' + w.street.tokens.length
          : '') +
        (w.record.best ? '　滑板 ' + w.record.best.toFixed(2) + ' 秒' : '') +
        '</p>' +
        (stamps.length
          ? '<div class="stack">' +
            stamps
              .map(
                (o) =>
                  '<button id="go-' +
                  o.id +
                  '"><span>' +
                  icon(w.record.badges.includes(o.id) ? 'done' : 'pin', 17) +
                  safe(o.name) +
                  '</span><small>' +
                  (w.record.badges.includes(o.id) ? o.badge : '前往') +
                  '</small></button>',
              )
              .join('') +
            '</div>'
          : '<p>自选街区支持自由探索和拍照。可以切换到坂田，收集沿途印记。</p>') +
        '<div class="linkrow">' +
        button('returnSettings', '设置', 'back', 'linkbtn') +
        button('mapSelect', '切换街区', 'map', 'linkbtn') +
        '</div>',
    )
    stamps.forEach((o) => listen('go-' + o.id, () => ui.change(() => w.arrive(o))))
    listen('returnSettings', ui.settings)
    listen('mapSelect', mapOptions)
  }
  function about() {
    const source = w.city === 'custom' || w.override ? '浏览器内的更新数据' : '随游戏发布的快照'
    ui.dialog(
      'about',
      '场景与数据',
      '<h3>' +
        cities[w.city] +
        '</h3><p>' +
        source +
        ' · ' +
        safe(w.data.at.replace('T', ' ').slice(0, 16)) +
        ' UTC<br>中心点 ' +
        w.data.origin.lat.toFixed(6) +
        '，' +
        w.data.origin.lon.toFixed(6) +
        '</p>' +
        '<p>道路、水体和楼宇轮廓取自 <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>。部分高度来自公开标签，其余由楼层或占地估算。绿化、交通与光照为场景模拟，请勿用于现实导航。</p>' +
        (w.city === 'bantian'
          ? '<p>双塔和文化艺术中心参考公开建筑资料重新建模。木棉水庭、星光雨廊、栈道、店铺、观景台与室内为游戏创作。远处山体按高程数据生成，步行区已整平。</p><p class="fine">下载 <a href="' +
            asset('data/surround.json') +
            '" download="surround.json">外围街区 · ODbL</a>　<a href="' +
            asset('data/terrain.json') +
            '" download="terrain.json">高程网格</a>　<a href="' +
            asset('data/README.md') +
            '" target="_blank" rel="noopener">数据来源</a><br>Mapzen Terrain Tiles via AWS Open Data. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey.</p>'
          : '') +
        '<p class="fine">© OpenStreetMap contributors · <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL 1.0</a>　<a href="' +
        asset('materials/README.md') +
        '" target="_blank" rel="noopener">Poly Haven · CC0</a>　<a href="' +
        asset('three-LICENSE.txt') +
        '" target="_blank" rel="noopener">Three.js</a>　<a href="' +
        asset('MaShanZheng-OFL.txt') +
        '" target="_blank" rel="noopener">马善政毛笔楷书</a></p>' +
        '<div class="actions">' +
        button('getData', '导出地图', 'download') +
        button('mapSelect', '切换街区', 'map', 'filled') +
        '</div>',
    )
    listen('getData', () =>
      download(
        new Blob([JSON.stringify(w.data)], { type: 'application/json' }),
        w.city + '-OSM-ODbL.json',
      ),
    )
    listen('mapSelect', mapOptions)
  }
  ui.mapOptions = mapOptions
  function mapOptions() {
    const o = w.geoPoint
    ui.dialog(
      'local',
      '地图与街区',
      '<div class="stack">' +
        (['bantian', 'dubai', 'custom'] as const)
          .filter((c) => c !== 'custom' || load('map.custom', null))
          .map(
            (c) =>
              '<button class="' +
              (c === w.city ? 'on' : '') +
              '" id="city-' +
              c +
              '">' +
              cities[c] +
              '<small>' +
              (c === 'bantian' ? '星河双子塔' : c === 'dubai' ? '哈利法塔' : '上次载入') +
              '</small></button>',
          )
          .join('') +
        '</div>' +
        '<hr><h3>从实时地图数据生成街区</h3><p class="fine">输入 WGS84 坐标，按需从 Overpass 查询约 830 米见方的道路、楼宇和水体。自选街区使用通用建模，结果只保存在这台设备。</p>' +
        '<input id="pasteCoords" type="text" autocomplete="off" spellcheck="false" aria-label="经纬度或带坐标的地图链接" placeholder="粘贴经纬度或带坐标的 Google 地图链接">' +
        '<div id="coords"><label>纬度<input id="lat" type="number" step="any" value="' +
        o.lat.toFixed(6) +
        '"></label><label>经度<input id="lon" type="number" step="any" value="' +
        o.lon.toFixed(6) +
        '"></label></div>' +
        '<button id="nearby" class="local-view" hidden></button>' +
        '<input type="file" id="snapshotFile" hidden accept=".json,application/json">' +
        '<div class="actions">' +
        button('loadSnapshot', '导入快照') +
        button('build', '载入自选街区', 'map', 'filled') +
        '</div>' +
        '<div class="linkrow">' +
        button('refresh', '检查坂田地图更新', 'reset', 'linkbtn') +
        (w.override && w.city === 'bantian' ? button('original', '还原内置地图', '', 'linkbtn') : '') +
        button('dataInfo', '数据来源', 'info', 'linkbtn') +
        '</div><div id="taskMsg" role="status"></div>',
    )
    for (const c of ['bantian', 'dubai', 'custom'] as const)
      listen('city-' + c, () => (c === w.city ? ui.close() : goCity(c)))
    listen('original', () => {
      forget('map.bantian')
      goCity('bantian')
    })
    listen('dataInfo', about)
    const fileInput = el('snapshotFile') as HTMLInputElement
    listen('loadSnapshot', () => fileInput.click())
    fileInput.onchange = async () => {
      const file = fileInput.files?.[0]
      if (!file) return
      fileInput.value = ''
      const status = el('taskMsg')
      status.textContent = '正在本机核对地图、地标和落脚点。'
      try {
        if (file.size > maxFileBytes) throw Error('地图文件大于 8 MB。')
        const source = await file.text()
        if (!fileInput.isConnected) return
        const { result, city } = readSnapshot(source)
        const place = city === 'bantian' ? '坂田精细场景' : '自选街区'
        const detail =
          city === 'bantian'
            ? '将替换本机的坂田快照，可在地图设置中还原内置版本。'
            : '将替换本机的上次自选街区，按通用规则生成场景。'
        ui.dialog(
          'snapshot',
          '打开地图快照',
          '<h3>' +
            place +
            '</h3><p>' +
            result.at.replace('T', ' ').slice(0, 16) +
            ' UTC · ' +
            result.ways.length +
            ' 个地物<br>中心点 ' +
            result.origin.lat.toFixed(6) +
            '，' +
            result.origin.lon.toFixed(6) +
            '</p>' +
            '<p>' +
            detail +
            '文件只在本机读取。</p><p id="saveMessage" role="status"></p>' +
            '<div class="actions">' +
            button('keepMap', '返回', 'back') +
            button('openSnapshot', '载入快照', 'map', 'filled') +
            '</div>',
        )
        listen('keepMap', mapOptions)
        listen('openSnapshot', () => {
          if (save('map.' + city, result)) goCity(city)
          else el('saveMessage').textContent = '浏览器没有足够的存储空间，已保留原地图。'
        })
      } catch (e) {
        status.textContent =
          e instanceof Error && /[\u4e00-\u9fff]/.test(e.message)
            ? e.message
            : '无法读取快照，请选择本游戏导出的地图。'
      }
    }
    const address = el('pasteCoords') as HTMLInputElement
    const nearby = el('nearby') as HTMLButtonElement
    const latField = el('lat') as HTMLInputElement,
      lonField = el('lon') as HTMLInputElement
    const closest = () => {
      const id = nearbyView({ lat: latField.valueAsNumber, lon: lonField.valueAsNumber })
      if (!id) {
        nearby.hidden = true
        nearby.onclick = null
        return
      }
      const spot = findPlace(id)
      nearby.hidden = false
      nearby.innerHTML =
        icon('pin', 16) + '<span>附近的精细场景 · ' + spot.name + '</span>' + icon('right', 15)
      nearby.onclick = () => {
        if (w.city !== 'bantian') {
          goCity('bantian', { spot: id })
          return
        }
        ui.change(() => {
          if (w.avatar) w.setAvatar(false)
          w.takeView(spot)
        })
      }
    }
    address.oninput = () => {
      nearby.hidden = true
      const msg = el('taskMsg')
      if (!address.value.trim()) {
        msg.textContent = ''
        return
      }
      const result = parseCoordinate(address.value)
      if (!result) {
        msg.textContent = '请用十进制纬度和经度或直接含坐标的链接。短链接无法在本地解析。'
        return
      }
      latField.value = result.lat.toFixed(7)
      lonField.value = result.lon.toFixed(7)
      closest()
      msg.textContent = '已在本机读取坐标，请核对后载入。'
    }
    for (const k of ['lat', 'lon'])
      el(k).oninput = () => {
        address.value = ''
        el('taskMsg').textContent = ''
        closest()
      }
    const fetchOne = async (local: boolean) => {
      const abort = new AbortController()
      ui.release = () => abort.abort()
      const loc = el('taskMsg')
      if (local && address.value.trim() && !parseCoordinate(address.value)) {
        loc.textContent = '无法识别坐标。请展开地图链接，或直接填写下面的经纬度。'
        return
      }
      const lat = (el('lat') as HTMLInputElement).valueAsNumber,
        lon = (el('lon') as HTMLInputElement).valueAsNumber
      const btn = el('build') as HTMLButtonElement,
        btn2 = el('refresh') as HTMLButtonElement
      const offline = el('loadSnapshot') as HTMLButtonElement
      btn.disabled = btn2.disabled = offline.disabled = true
      loc.textContent = '正在读取 OpenStreetMap，关闭此窗口可取消。'
      const limit = window.setTimeout(() => abort.abort(), 49000)
      try {
        const result = await getMap(local ? { lat, lon } : undefined, abort.signal)
        if (abort.signal.aborted) return
        const city = local ? 'custom' : 'bantian'
        checkImported(result, city)
        if (!local && city === w.city && Date.parse(result.at) <= Date.parse(w.data.at)) {
          loc.textContent = '当前快照已是服务提供的最新版本。'
          return
        }
        if (!save('map.' + city, result)) throw Error('本机浏览器没有足够的存储空间，原地图仍可游玩。')
        goCity(city)
      } catch (e) {
        const msg = e instanceof Error ? e.message : ''
        loc.textContent = abort.signal.aborted
          ? '查询超时，已保留当前地图。'
          : /[\u4e00-\u9fff]/.test(msg)
            ? msg
            : '公共地图服务目前没有响应，已保留当前地图。'
      } finally {
        clearTimeout(limit)
        btn.disabled = btn2.disabled = offline.disabled = false
      }
    }
    listen('build', () => fetchOne(true))
    listen('refresh', () => fetchOne(false))
  }

  function piano() {
    ui.dialog(
      'piano',
      '星河小剧场',
      '<p id="cue">按数字键 1 – 8 或触摸琴键。试试弹出 1 · 3 · 5 · 6 · 5 · 3 · 2 · 1。</p><div class="music-keys">' +
        Array.from({ length: 8 }, (_, i) => button('note' + i, String(i + 1))).join('') +
        '</div><div class="actions">' +
        button('listen', '听示范', 'music') +
        button('pianoEnd', '回到剧场', 'done', 'filled') +
        '</div>',
    )
    const melody = [0, 2, 4, 5, 4, 2, 1, 0]
    let progress = 0,
      seen = new Set<number>(),
      timers: number[] = []
    const play = (i: number, sample = false) => {
      if (ui.mode !== 'piano') return
      const key = el('note' + i)
      key.classList.add('play')
      timers.push(window.setTimeout(() => key.classList.remove('play'), 171))
      w.audio.tone(i, 1.29, 0, 0.155)
      if (w.room) {
        w.room.note = w.t
        w.room.index = i + 3
      }
      if (!sample) {
        seen.add(i)
        if (seen.size >= 3) w.mark('music', true)
        progress = melody[progress] === i ? progress + 1 : i === 0 ? 1 : 0
        if (progress === melody.length) {
          el('cue').textContent = '旋律完整了！「回声」已收录。'
          w.audio.success()
          progress = 0
        } else
          el('cue').textContent =
            (seen.size >= 3 ? '已获得「回声」 · ' : '') + '1 3 5 6 5 3 2 1　完成 ' + progress + ' / 8'
      }
    }
    for (let j = 0; j < 8; j++) listen('note' + j, () => play(j))
    ui.modalKey = (code) => {
      const i = Number(code.at(-1)) - 1
      if (i >= 0 && i <= 7) play(i)
    }
    listen('listen', () => {
      timers.forEach(clearTimeout)
      document.querySelectorAll('.music-keys button').forEach((o) => o.classList.remove('play'))
      timers = melody.map((n, i) => window.setTimeout(() => play(n, true), i * 354))
    })
    listen('pianoEnd', ui.close)
    ui.release = () => timers.forEach(clearTimeout)
  }
  function tea() {
    let chosen = -1
    ui.dialog(
      'tea',
      '小满柑橘铺',
      '<p>先选一种水果，再选茶底。喝完后 45 秒内，步行速度会提升。</p><h3>水果</h3><div class="choices">' +
        ['金桔', '青柠', '蜜桃'].map((n, i) => choice('fruit' + i, n, '', false)).join('') +
        '</div><hr><h3>茶底</h3><div class="choices">' +
        ['乌龙', '茉莉', '红茶'].map((n, i) => choice('base' + i, n, '', false)).join('') +
        '</div><div class="actions">' +
        button('brew', '调一杯', 'drop', 'filled') +
        '</div>',
    )
    let base = -1
    const show = () => {
      const b = el('brew') as HTMLButtonElement
      b.disabled = chosen < 0 || base < 0
      if (!b.disabled)
        b.textContent = '调一杯' + el('fruit' + chosen).textContent + el('base' + base).textContent
      for (let i = 0; i < 3; i++) {
        el('fruit' + i).setAttribute('aria-pressed', String(i === chosen))
        el('base' + i).setAttribute('aria-pressed', String(i === base))
      }
    }
    show()
    for (let i = 0; i < 3; i++) {
      listen('fruit' + i, () => {
        chosen = i
        show()
      })
      listen('base' + i, () => {
        base = i
        show()
      })
    }
    listen('brew', () => {
      const name = el('fruit' + chosen).textContent! + el('base' + base).textContent
      ui.close()
      w.boostUntil = w.t + 45
      badge('tea', name + ' · 轻快步行 45 秒')
      if (w.avatar) w.setPose('cheer')
    })
  }
  function station(o: Spot) {
    const exits = [findPlace('rail'), ...stationExits]
    ui.dialog(
      'transfer',
      '雅宝站',
      '<p>街区内快速换乘，选择出站口。</p><div class="stack">' +
        exits
          .map(
            (stop) =>
              '<button ' +
              (o.id === stop.id ? 'disabled' : '') +
              ' id="rail-' +
              stop.id +
              '">' +
              stop.name +
              (o.id === stop.id ? '　当前' : icon('right', 16)) +
              '</button>',
          )
          .join('') +
        '</div>',
    )
    exits.forEach((stop) =>
      listen('rail-' + stop.id, () =>
        ui.change(() => {
          w.arrive(stop)
          w.yaw = Math.PI
          ui.message('已抵达 ' + stop.name)
        }),
      ),
    )
  }
  function printPanel() {
    ui.dialog(
      'poster',
      '云上工作室',
      '<p>选择一套城市配色，显示器会预览海报。到另一张桌子旁就能打印并挂上墙。</p><div class="choices">' +
        posterNames.map((n, i) => choice('theme' + i, n, '', i === w.visited.theme)).join('') +
        '</div><div class="actions">' +
        button('proof', '选择并预览', 'done', 'filled') +
        '</div>',
    )
    let selected = w.visited.theme
    posterNames.forEach((_, i) =>
      listen('theme' + i, () => {
        selected = i
        posterNames.forEach((_, k) =>
          el('theme' + k).setAttribute('aria-pressed', String(selected === k)),
        )
      }),
    )
    listen('proof', () => {
      w.visited.theme = selected
      w.visited.printed = false
      w.persist()
      ui.close()
      ui.message('预览 · ' + posterNames[selected] + '，到右侧打印机完成作品', 3800)
    })
  }
  ui.interact = (o: Spot) => {
    if (ui.mode) return
    if (o.photo) {
      ui.photo()
      return
    }
    if (o.id.startsWith('rail')) {
      station(o)
      return
    }
    const s = w.street
    switch (o.id) {
      case 'vista':
      case 'dub1':
        ui.change(() => {
          w.takeView(o)
          if (o.id === 'dub1') badge(o.id, '俯瞰哈利法塔')
        })
        break
      case 'cat':
        if (s.cat) {
          const cat = s.cat
          cat.follow = !cat.follow
          cat.trail = []
          if (cat.follow) {
            badge(o.id, '阿饼跟上来了')
            if (w.avatar) w.setPose('wave')
          } else {
            ui.message('阿饼回到棕榈大道了')
            cat.current = [...o.at]
          }
        }
        break
      case 'plaza':
        if (s.fountain) {
          s.fountain.on = !s.fountain.on
          if (s.fountain.on) {
            badge('plaza', '音乐喷泉已开启')
          } else ui.message('喷泉已关闭')
        }
        break
      case 'arcade':
        if (w.rainLights) {
          const mode = (w.rainLights.value = (w.rainLights.value + 1) % shows.length)
          w.yaw = 0
          w.pitch = w.avatar ? 0.244 : 0.56
          if (mode !== 3) {
            w.audio.tone(7 + mode * 2)
            w.audio.tone(11 + mode, 1.42, 0.21, 0.055, true)
          }
          badge(o.id, mode === 3 ? '灯光秀已关闭' : '星光雨廊 · ' + shows[mode])
        }
        break
      case 'court':
        if (w.court) {
          w.court.last = w.t
          w.audio.bells()
          badge('court', '风铃响了')
          if (w.avatar) w.setPose('dance', 4)
        }
        break
      case 'tea':
        tea()
        break
      case 'bench':
        if (w.seated) w.stand()
        else w.sit()
        break
      case 'work':
        ui.change(() => w.enter('lobby'))
        break
      case 'lift':
        ui.change(() => {
          w.enter('studio')
          w.audio.success()
          ui.message('36F · 工作室，左侧选色，右侧打印', 3500)
        })
        break
      case 'deck':
        ui.change(() => w.enter('deck'))
        break
      case 'photo':
        ui.photo('星空广场')
        break
      case 'dub3':
        ui.photo()
        break
      case 'music':
        ui.change(() => w.enter('concert'))
        break
      case 'piano':
        piano()
        break
      case 'screen':
        printPanel()
        break
      case 'print':
        w.visited.printed = true
        w.persist()
        badge('work', '海报已挂起 · ' + posterNames[w.visited.theme])
        break
      case 'light':
        w.lit = !w.lit
        ui.message(w.lit ? '会议灯已打开' : '会议灯已关闭')
        break
      case 'lake':
      case 'dub2':
        s.flockT = w.t
        w.audio.tone(11, 0.42)
        w.audio.tone(14, 0.654, 0.19)
        badge(o.id, '小鸭子游过来了')
        break
      case 'race':
        ui.dialog(
          'race',
          '棕榈道滑板赛',
          '<p>骑上团团的小滑板车，依次穿过 9 座金色门。过门后会自动转向下一座。用 WASD 或摇杆移动，Shift 加速，Esc 退出。</p>' +
            (w.visited.best ? '<p>最快成绩 ' + w.visited.best.toFixed(2) + ' 秒</p>' : '') +
            '<div class="actions">' +
            button('raceStart', '出发', 'spark', 'filled') +
            '</div>',
        )
        listen('raceStart', () => {
          ui.close()
          w.startRace()
        })
        break
      default:
        if (o.icon === 'exit') ui.change(() => w.leave())
    }
  }
  let lensEarned = false
  ui.photo = (lens = '', pose = 'normal') => {
    if (ui.mode && ui.mode !== 'photo') return
    if (!ui.mode) lensEarned = false
    const canvas = document.createElement('canvas')
    canvas.width = w.canvas.width
    canvas.height = w.canvas.height
    const g = canvas.getContext('2d')!
    const canPose = !lens && !!w.portrait
    w.capture(g, lenses[lens], pose)
    const font = Math.max(11, Math.floor(canvas.width * 0.009))
    g.font = font + 'px system-ui'
    g.textAlign = 'right'
    g.textBaseline = 'bottom'
    g.shadowColor = '#000'
    g.shadowBlur = 5
    g.fillStyle = 'white'
    g.fillText('© OpenStreetMap contributors', canvas.width - font, font * -1 + canvas.height)
    const stop = w.near?.photo ? w.near : undefined
    if (stop) {
      g.textAlign = 'left'
      const size = Math.max(16, Math.round(Math.min(canvas.width, canvas.height) * 0.039))
      g.font = '600 ' + size + 'px system-ui'
      g.fillText(stop.name, size, canvas.height - size * 1.58, canvas.width * 0.78)
      g.font = '600 ' + Math.round(size * 0.48) + 'px system-ui'
      g.fillText(
        'CITY   WALK    /    0' + (w.localSpots.indexOf(stop) + 1),
        size,
        canvas.height - size * 0.78,
      )
    }
    const src = canvas.toDataURL('image/jpeg', 0.948)
    const dl = 'Bantian-' + w.city + '-' + Date.now() + '.jpg'
    const isDeck = w.zone === 'deck'
    const earned = isDeck
      ? w.mark('deck', true)
      : w.city === 'dubai' && w.near?.id === 'dub3'
        ? w.mark('dub3', true)
        : stop
          ? w.mark(stop.id, true)
          : false
    if (earned) lensEarned = true
    const targets = Object.keys(lenses)
    ui.dialog(
      'photo',
      (lens ? '观景镜' : w.name) + ' · ' + clockNames[w.sky.mode],
      '<img id="shot" alt="漫游照片" src="' +
        src +
        '">' +
        (lens
          ? '<div class="choices lenses">' +
            targets.map((n, i) => choice('lens' + i, n, '', n === lens)).join('') +
            '</div>'
          : '') +
        (canPose
          ? '<div class="choices lenses poses">' +
            poses.map((n, i) => choice('pose-' + n, captions[i], '', pose === n)).join('') +
            '</div>'
          : '') +
        (lensEarned
          ? '<p class="fine">已获得「' + (isDeck ? '云上见' : stop ? '街拍' : '旅人') + '」印记</p>'
          : '') +
        '<div class="actions">' +
        button('backPhoto', '继续漫游', 'back') +
        '<a class="filled" href="' +
        src +
        '" download="' +
        dl +
        '">' +
        icon('download', 17) +
        '保存照片</a></div>',
      'photograph',
    )
    if (lens) targets.forEach((n, i) => listen('lens' + i, () => ui.photo(n)))
    if (canPose) poses.forEach((n) => listen('pose-' + n, () => ui.photo('', n)))
    listen('backPhoto', ui.close)
  }
}
