import * as T from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { Batch, group, part, sign, ink, shine, staticMat, tau, typeface, v, texture } from './kit'
import { materialMap } from './materials'
import { random } from './geo'
import { layout, roomInfo, type RoomName } from './rooms-layout'

import { common, type Weather } from './sky'

const lamp = new T.MeshBasicMaterial({ color: 0xffebcc })
const frosted = new T.MeshStandardMaterial({
  color: 0x92cdd4,
  transparent: true,
  opacity: 0.17,
  depthWrite: false,
  roughness: 0.12,
  side: T.DoubleSide,
})
const marble = new T.MeshStandardMaterial({
  map: materialMap('marble_01'),
  roughness: 0.33,
  metalness: 0.02,
})
const ivory = 0xeee6dd,
  inkwell = 0x252830,
  bronze = 0xb58144,
  gold = 0xdec59a,
  wood = 0x9d5d37,
  oak = 0xcc9057,
  teal = 0x17494e
const r = random(879)
const inks = ['#0a5262', '#af482b', '#27406b']
const inkNames = ['湖水青', '木棉橙', '暮色蓝']
export const posterNames = inkNames
function poster(theme: number) {
  const palette = [
    ['#bce1d5', '#ffa965', '#086461', '#0a3d45'],
    ['#fce3be', '#ffba32', '#db513b', '#752e2c'],
    ['#97aed9', '#f3eacd', '#28427b', '#152657'],
  ][theme]
  return new T.MeshBasicMaterial({
    map: texture(640, 864, (g, w, h) => {
      g.fillStyle = palette[0]
      g.fillRect(0, 0, w, h)
      g.fillStyle = palette[1]
      g.beginPath()
      g.arc(397, 277, 141, 0, tau)
      g.fill()
      g.fillStyle = palette[2]
      g.beginPath()
      g.moveTo(0, 615)
      g.quadraticCurveTo(190, 418, 320, 516)
      g.quadraticCurveTo(454, 594, 640, 370)
      g.lineTo(640, h)
      g.lineTo(0, h)
      g.closePath()
      g.fill()
      for (let j = 0; j < 2; j++) {
        const x = 126 + 154 * j
        g.fillStyle = palette[3]
        g.beginPath()
        g.moveTo(x, 601)
        g.lineTo(x + 21, 245 - j * 22)
        g.lineTo(x + 97, 216 - j * 22)
        g.lineTo(x + 131, 601)
        g.fill()
        g.strokeStyle = palette[0]
        g.lineWidth = 3.8
        for (let k = 0; k < 30; k++) {
          const y = 244 + k * 11.65
          g.beginPath()
          g.moveTo(x + 21 - 0.63 * k, y)
          g.lineTo(x + 97 + 0.98 * k, y - 17)
          g.stroke()
        }
      }
      for (let i = 0; i < 32; i++) {
        const y = 610 + i * 8
        g.strokeStyle = palette[0]
        g.lineWidth = 4.8
        g.beginPath()
        g.moveTo(0, y)
        g.bezierCurveTo(256, y - 158, 410, y + 33, 640, y - 95)
        g.stroke()
      }
      g.fillStyle = palette[3]
      g.font = 'bold 62px ' + typeface
      g.fillText('坂田漫游', 38, 89)
      g.font = 'bold 22px Arial'
      g.fillText('SHENZHEN     /     BANTIAN', 43, 129)
      g.fillStyle = '#ffebca'
      g.fillRect(0, 754, 640, 110)
      g.fillStyle = palette[3]
      g.font = 'bold 27px Arial'
      g.fillText('36F     CLOUD   STUDIO           0' + (theme + 1), 43, 824)
    }),
  })
}
export const gallery = inks.map((_, i) => poster(i))
function planter(b: Batch, x: number, z: number, h = 2.32) {
  b.shape('trunk', ivory, x, h * 0.141, z, 0.816, 0.689, 0.816, Math.PI)
  b.post(0x4f4838, x, 0.672, z, 0.342, 0.072)
  b.post(bronze, x, 0.087, z, 0.318, 0.125)
  for (let j = 0; j < 22; j++) {
    const f = (j + 1) / 23,
      t = 2.399 * j
    const ext = 0.89 - 0.56 * f
    const cx = x + ext * Math.cos(t),
      cz = z + ext * Math.sin(t),
      y = 0.69 + (h - 0.62) * (0.38 + 0.68 * f)
    b.bar(0x34512f, [x, 0.67, z], [cx, y, cz], 0.02, 'trunk')
    b.shape(
      'puff',
      [0x52823d, 0x255c40, 0x427b3c, 0x689546][j % 4],
      cx,
      y,
      cz,
      0.258,
      0.728,
      0.067,
      0,
      -t,
      -1.24 + 0.84 * f,
      staticMat,
      false,
    )
  }
  b.ao(x, z, 2.07, 1.87, 0.041)
}
function doors(g: T.Group, b: Batch, z: number, front: boolean, label: string, english: string) {
  const face = front ? 1 : -1,
    turn = front ? 0 : Math.PI
  b.box(inkwell, 0, 1.985, z, 4.17, 3.92, 0.284)
  for (const k of [-1, 1]) {
    b.box(gold, 1.825 * k, 1.941, z + 0.166 * face, 0.154, 3.862, 0.34, 0, shine)
    b.box(0x55565b, 0.826 * k, 1.73, z + 0.178 * face, 1.613, 3.405, 0.125, 0, shine)
    for (let j = 0; j < 12; j++)
      b.box(
        [
          0x9fa09e, 0xababaa, 0xb7b9b8, 0xc1c1bd, 0xc6c4bf, 0xc3c1bb, 0xb8b9ba, 0xaaa9a4, 0x999895,
          0x999895, 0x8c8e91, 0x868584,
        ][j],
        k * (0.083 + 0.136 * j),
        1.74,
        z + 0.252 * face,
        0.137,
        3.37,
        0.047,
        0,
        shine,
      )
  }
  b.box(0xffdab3, 0, 3.52, z + 0.259 * face, 3.58, 0.074, 0.098, 0, lamp, false)
  sign(g, label, [0, 3.875, z + 0.324 * face], 3.49, 0.531, '#282931', '#ffe4b0', turn, english)
  b.box(inkwell, 2.11, 1.42, z + 0.304 * face, 0.275, 0.904, 0.125)
  for (const k of [1, -1])
    b.box(
      k === 1 ? 0xffce83 : 0xb4c0c3,
      2.11,
      1.43 + k * 0.152,
      z + 0.38 * face,
      0.147,
      0.137,
      0.028,
      0,
      lamp,
    )
}
function ceiling(b: Batch, w: number, d: number, h: number) {
  b.box(0xd6cfc6, 0, h + 0.102, 0, w, 0.224, d)
  for (let j = -4; j <= 4; j++) {
    const x = (w * j) / 9
    b.box(0x847b6e, x, h - 0.017, 0, 0.104, 0.063, d - 0.048)
    for (let i = -2; i <= 2; i++)
      b.box(0xfceccb, x, h - 0.057, (i * d) / 5, 0.079, 0.054, d * 0.15, 0, lamp, false)
  }
  for (const z of [-0.25 * d, 0.25 * d]) b.box(0xb1a192, 0, h - 0.016, z, w, 0.043, 0.114)
}
function wallWindows(
  g: T.Group,
  b: Batch,
  x: number,
  z: number,
  w: number,
  h: number,
  turn: number,
  env?: Weather,
) {
  const c = Math.cos(turn),
    s = Math.sin(turn)
  const surface = env
    ? new T.ShaderMaterial({
        uniforms: env.u,
        side: T.DoubleSide,
        vertexShader: `varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:
          common +
          `uniform samplerCube cityView;
   varying vec3 P;
   void main(){vec3 R=normalize(P-cameraPosition);R.y-=.094;
    vec3 sampleColor=sRGBTransferOETF(textureCube(cityView,R)).rgb;
    gl_FragColor=outputColor(mix(sampleColor,haze,.27)+vec3(.067,.061,.054)*(1.-night));}`,
      })
    : frosted
  part(g, 'plane', surface, [x, h / 2, z], [w, h, 1], [0, turn, 0], false)
  const n = Math.round(w / 2.18)
  for (let i = 0; i <= n; i++) {
    const k = w * (i / n - 0.5)
    b.box(0x6f7779, x + k * c, h / 2, z - k * s, 0.093, h, 0.212, turn, shine)
  }
  const rows = Math.max(2, Math.round(h / 2.86))
  for (let i = 0; i <= rows; i++) b.box(0x6f7779, x, (h * i) / rows, z, w, 0.106, 0.219, turn, shine)
  b.box(0x343e49, x, 0.104, z, w, 0.203, 0.316, turn)
}
function polished(g: T.Group, width: number, depth: number) {
  const m = new Reflector(new T.PlaneGeometry(width, depth), {
    clipBias: 0.0018,
    textureWidth: 512,
    textureHeight: 312,
    multisample: 0,
    shader: {
      name: 'Marble',
      uniforms: {
        color: { value: new T.Color() },
        textureMatrix: { value: null },
        tDiffuse: { value: null },
        stone: { value: null },
      },
      vertexShader: `uniform mat4 textureMatrix;varying vec4 lookup; varying vec2 st; varying vec3 p;
    void main(){st=position.xy*.256;lookup=textureMatrix*vec4(position,1.);
     p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D tDiffuse;uniform sampler2D stone; varying vec4 lookup; varying vec2 st; varying vec3 p;
     void main(){
      vec4 tile=texture2D(stone,st);
      vec2 uv=lookup.xy/lookup.w+tile.r*.0026;
      vec3 reflected=texture2D(tDiffuse,uv).rgb;
      vec3 V=normalize(p-cameraPosition);
      vec3 base=tile.rgb*vec3(.816,.983,1.26)+vec3(.086);
      gl_FragColor=linearToOutputTexel(vec4(mix(base,reflected,.106+.35*pow(1.-abs(V.y),2.)),1.));
     }`,
    },
  })
  ;(m.material as T.ShaderMaterial).uniforms.stone.value = materialMap('marble_01')
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.018
  g.add(m)
}
function lobby(g: T.Group, b: Batch, env: Weather) {
  const { w, d, h } = roomInfo.lobby
  polished(g, w, d)
  ceiling(b, w, d, h)
  for (const i of [-1, 1]) {
    wallWindows(g, b, i * w * 0.5, 0, d, h, Math.PI * 0.5, env)
    for (const z of [-6.81, 6.81]) {
      b.shape('disc', 0xc2bdb7, 13.52 * i, h / 2, z, 1.32, h, 1.32, 0, 0, 0, shine)
      for (let j = 1; j < 7; j++)
        b.shape('disc', 0x999792, 13.52 * i, (h * j) / 7, z, 1.326, 0.017, 1.326)
    }
    // Limestone ribbons step out towards the tall central lantern.
    b.box(0xcfc7bc, 7.16 * i, 6.82, -6.64, 10.16, 13.67, 7.25)
    for (let j = 0; j < 10; j++) {
      const y = 1.83 + j * 1.225,
        a = 2.07 - 0.064 * j
      const width = 10.1 + 0.338 * j
      const x = i * (a + width * 0.5)
      const z = -3.32 + j * 0.366
      b.soft(0xf0e9df, x, y, z - 1.12, width, 1.169, 2.78)
      b.soft(0xffdb9b, x, y - 0.547, z - 1.142, width - 0.18, 0.032, 2.87, 0, lamp)
      for (let u = 1; u <= 6; u++)
        b.box(0xd8d0c6, i * (a + (u * width) / 7), y, z + 0.273, 0.016, 1.102, 0.008)
    }
    b.box(0xeee5d4, 7.14 * i, 0.61, -3.19, 10.122, 1.22, 0.497)
    for (let k = 0; k < 10; k++) {
      b.box(0xc3b6a3, 1.994 * i, 1.835 + k * 1.225, -5.55, 0.062, 0.04, 5.075)
      b.box(0x827360, 1.958 * i, 2.894, -6.71, 0.153, 5.778, 0.127)
    }
    b.box(0xbeac93, 1.95 * i, 0.112, -5.55, 0.201, 0.21, 4.826)
    b.box(0xc3a272, 7.14 * i, 0.106, -2.909, 10.129, 0.194, 0.099)
    const x = 3.74 * i
    b.soft(0xcfc6b8, x, 0.55, -0.92, 4.16, 1.097, 1.524, 0, marble)
    b.soft(0xecbe77, x, 1.068, -0.92, 4.224, 0.092, 1.57, 0, shine)
    b.box(0x3f403d, x, 1.32, -1.206, 0.967, 0.45, 0.092)
    b.post(silver, x, 1.213, -1.211, 0.058, 0.223)
    b.box(gold, x, 1.233, -0.415, 0.604, 0.219, 0.119)
    b.ao(x, -0.92, 6.7, 3.5, 0.038)
    sign(
      g,
      i < 0 ? '接 待 台' : '访 客 中 心',
      [x, 0.641, -0.143],
      2.177,
      0.495,
      '',
      '#543a22',
      0,
      i < 0 ? 'RECEPTION' : 'CONCIERGE',
    )
    for (const z of [-1.74, 6.5]) planter(b, i * 10.51, z, 2.77)
    b.soft(0x72412c, 11.37 * i, 0.417, 3.06, 1.83, 0.762, 4.29)
    b.soft(0x845034, 12.09 * i, 0.86, 3.06, 0.429, 1.064, 4.32)
    for (let j = -1; j <= 1; j++) b.soft(0xaa7152, 11.185 * i, 0.817, 3.06 + j * 1.31, 1.451, 0.211, 1.26)
    b.post(0x664536, i * 9.23, 0.332, 3.06, 0.084, 0.578)
    b.shape('disc', ivory, 9.23 * i, 0.674, 3.06, 1.56, 0.085, 1.56)
    b.ao(11 * i, 3.06, 4.5, 6.1, 0.037)
  }
  wallWindows(g, b, 0, d / 2, w, h, 0, env)
  b.box(0xfff7ea, 0, h / 2, -d / 2, w, h, 0.31)
  b.box(0x3c3737, 0, 2.17, -9.628, 4.77, 4.42, 3.12)
  doors(g, b, -8.03, true, '↑   36 F', 'CLOUD  STUDIO')
  doors(g, b, 9.594, false, '广场出口', 'EXIT   /   STAR  PLAZA')
  b.box(0x786552, 0, 9.42, 0.09, 2.906, 7.84, 0.42)
  const banner = texture(356, 1000, (ctx, W, H) => {
    const night = ctx.createLinearGradient(0, 0, W, H)
    night.addColorStop(0, '#182335')
    night.addColorStop(0.65, '#304970')
    night.addColorStop(1, '#827863')
    ctx.fillStyle = night
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = '#f5e0b833'
    ctx.lineWidth = 1.86
    for (let i = 0; i < 48; i++) {
      ctx.beginPath()
      ctx.moveTo(0, 192 + i * 7)
      ctx.quadraticCurveTo(242, -38 + i * 7, 356, 142 + i * 7)
      ctx.stroke()
    }
    ctx.textAlign = 'center'
    ctx.fillStyle = '#f9e4bf'
    ctx.font = '500 34px ' + typeface
    ctx.fillText('星 河 双 子 塔', 178, 597)
    ctx.font = 'bold 15px Arial'
    ctx.fillText('G A L A X Y     /     W E S T', 178, 636)
    ctx.font = '400 70px Georgia'
    ctx.fillText('W', 178, 515)
  })
  part(
    g,
    'plane',
    new T.MeshBasicMaterial({ map: banner }),
    [0, 9.42, 0.322],
    [2.72, 7.64, 1],
    [0, 0, 0],
    false,
  )
  for (let i = 0; i < 14; i++) {
    const x = -1.243 + i * 0.191
    b.box(
      i % 3 === 0 ? 0xffdf9f : 0x80aece,
      x,
      6.41,
      0.328,
      0.09,
      0.952 + 0.45 * Math.sin(i / 3.12),
      0.035,
      0,
      ink,
      false,
    )
  }
  for (const x of [-1.48, 1.48]) b.box(0xffd894, x, 9.42, 0.166, 0.036, 7.97, 0.163, 0, lamp)
}
const silver = 0xc7c9c6

function swivel(b: Batch, x: number, z: number, turn = 0) {
  const c = Math.cos(turn),
    s = Math.sin(turn)
  b.post(inkwell, x, 0.293, z, 0.056, 0.486)
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5,
      u = x + 0.347 * Math.cos(a),
      w = z + 0.347 * Math.sin(a)
    b.bar(0x484949, [x, 0.207, z], [u, 0.116, w], 0.05)
    b.ball(0x25272a, u, 0.092, w, 0.107, 0.154, 0.126)
  }
  b.soft(0x3b4955, x, 0.544, z, 0.698, 0.164, 0.64, turn)
  b.soft(0x384452, x + s * 0.296, 0.912, z + c * 0.296, 0.682, 0.792, 0.146, turn)
  for (const i of [-1, 1])
    b.soft(inkwell, x + c * i * 0.327, 0.736, z - s * i * 0.327, 0.085, 0.132, 0.49, turn)
  b.ao(x, z, 1.488, 1.984, 0.055)
}
function workspace(g: T.Group, b: Batch, room: Room) {
  const { w, d, h } = roomInfo.studio
  const mat = new T.MeshStandardMaterial({
    map: materialMap('concrete_pavement'),
    color: 0xbaa88f,
    roughness: 0.78,
  })
  const geom = new T.PlaneGeometry(w, d)
  const uv = geom.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 5)
  part(g, geom, mat, [0, 0.013, 0], [1, 1, 1], [-Math.PI / 2, 0, 0], false)
  ceiling(b, w, d, h)
  wallWindows(g, b, 0, -d * 0.5, w, h, 0)
  wallWindows(g, b, w * 0.5, 0, d, h, Math.PI * 0.5)
  b.box(0xf2ece4, -w * 0.5, h * 0.5, 0, 0.21, h, d)
  b.box(0xeee3d3, 0, h * 0.5, d * 0.5, w, h, 0.22)
  doors(g, b, 8.826, false, '西座大堂　↓', 'GROUND  /  PLAZA')
  // Workstations. Actual keys and monitor stands remain visible up close.
  for (const i of [-1, 1]) {
    const x = 5 * i,
      z = -4.48
    b.box(0xc99763, x, 0.97, z, 5.66, 0.179, 1.72)
    b.box(0x80593e, x, 0.887, z, 5.51, 0.11, 1.69)
    for (const dir of [-1, 1]) {
      b.box(iron, x + dir * 2.48, 0.473, z, 0.216, 0.964, 1.51)
      b.box(0x656566, x + dir * 2.43, 0.116, z, 0.338, 0.091, 1.661)
      const mx = x + 1.59 * dir
      swivel(b, mx, -2.89, dir * 0.141)
      b.soft(inkwell, mx, 1.113, z - 0.434, 0.61, 0.078, 0.42)
      b.box(0x51585a, mx, 1.329, z - 0.516, 0.117, 0.47, 0.1)
      b.soft(0x18191d, mx, 1.653, z - 0.398, 1.259, 0.821, 0.098)
      const display = texture(560, 312, (ctx, W, H) => {
        ctx.fillStyle = '#1e292d'
        ctx.fillRect(0, 0, W, H)
        ctx.fillStyle = '#42515d'
        ctx.fillRect(0, 0, 94, H)
        ctx.fillRect(0, 0, W, 31)
        for (let u = 0; u < 11; u++) {
          ctx.fillStyle = u % 3 === 0 ? '#99dac2' : '#bcdae090'
          ctx.fillRect(9, 51 + u * 21, 56 + 20 * r(), 4)
        }
        for (let k = 0; k < 15; k++) {
          ctx.fillStyle = ['#c1815b', '#95caaa', '#4abca8', '#928aca'][k % 4]
          ctx.fillRect(110 + (k % 4) * 15, 45 + k * 15, 48 + r() * 118, 6)
        }
        ctx.fillStyle = '#435762'
        ctx.fillRect(307, 46, 234, 232)
        ctx.strokeStyle = '#a7d1da'
        ctx.lineWidth = 3
        for (let n = 0; n < 4; n++) ctx.strokeRect(317 + n * 23, 47 + n * 14, 213 - n * 44, 231 - n * 29)
      })
      part(
        g,
        'plane',
        new T.MeshBasicMaterial({ map: display }),
        [mx, 1.653, z - 0.344],
        [1.199, 0.756, 1],
        [0, 0, 0],
        false,
      )
      b.soft(0x484b4c, mx, 1.084, z + 0.324, 0.823, 0.044, 0.319)
      for (let a = 0; a < 12; a++)
        for (let c = 0; c < 4; c++) {
          b.box(
            c === 3 && a === 11 ? 0xdd8f52 : 0xe9e6d9,
            mx - 0.361 + 0.0658 * a,
            1.117,
            z + 0.225 + 0.067 * c,
            0.057,
            0.031,
            0.059,
          )
        }
      b.shape('puff', ivory, mx + 0.573, 1.137, z + 0.293, 0.163, 0.119, 0.241)
      b.post(0xc7bbb1, mx - 0.798, 1.22, z + 0.08, 0.119, 0.298)
      b.post(0x573127, mx - 0.798, 1.37, z + 0.08, 0.102, 0.009)
      b.bar(iron, [mx - 0.818, 1.276, z + 0.082], [mx - 0.926, 1.594, z + 0.064], 0.027)
    }
    b.ao(x, z, 7.15, 3.96, 0.041)
    for (const zz of [-6.84, 6.41]) planter(b, 9.74 * i, zz, 2.477)
  }
  b.post(0x616366, -5, 1.353, -4.45, 0.07, 0.573)
  b.box(0x353a3d, -5, 1.873, -4.39, 1.159, 1.418, 0.122)
  room.preview = part(g, 'plane', gallery[0], [-5, 1.899, -4.32], [0.991, 1.307, 1], [0, 0, 0], false)
  b.soft(0xe6e2d6, 5, 1.389, -4.52, 1.571, 0.66, 0.99)
  b.box(inkwell, 5, 1.481, -4.016, 1.265, 0.192, 0.028)
  b.box(0x555854, 5, 1.303, -3.861, 1.298, 0.056, 0.436)
  b.box(0x344655, 5, 1.779, -4.49, 1.363, 0.094, 0.815)
  b.box(0x88dcb6, 5.616, 1.591, -4.013, 0.102, 0.059, 0.022, 0, ink, false)
  room.print = part(g, 'plane', gallery[0], [5, 2.435, -4.765], [1.159, 1.519, 1], [0, 0, 0], false)
  room.print.visible = room.printed
  b.box(bronze, 5, 2.421, -4.854, 1.286, 1.692, 0.098)
  b.box(0x373f42, 5, 2.402, -4.797, 1.211, 1.612, 0.025)
  sign(g, 'PRINT   /   36', [5, 2.505, -4.78], 1.179, 0.568, '#303139', '#eedbbc')
  b.box(0x94502e, -10.88, 1.916, 0.6, 1.31, 3.78, 6.68)
  for (let j = 0; j < 6; j++) {
    const y = 0.159 + j * 0.587
    b.box(oak, -10.441, y, 0.6, 0.896, 0.086, 6.62)
    for (let i = 0; i < 48; i++) {
      const h = 0.286 + r() * 0.227
      b.box(
        [0xb9472e, 0x425f64, 0xd8b988, teal, ivory, 0x594545][Math.floor(r() * 6)],
        -10.167,
        y + 0.048 + h * 0.5,
        -2.488 + i * 0.129,
        0.283,
        h,
        0.11,
      )
    }
  }
  for (let j = -1; j <= 1; j++) {
    const x = j * 3.42
    b.box(0x404546, x, 2.995, -5.249, 2.586, 0.155, 0.271)
    b.box(0xfff6db, x, 2.909, -5.249, 2.472, 0.059, 0.247, 0, lamp, false)
    for (const k of [-1, 1]) b.post(iron, x + 0.832 * k, 3.729, -5.249, 0.015, 1.26)
  }
  b.box(0x405454, 6.71, 0.024, 1.664, 6.647, 0.018, 4.076, 0, staticMat, false)
  b.box(0x746555, -6.1, 0.024, 3.254, 6.224, 0.017, 4.139, 0, staticMat, false)
  const x = 6.71,
    z = 1.66
  b.soft(0xd4a871, x, 0.84, z, 5.23, 0.196, 1.66)
  for (const s of [-1, 1]) {
    b.box(iron, x + s * 2, 0.439, z, 0.236, 0.811, 1.22)
    for (let k = -1; k <= 1; k++) swivel(b, x + k * 1.76, z + s * 1.218, s === 1 ? 0 : Math.PI)
  }
  b.soft(0x232931, x, 3.371, z, 4.49, 0.146, 0.26)
  room.lamp = new T.MeshBasicMaterial({ color: 0xffda84 })
  b.box(0xffffff, x, 3.291, z, 4.36, 0.071, 0.181, 0, room.lamp)
  for (const k of [-1, 1]) b.post(iron, x + 1.86 * k, 3.901, z, 0.018, 1.06)
  room.spot = new T.PointLight(0xffce92, 14, 6.41, 1.84)
  room.spot.position.set(x, 2.832, z)
  g.add(room.spot)
  b.soft(teal, -6.17, 0.38, 4.21, 5.13, 0.714, 1.566)
  b.soft(0x15413b, -6.17, 0.872, 4.792, 5.124, 0.815, 0.428)
  for (let j = -1; j <= 1; j++) b.soft(0x40746d, -6.17 + j * 1.531, 0.727, 4.019, 1.481, 0.197, 1.289)
  b.soft(wood, -6.1, 0.347, 2.02, 2.94, 0.644, 1.19)
  b.box(0xe1e1d4, -6.1, 0.687, 2.02, 2.974, 0.084, 1.24)
  for (let j = 0; j < 3; j++)
    b.box(
      [0x536778, 0x973d23, 0x233545][j],
      -6.65,
      0.769 + j * 0.061,
      2.02,
      0.786,
      0.062,
      0.514,
      j * 0.31,
    )
  sign(
    g,
    '云 上 工 作 室',
    [-6, 2.11, 9.34],
    6.144,
    1.453,
    '',
    '#3a3c3b',
    Math.PI,
    'BANTIAN    /    CLOUD  STUDIO',
  )
}
const iron = 0x414747
function hall(g: T.Group, b: Batch, room: Room) {
  const { w, d, h } = roomInfo.concert
  b.box(0x40232b, 0, -0.031, 0, w, 0.087, d)
  b.box(0x793128, 0, 0.024, 2.42, 4.699, 0.011, 16.07)
  b.box(0x382827, 0, h * 0.5, 10.458, w, h, 0.234)
  b.box(0x362728, 0, h * 0.5, -10.444, w, h, 0.22)
  b.box(0x292726, 0, h, 0, w, 0.347, d)
  for (let k = 0; k < 77; k++) {
    const x = k * 0.325 - 12.35
    const y = 5.67 + Math.sin(x * 0.81) * 1.22 + Math.cos(x * 0.4) * 1.06
    b.box(k % 2 ? 0x70362b : 0x9c5f34, x, h / 2, -10.021, 0.264, h, 0.484)
    b.box(0xc1813a, x, y * 0.5, -9.598, 0.219, y, 0.369, 0, shine)
    b.box(0xffc371, x, y + 0.074, -9.59, 0.211, 0.079, 0.369, 0, lamp)
  }
  for (let j = 0; j < 33; j++) {
    const t = j / 32,
      x = (t - 0.5) * 25.8
    b.box(j % 2 ? 0x4b3020 : 0xb16943, x, 9.321 + 0.789 * Math.cos(t * tau), 0, 0.339, 0.623, 20.94)
    if (j % 4 === 0) b.box(0xf2bb8e, x, 8.961 + 0.789 * Math.cos(t * tau), 0, 0.073, 0.06, 20.94, 0, lamp)
  }
  for (const i of [-1, 1]) {
    b.box(0x5f3629, i * 12.37, h / 2, 0, 1.239, h, d)
    for (let k = 0; k < 45; k++) {
      const z = k * 0.458 - 10.21
      b.box(k % 2 ? 0x835130 : 0xa97948, 11.66 * i, h * 0.5, z, 0.432, h, 0.369, 0.33 * i)
      if (k % 6 === 1) b.box(0xeba776, 11.423 * i, h * 0.5, z, 0.071, h, 0.158, 0, lamp)
    }
    for (const z of [0.67, 2.85, 5.03, 7.21])
      for (let k = 0; k < 8; k++) {
        const x = i * (3.173 + k * 1.054)
        b.box(inkwell, x, 0.302, z, 0.355, 0.546, 0.539)
        b.soft(0x863124, x, 0.513, z, 0.945, 0.238, 0.81)
        b.shape('soft', 0x932a29, x, 0.927, z + 0.396, 0.918, 0.927, 0.249, 0.116)
        b.box(wood, x + i * 0.465, 0.716, z, 0.091, 0.176, 0.877)
      }
  }
  for (let j = 0; j < 4; j++) {
    b.shape(
      'disc',
      [0x4d2a20, 0x936434, 0x825036, 0xa0613f][j],
      0,
      0.055 + j * 0.09,
      -6.828,
      8.77 - 0.336 * j,
      0.107,
      5.57 - 0.26 * j,
    )
  }
  for (const i of [-1, 1]) {
    b.box(0x161724, 1.83 * i, 0.806, -5.5, 0.261, 0.851, 0.509)
    b.post(gold, 1.83 * i, 0.474, -5.5, 0.192, 0.161, shine)
  }
  b.soft(0x101319, 0, 1.197, -5.932, 4.712, 0.577, 1.789, 0, shine)
  b.box(0x14161d, 0, 1.633, -6.408, 4.681, 0.995, 0.949)
  b.box(0xf0c790, 0, 1.265, -5.051, 4.452, 0.165, 0.058, 0, shine)
  for (let i = 0; i < 15; i++) {
    const x = (i - 7) * 0.28
    const key = part(
      g,
      'soft',
      new T.MeshStandardMaterial({ color: 0xfff5d9 }),
      [x, 1.473, -5.431],
      [0.269, 0.122, 0.867],
    )
    room.keys.push(key)
    if (![2, 6].includes(i % 7) && i < 14)
      b.soft(0x0c1014, x + 0.14, 1.554, -5.632, 0.151, 0.143, 0.481, 0, shine)
  }
  for (let i = 0; i < 3; i++) b.box(gold, (i - 1) * 0.137, 0.694, -5.166, 0.1, 0.085, 0.326)
  b.box(0x171922, 0, 4.833, -9.189, 9.93, 2.784, 0.277)
  sign(
    g,
    '星 河  ·  小 剧 场',
    [0, 4.83, -9.042],
    9.69,
    2.69,
    '#191d29',
    '#efc67f',
    0,
    'GALAXY   /   RECITAL    HALL',
  )
  for (let i = 0; i < 23; i++) {
    const bar = part(
      g,
      'tube',
      new T.MeshBasicMaterial({ color: 0xffbc65 }),
      [-4.231 + i * 0.384, 2.359, -9.151],
      [0.156, 0.723, 0.156],
      [0, 0, 0],
      false,
    )
    room.bars.push(bar)
  }
  const light = new T.PointLight(0xffd69a, 36, 10.46, 1.465)
  light.position.set(0, 4.42, -3.55)
  g.add(light)
  doors(g, b, 9.474, false, '剧场出口', 'EXIT   /   PLAZA')
}
function deck(g: T.Group, b: Batch) {
  const { w, d } = roomInfo.deck
  b.box(0x484947, 0, -0.451, 0, w + 0.335, 0.897, d + 0.302)
  for (let j = -54; j <= 54; j++)
    b.box(
      [0xb78962, 0xbf9466, 0xa07c5d, 0xb78661][Math.floor(r() * 4)],
      j * 0.247,
      0.008,
      0,
      0.239,
      0.036,
      d,
    )
  b.box(0x4f5656, 0, 2.192, 11.21, 7.59, 4.51, 3.271)
  b.box(0x7f8886, 0, 4.566, 11.21, 8.213, 0.214, 4.91)
  doors(g, b, 9.447, false, '返回广场', 'LIFT  /  DOWN')
  for (let i = 0; i < 4; i++) {
    const turn = i * Math.PI * 0.5,
      S = Math.sin(turn),
      C = Math.cos(turn)
    const l = i % 2 ? d : w,
      k = (i % 2 ? w : d) * 0.5 - 0.097
    for (let n = -8; n <= 8; n++) {
      const x = (C * n * l) / 16 + k * S,
        z = (-S * n * l) / 16 + k * C
      b.post(0xb6b4aa, x, 0.667, z, 0.047, 1.34, shine)
      if (n % 4 === 0) b.post(0xfbd78e, x, 1.377, z, 0.082, 0.113, lamp, false)
    }
    b.box(0x554c45, k * S, 1.305, k * C, l, 0.092, 0.17, turn)
    b.box(gold, k * S, 0.159, k * C, l, 0.166, 0.233, turn)
    part(g, 'cube', frosted, [k * S, 0.71, k * C], [l, 1.18, 0.029], [0, turn, 0], false)
  }
  for (const i of [-1, 1]) {
    b.soft(0x68442d, i * 9.92, 0.341, 3.2, 1.91, 0.649, 6.414)
    b.soft(teal, i * 10.61, 0.794, 3.2, 0.514, 1.071, 6.39)
    for (let j = -2; j <= 2; j++) b.soft(0x497771, i * 9.63, 0.714, 3.2 + j * 1.197, 1.341, 0.334, 1.162)
    for (let j = -2; j <= 2; j++) planter(b, i * 8.02 + j * 1.071, 9.98, 1.69)
  }
  b.shape('disc', iron, 0, 0.077, -8.87, 0.91, 0.151, 0.91)
  b.post(bronze, 0, 0.776, -8.87, 0.111, 1.366, shine)
  b.ball(0x394849, 0, 1.413, -8.87, 0.403)
  for (const i of [-1, 1]) {
    b.shape(
      'tube',
      0x5e605e,
      i * 0.148,
      1.578,
      -8.87,
      0.281,
      0.899,
      0.28,
      Math.PI / 2 - 0.227,
      0,
      0,
      shine,
    )
    b.shape(
      'tube',
      0x11283c,
      i * 0.148,
      1.478,
      -8.426,
      0.247,
      0.042,
      0.247,
      Math.PI / 2 - 0.227,
      0,
      0,
      shine,
    )
  }
  b.ao(0, -8.87, 2.214, 1.686, 0.051)
}
export class Room {
  g: T.Group
  spot?: T.PointLight
  lamp?: T.MeshBasicMaterial
  preview?: T.Mesh
  print?: T.Mesh
  printed = false
  keys: T.Mesh[] = []
  bars: T.Mesh[] = []
  note = -10
  index = 0
  layout
  info
  constructor(
    public name: RoomName,
    parent: T.Scene,
    sky: Weather,
  ) {
    this.info = roomInfo[name]
    this.layout = layout(name)
    const { x, y, z, angle } = this.info
    const g = (this.g = group(parent, x, y, z))
    g.rotation.y = angle
    g.visible = false
    const b = new Batch(g)
    if (name === 'lobby') lobby(g, b, sky)
    if (name === 'studio') workspace(g, b, this)
    if (name === 'concert') hall(g, b, this)
    if (name === 'deck') deck(g, b)
    b.flush()
  }
  position(x: number, h: number, z: number) {
    const { angle } = this.info
    return v(x, h, z)
      .applyAxisAngle(v(0, 1, 0), angle)
      .add(this.g.position)
  }
  update(t: number, theme: number, lit: boolean, printed: boolean) {
    if (this.preview) this.preview.material = gallery[theme]
    if (this.print) {
      this.print.visible = printed
      this.print.material = gallery[theme]
    }
    if (this.spot && this.lamp) {
      this.lamp.color.set(lit ? 0xffedb6 : 0x584e42)
      this.spot.intensity = lit ? 23 : 0
    }
    if (this.bars.length) {
      const k = Math.max(0, 1 - (t - this.note) / 0.869)
      this.bars.forEach((o, j) => {
        o.scale.y =
          0.184 +
          Math.abs(Math.sin(j * 1.17 + 0.87 * t)) * 0.181 +
          k * (0.77 + 0.588 * Math.sin(t * 13 + j * 0.53))
        o.position.y = 2.321 + o.scale.y * 0.5
      })
      this.keys.forEach((o, j) => {
        const active = this.index === j
        const c = (o.material as T.MeshStandardMaterial).color
        c.set(0xfff6db)
        if (active) c.lerp(new T.Color(0xff965f), k)
        o.position.y = 1.473 - (active ? 0.079 * k : 0)
      })
    }
  }
}
