import interior from './interior.glsl?raw'
import { roofDetails, towerPlant } from './roof'
import type { Space } from './space'
import { glow, wash } from './lighting'
import { sidePlaza, facadeDetails } from './district'
import { horizon } from './horizon'
import { Porticos } from './portico'
import * as T from 'three'
import { type Point, type District, extent, outline, random, solidHeight, galaxyTowers } from './geo'
import { Batch, makeMesh, Surfaces, tau, ink, shine, staticMat, v, type V3 } from './kit'
import { dist, hallEdge, mix, theatre } from './space'
import { common, type Weather } from './sky'

const surfaceCode =
  common +
  interior +
  `
uniform samplerCube cityView;
varying vec3 wn;
varying vec3 wp;
varying vec2 st;
varying vec3 info;

vec3 city(vec3 refl,float seed){
 float hz=clamp(refl.y*.68+.31,0.,1.);
 vec3 c=mix(vec3(.112,.253,.354),vec3(.545,.8,.976),hz)+.075;
 float angle=atan(refl.x,refl.z)*3.;
 float tower=floor(angle*4.+seed);
 float size=hash(vec2(tower,11.))*.64-.21;
 float fence=smoothstep(-.009,.009,size-refl.y);
 float blob=value(vec2(angle*1.7,refl.y*11.));
 c+=smoothstep(.25,.73,blob)*.15;
 c=mix(c,mix(vec3(.21,.343,.453),vec3(.48,.58,.691),hash(vec2(tower,1.5)))*(.81+.34*blob),fence*.62);
 c+=vec3(1.,.95,.777)*pow(sat(dot(refl,sunshine)),21.)*.89;
 c+=dusk*vec3(.41,.084,-.058)*sat(.94-abs(refl.y));
 vec3 image=skyColor(refl);
 float above=smoothstep(-.18,.28,refl.y);
 return mix(c*vec3(.83,.918,.934),image,above*.89);
}
void main(){
 float kind=info.x;
 bool twin=kind<1.5;
 bool office=kind<2.5;
 bool retail=kind>4.5;
 float seed=info.y;float H=info.z;
 vec3 N=normalize(wn); vec3 V=normalize(cameraPosition-wp);
 float distanceToCam=length(cameraPosition-wp);
 vec3 R=reflect(-V,N);
 float fres=pow(1.-abs(dot(N,V)),3.);
 float sun=max(0.,dot(N,sunshine));
 float gi=pow(sat(wp.y/(H+.01)),.48);
 float light=.76+.205*gi+.26*sun;
 float y=wp.y;
 float floorHt=office?4.1:3.25;
 vec2 lattice=vec2(st.x/(twin?1.67:office?1.72:3.3),st.y/floorHt);
 float wave=0.;
 if(twin){
  float p=st.x/176.*6.283185;
  wave=sin(2.*p+5.9*y/369.+seed*.14);
  lattice.x=st.x*(105./176.);
  lattice.y=(y-10.6)/4.73;
  if(y<10.6)lattice.y=(y-1.)/4.8;
 }
 vec2 fp=fract(lattice);vec2 mid=abs(fp-.5);
 float row=floor(lattice.y);
 float h=hash(vec2(floor(lattice.x)+seed,row));
 float unit=hash(vec2(floor(lattice.x/2.),row+seed));
 float activeRoom=smoothstep(.49,.76,unit);
 float floorSeed=hash(vec2(row+seed*5.44,seed*11.21));
 float roomSeed=hash(vec2(floor(lattice.x/3.)+seed*1.887,row+seed*19.3));
 if(office){
  float block=hash(vec2(floor(lattice.x/9.)+seed,row+seed));
  activeRoom=smoothstep(.487,.675,roomSeed*.51+block*.29+floorSeed*.2);
  if(y<9.)activeRoom=max(activeRoom,.63+floorSeed*.34);
 }
 float dots=1.-smoothstep(.23,.58,fwidth(lattice.x)+.42*fwidth(lattice.y));
 vec3 glaze=city(R,seed);
 // Glass panes differ by a few milliradians along the mullions.
 vec3 dRefl=normalize(vec3(R.x,R.y+(wp.y-15.)*.0037,R.z)+vec3(.008*(h-.5),.007*(unit-.5),.0));
 vec4 probe=textureCube(cityView,dRefl,clamp(log2(max(distanceToCam,12.)*.0075),.0,1.45));
 vec3 viewed=sRGBTransferOETF(probe).rgb;
 float probeMix=step(.005,probe.r+probe.g+probe.b);
 viewed*=.96+.03*h;
 glaze=mix(glaze,viewed,probeMix*(twin?.82:.69));
 vec3 color;
 if(office){
  vec3 tint=mix(vec3(.215,.424,.497),vec3(.445,.548,.637),hash(vec2(seed,1.)));
  if(H<100.) tint=mix(tint,vec3(.399,.431,.434),.53);
  if(twin) tint=vec3(.549,.67,.718);
  color=glaze*(tint+.27);
  if(twin) color=mix(color,vec3(.012,.056,.103),.212);
  color= mix(color,vec3(.03,.105,.23)+glaze*.137,night);
  float drapes=step(.81,h)*step(.45,fp.y)+step(.82,unit)*.44;
  color+=(h-.55)*.082*dots+drapes*vec3(.079,.074,.066)*dots;
  float vert=min(fp.x,1.-fp.x);
  float slit=1.-smoothstep(.013,.027+fwidth(lattice.x)*.52,vert);
  float ceiling=smoothstep(.44,.9,fp.y)*step(.05,unit);
  color*=1.-ceiling*dots*.145;
  color*=.985-.156*step(.97,fp.y)*dots;
  color+=step(.968,fp.y)*vec3(.44,.38,.26)*dots*night;
  vec3 warm=mix(vec3(1.,.603,.263),vec3(.991,.968,.802),h);
  float farMix=smoothstep(104.,247.,distanceToCam);
  color=mix(color,warm,(.063+night*.68)*activeRoom*(.53+.47*dots)*step(.08,fp.y));
  float reveal=twin?.116+.093*(1.+wave):.097;
  if(distanceToCam<247.&&fp.y>reveal){
    vec3 interior=officeView(N,V,lattice,roomSeed,floorSeed,activeRoom,distanceToCam,reveal,1.-step(9.9,y));
    float factor=(.264+.096*activeRoom+night*(.15+.36*activeRoom))*(1.-farMix)*(1.-fres*.73);
    if(y<9.9)factor=min(.82,factor*1.2);
    color=mix(color,interior,factor);
    color+=vec3(.047,.073,.088)*(1.-farMix)*.45;
  }
  float spandrel=1.-smoothstep(.08,.125,fp.y);
  color*=1.-spandrel*.36;
  color*=1.-slit*dots*.61;
  color+=.025*step(.972,fp.x)*dots;
  color=mix(color,glaze*tint*.86,dots*.08*(1.-night));
  color=mix(color,skyColor(R),.14*fres);
  if(twin){
   float a=reveal;
   float band=1.-smoothstep(a-.014,a+.014,fp.y);
   vec3 rim=mix(vec3(.92,.947,.982),vec3(.329,.397,.453),smoothstep(.011,a,fp.y));
   rim+=.2*pow(sat(dot(R,sunshine)),7.);
   rim=mix(rim,vec3(.13,.23,.434)+vec3(.97,.72,.415)*smoothstep(.55,.89,wave)*.72,night);
   color=mix(color,rim,band*.94);
   color+=vec3(.16,.18,.19)*smoothstep(.962,.995,fp.y);
   color+=vec3(1.,.875,.628)*smoothstep(.975,1.,fp.y)*night*.6;
   if(y<9.9)color=mix(color*.86,vec3(.97,.788,.527),night*.116);
   color*=1.-.49*step(.947,fract((y-2.)/77.))*step(16.,y);
   color*=1.-.22*smoothstep(.73,.98,fp.y)*dots;
   color+=pow(sat(dot(R,sunshine)),50.)*vec3(.69,.673,.49)*(1.-night);
   color+=vec3(1.,.732,.495)*.26*pow(sat(dot(R,sunshine)),8.)*dusk;
   // The reflection of the long southern sky rolls around the curved glass edges.
   color+=vec3(.208,.194,.159)*pow(sat(dot(R,normalize(vec3(.65,.13,.73)))),12.)*(1.-night);
   color*=.933+.067*smoothstep(.28,.86,fres);
   if(y>349.)color=mix(color,vec3(.31,.37,.43),.31*(1.-night));
   float stack=1.-smoothstep(.23,.7,abs(fract((y-1.64)/77.)-.962)*77.);
   color+=vec3(.49,.632,.72)*stack*night;
   color+=vec3(.061,.166,.235)*smoothstep(329.,361.,y)*night;
  }else{
   float metal=step(.931,fp.y)*step(.43,fract(seed*8.22));
   color=mix(color,mix(vec3(.68,.747,.788),vec3(.07,.109,.199),night),metal*.84);
  }
 }else{
  vec3 walls=mix(vec3(.644,.581,.516),vec3(.876,.844,.791),hash(vec2(seed,.2)));
  if(kind<3.5)walls=mix(walls,vec3(.476,.324,.249),step(.69,fract((lattice.x+.22)*.295))*.95);
  if(kind>3.5)walls=mix(walls,vec3(.879,.687,.596),hash(vec2(seed,.62))*.51);
  if(retail)walls=vec3(.70,.718,.71);
  color=walls*light*mix(1.,.32,night);
  float glass=step(mid.x,retail?.472:.35)*step(mid.y,retail?.37:.31)*step(y,H-.76);
  vec3 wnd=mix(glaze*.63+vec3(.084,.063,.016),vec3(.053,.134,.215),night);
  wnd=mix(wnd,mix(vec3(1.,.645,.27),vec3(1.,.91,.67),h),(.076+night*.9)*activeRoom);
  wnd*=.75+step(.034,mid.x)*.25;
  wnd*=.794+step(fp.y,.69)*.206;
  if(kind<3.5){
    if(mod(floor(lattice.x),4.)<1.5)wnd*=.47;
    float strip=step(.36,mid.x);
    float shade=smoothstep(.415,.5,mid.y);
    color*=1.-.18*shade;
    color*=.73+.24*strip;
    if(y<6.)color*=.59;
    float balcony=1.-smoothstep(.018,.052,abs(fp.y-.37));
    wnd*=.52+.48*smoothstep(.4,.72,fp.y);
    wnd+=balcony*.183;
   }
  color=mix(color,wnd,glass*(.61+.38*dots));
  color=mix(color,(walls*.715+.07)*mix(1.,.44,night),.49*(1.-dots));
  color*=1.-(1.-smoothstep(.0,.12,fp.y))*.19*dots;
  if(y<3.7)color=mix(color,glaze*.34+vec3(.079,.089,.128),.58);
 }
 color*=.80+.20*smoothstep(0.,7.,y);
 color*=mix(light,1.,office?.54:.9);
 color+=vec3(.17,.035,-.07)*dusk*sun;
 #ifdef DOWNTOWN
   // Delineate spandrels, setbacks and the lit steel spire at skyline distance.
   bool centralTower=kind>1.65 && kind<1.85;
   if(centralTower) {
     float steel=1.-smoothstep(.062,.20,abs(fract(lattice.y+.49)-.5));
     float fins=1.-smoothstep(.025,.114,abs(fract(st.x*.25)-.5));
     color=mix(color,vec3(.70,.76,.812)*light,(.66*steel+.34*fins)*(1.-night));
     vec3 lamps=vec3(1.,.785,.482);
     float edge=1.-smoothstep(.19,3.15,H-y);
     float towerBand=1.-smoothstep(.41,2.31,abs(fract((y-2.)/46.+.5)-.5)*46.);
     float sweep=.64+.36*sin(y*.038+clockT*.58);
     vec3 marina=vec3(.305,.609,.928)*(.185+.54*fins+.15*steel);
     color+=night*(marina*sweep+lamps*(edge*.97+towerBand*.71+smoothstep(685.,801.,y))+.14);
     color+=night*vec3(1.,.095,.044)*smoothstep(817.,828.,y)*(1.+.39*cos(clockT*2.));
   }else{
     float edge=1.-smoothstep(.15,2.96,H-y);
     color+=night*(edge*vec3(.674,.445,.279)+vec3(.024,.072,.092));
   }
 #endif
 gl_FragColor=outputColor(mix(color,haze,distanceFog(distanceToCam)));
}`

function facadeMaterial(env: Weather) {
  return new T.ShaderMaterial({
    uniforms: env.u,
    defines: env.desert ? { DOWNTOWN: 1 } : {},
    side: T.DoubleSide,
    vertexShader: `attribute vec3 facade;varying vec3 wn;varying vec3 wp;varying vec2 st;varying vec3 info;
 void main(){wn=normal;wp=position;st=uv;info=facade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: surfaceCode,
  })
}
const roofs = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
roofs.onBeforeCompile = (program) => {
  program.vertexShader =
    'varying vec2 roofUV;\n' +
    program.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n roofUV=uv;')
  program.fragmentShader =
    'varying vec2 roofUV;\n' +
    program.fragmentShader.replace(
      '#include <color_fragment>',
      `
  #include <color_fragment>
  vec2 p=roofUV*.652;
  vec2 w=max(fwidth(p),vec2(.001));
  vec2 line=smoothstep(vec2(.0),w*.92+.018,abs(fract(p+.5)-.5));
  float visible=1.-smoothstep(.13,1.27,max(w.x,w.y));
  vec2 grid=floor(p);
  float grain=fract(52.982*fract(dot(grid,vec2(.06711056,.00583715))));
  diffuseColor.rgb*=mix(.913,.85+grain*.134-.245*(1.-min(line.x,line.y)),visible);
 `,
    )
}
const flat = (p: Point[]) =>
  p.reduce((sum, a, i) => {
    const b = p[(i + 1) % p.length]
    return sum + a[0] * b[1] - b[0] * a[1]
  }, 0)
export function prism(
  s: Surfaces,
  roof: Surfaces,
  p0: Point[],
  base: number,
  h: number,
  data: V3,
  color: string | number,
) {
  const p = outline(p0)
  if (p.length < 3) return
  if (flat(p) < 0) p.reverse()
  let run = 0
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length],
      len = dist(a, b)
    if (len < 0.012) continue
    const n: V3 = [(b[1] - a[1]) / len, 0, (a[0] - b[0]) / len]
    const k = s.vertex(a[0], base, a[1], n, run, base, data)
    s.vertex(a[0], h, a[1], n, run, h, data)
    s.vertex(b[0], base, b[1], n, run + len, base, data)
    s.vertex(b[0], h, b[1], n, run + len, h, data)
    s.ids.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
    run += len
  }
  roof.horizontal(p, h, color)
}
const roundDistance = (a: number, r: number, d: number) => {
  const x = Math.abs(Math.cos(d)),
    z = Math.abs(Math.sin(d)),
    c = a - r
  if ((Math.min(x, z) / Math.max(x, z)) * a <= c) return a / Math.max(x, z)
  return c * (x + z) + Math.sqrt(Math.max(0, r * r - c * c * (x - z) ** 2))
}
function twinPoint(x: number, z: number, t: number, ang: number, offset = 0): Point {
  const side = mix(27.8, 24.6, t ** 1.5),
    r = 11.1 + 7.1 * Math.max(0, (t - 0.34) / 0.66) ** 1.45
  const l = roundDistance(side, r, ang + 0.5) + offset
  return [x + l * Math.cos(ang), z + l * Math.sin(ang)]
}
function quad(s: Surfaces, k: number, n: number) {
  s.ids.push(k - n - 1, k - 1, k - n, k - n, k - 1, k)
}
function glassTower(
  x: number,
  z: number,
  walls: Surfaces,
  bands: Surfaces,
  b: Batch,
  dir: number,
  space: Space,
) {
  const n = 96,
    rows = 26,
    seed = dir === 1 ? 3 : 1
  for (let i = 0; i <= rows; i++) {
    const t = i / rows
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * tau,
        [u, w] = twinPoint(x, z, t, a)
      const pa = twinPoint(x, z, t, a - 0.005),
        pb = twinPoint(x, z, t, a + 0.005)
      const l = dist(pa, pb)
      const normal: V3 = [(pb[1] - pa[1]) / l, 0.011, (pa[0] - pb[0]) / l]
      const y = t * 359.7 + (i === rows ? 4.5 + dir * (u - x) * 0.175 : 0)
      const k = walls.vertex(u, y, w, normal, (176 * j) / n, y, [1, seed, 369])
      if (i && j) quad(walls, k, n + 1)
    }
  }
  // The metal bands are three-dimensional flanges, independently of the window shader.
  for (let i = 0; i < 74; i++) {
    const h = 10.6 + i * 4.73
    for (let row = 0; row < 3; row++)
      for (let j = 0; j <= n; j++) {
        const a = (j * tau) / n
        const off = 0.38 + 0.26 * Math.sin(a * 2 + (5.9 * h) / 369 + seed * 0.14)
        const [u, w] = twinPoint(x, z, h / 369, a, row === 0 ? -0.08 : 0.32 + off * 0.44)
        const y = h + (row === 2 ? off + 0.17 : 0)
        const k = bands.vertex(
          u,
          y,
          w,
          [Math.cos(a), row === 0 ? -0.84 : 0.22, Math.sin(a)],
          u,
          y,
          undefined,
          new T.Color(row === 0 ? 0x698295 : row === 1 ? 0x94a9ba : 0xe3eff5),
        )
        if (row && j) quad(bands, k, n + 1)
      }
  }
  const crown: Point[] = []
  for (let row = 0; row < 4; row++)
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * tau,
        [u, w] = twinPoint(x, z, 1, a, [0.02, 0.07, -0.86, -0.86][row])
      const y = row === 0 || row === 3 ? 355 : 364.2 + dir * (u - x) * 0.175
      const k = bands.vertex(
        u,
        y,
        w,
        [Math.cos(a), row === 2 ? 1 : 0.2, Math.sin(a)],
        u,
        y,
        undefined,
        new T.Color(row === 0 ? 0x3b6479 : row === 3 ? 0x526776 : 0xd5e1eb),
      )
      if (row && j) quad(bands, k, n + 1)
      if (row === 1 && j < n) crown.push([u, w])
    }
  for (let j = 0; j < n; j++) {
    const a = (tau * j) / n,
      [u, w] = twinPoint(x, z, 1, a, 0.185)
    const Y = 364.2 + dir * (u - x) * 0.175
    const [tx, tz] = twinPoint(x, z, 1, ((j + 1) * tau) / n, 0.185),
      ty = 364.2 + dir * (tx - x) * 0.175
    b.bar(0xe7f5fd, [u, Y - 0.148, w], [tx, ty - 0.148, tz], 0.246, 'cube', ink, false, 0.18)
    b.bar(0x3b505e, [u, 355.36, w], [u, Y - 0.368, w], j % 3 ? 0.083 : 0.19, 'cube', shine, false)
    // Internal stiffeners continue to the sloped parapet. They also hold the
    // upper edge when seen from the observation lens of the other tower.
    const [p, q] = twinPoint(x, z, 1, a, -1.017)
    const [p1, q1] = twinPoint(x, z, 1, ((j + 1) * tau) / n, -1.017)
    const top = 364.2 + dir * (p - x) * 0.175
    const top1 = 364.2 + dir * (p1 - x) * 0.175
    b.bar(0x657987, [p, 358.5, q], [p, top - 0.14, q], j % 4 ? 0.084 : 0.21, 'cube', staticMat, false)
    b.bar(0x8c9aa2, [p, top - 0.32, q], [p1, top1 - 0.32, q1], 0.24, 'cube', staticMat, false)
    b.line(0x3c535e, [p, q], [p1, q1], 358.87, 0.22, 0.64, staticMat, false)
    if (j % 4 === 0 && top > 362) {
      const [su, sv] = twinPoint(x, z, 1, a, -3.78)
      b.bar(0x748793, [su, 358.54, sv], [p, top - 0.59, q], 0.21, 'cube', staticMat, false)
      b.box(0x485866, su, 358.76, sv, 0.62, 0.46, 0.62, a, staticMat, false)
    }
    if (j % 12 === 0) {
      b.post(0xbb4043, u, Y + 0.139, w, 0.122, 0.284, ink, false)
      glow(b, u, Y + 0.256, w, 2.72, 0xff3224, 0.97)
    }
  }
  bands.horizontal(crown, 358.5, 0x788996)
  // Concentrate joints around the maintenance gallery.
  for (let j = 0; j < n; j++) {
    const a = (j / n) * tau,
      d = ((j + 1) / n) * tau
    const [u, w] = twinPoint(x, z, 1, a, -4.7)
    const [p, q] = twinPoint(x, z, 1, d, -4.7)
    b.line(0x9aabb0, [u, w], [p, q], 358.591, 1.46, 0.142, staticMat, false)
    if (j % 3 === 0) b.post(0x344950, u, 359.061, w, 0.043, 0.974, staticMat, false)
    b.line(0x566b75, [u, w], [p, q], 359.551, 0.069, 0.081, staticMat, false)
  }
  towerPlant(b, space, x, z, dir)
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * tau,
      [u, w] = twinPoint(x, z, 0, a, 0.02)
    b.post(0xb6c6d2, u, 5, w, 0.42, 10, shine)
  }
  b.ao(x, z, 98, 92)
}
export function artCenter(scene: T.Group, b: Batch) {
  const shell = new Surfaces(),
    glass = new Surfaces(),
    roof = new Surfaces()
  const n = 152
  // The lower skirt and upper louvres part around a continuous ribbon window.
  const rim = (a: number, t: number) =>
    9.15 +
    24.1 * t +
    3.43 * Math.sin(3 * a + 0.79 + t * 1.63) +
    2.86 * Math.cos(2 * a + 1.72) +
    1.92 * Math.sin(a + 2.38) +
    0.96 * Math.sin(a * 6 - 0.46 * t)
  const skirt = (a: number, t: number) =>
    0.962 + 0.147 * Math.sin(t * 1.8) + 0.069 * Math.cos(3 * a - 0.7 + t)
  const inner = Array.from({ length: n }, (_, i) => hallEdge((i / n) * tau, 0.89))
  prism(glass, roof, inner, 0, 26, [2, 3, 26], 0x707d81)
  const [x, z] = theatre
  const shape = (angle: number, layer: number, top: boolean) => {
    const open = 0.5 + 0.5 * Math.cos(3 * angle - 1.65)
    const split = 0.245 + 0.08 * Math.cos(3 * angle + 0.351)
    const ray = 0.081 + 0.111 * open
    const lo = layer === 0 ? 0 : split + ray + ((layer - 1) * (1 - split - ray)) / 9
    const thick = layer === 0 ? split : ((1 - split - ray) / 9) * (0.96 - 0.51 * Math.pow(open, 1.48))
    const t = lo + (top ? thick : 0)
    const f = skirt(angle, t) + (layer === 0 ? 0.017 - 0.041 * Number(top) : layer * 0.0017)
    const [u, w] = hallEdge(angle, f)
    return v(u, rim(angle, t), w)
  }
  for (let i = 0; i < 10; i++) {
    const back = new Surfaces()
    for (let row = 0; row < 4; row++)
      for (let j = 0; j <= n; j++) {
        const a = (j / n) * tau,
          top = row > 1
        const p = shape(a, i, top),
          q = shape(a + 0.002, i, top),
          base = shape(a, i, false)
        const across = q.sub(p).normalize(),
          rise = shape(a, i, true).sub(base).normalize()
        const N = new T.Vector3().crossVectors(rise, across).normalize()
        if (row === 0 || row === 3) {
          p.x += (x - p.x) * 0.071
          p.z += (z - p.z) * 0.071
          N.copy(rise).multiplyScalar(row === 0 ? -1 : 1)
        }
        const c = [0x394d5c, i ? 0xc1ccd4 : 0xd9dfe4, i ? 0xf4f8ff : 0xbfcdd9, 0x949fa5][row]
        const k = shell.vertex(
          p.x,
          p.y,
          p.z,
          N.toArray(),
          j * 0.85,
          p.y * 0.657,
          undefined,
          new T.Color(c),
        )
        if (j && row) quad(shell, k, n + 1)
        if (row === 0 || row === 3) {
          const end = i === 9 ? shape(a, i, true) : shape(a, i + 1, false)
          const start = shape(a, i, true)
          const pp = top ? end : start
          const id = back.vertex(
            mix(pp.x, x, 0.056),
            pp.y,
            mix(pp.z, z, 0.056),
            [Math.cos(a), 0, Math.sin(a)],
            j * 0.85,
            pp.y * 0.61,
            undefined,
            new T.Color(0x193444),
          )
          if (top && j) quad(back, id, n + 1)
        }
      }
    if (i < 9) {
      const m = makeMesh(scene, back.build(), roofs, false)
      m.name = '百叶间的深色内衬'
    }
  }
  for (let row = 0; row < 3; row++)
    for (let j = 0; j <= n; j++) {
      const a = (tau * j) / n
      const [u, w] = hallEdge(a, row === 0 ? skirt(a, 1) - 0.028 : row === 1 ? 0.908 : 0.843)
      const y = row === 0 ? rim(a, 1) - 0.22 : row === 1 ? rim(a, 1) - 1.31 : 25.74
      const k = shell.vertex(
        u,
        y,
        w,
        [Math.cos(a) * 0.1, 1, Math.sin(a) * 0.1],
        j / 1.16,
        row,
        undefined,
        new T.Color(row === 0 ? 0xced4d1 : row === 1 ? 0x8f999f : 0x545f64),
      )
      if (row && j) quad(shell, k, n + 1)
    }
  for (let j = 0; j < n; j++) {
    const a = (tau * j) / n
    const p = shape(a, 0, true),
      q = shape(a, 1, false)
    p.x = mix(p.x, x, 0.052)
    p.z = mix(p.z, z, 0.052)
    q.x = mix(q.x, x, 0.052)
    q.z = mix(q.z, z, 0.052)
    b.bar(0x8eabad, p.toArray(), q.toArray(), 0.081, 'cube', shine, false)
    if (j % 6 === 0) {
      glow(b, p.x, p.y + 0.15, p.z, 3.5, 0xffbd76, 0.37)
      wash(b, p.x, p.z, 11, 0x7db3fa, 0.139)
    }
  }
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    metalness: 0.38,
    roughness: 0.29,
  })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 panelUv;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\npanelUv=uv;')
    shader.fragmentShader =
      'varying vec2 panelUv;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
   vec2 grid=abs(fract(panelUv)-.5);
   float tiling=(1.-smoothstep(.04,.52,fwidth(panelUv.x)));
   diffuseColor.rgb*=1.-.326*smoothstep(.464,.498,max(grid.x,grid.y))*tiling+.073*sin(dot(floor(panelUv),vec2(48.,37.4)));
   diffuseColor.rgb+=.032*tiling*sin(157.*panelUv.x);
   `,
      )
  }
  // Raised skylight, maintenance bands and a recessed shaded roof deck.
  for (let j = 0; j < 4; j++) {
    b.shape(
      'disc',
      [0x3f484b, 0xa9b3b3, 0x4a585e, 0x3e5966][j],
      x,
      26.41 + j * 0.44,
      z,
      40.5 - j * 1.62,
      0.93,
      32 - j * 1.36,
      0,
      0.32,
      0,
      shine,
    )
  }
  for (let j = -10; j <= 10; j++) {
    const l = Math.sqrt(1 - (j / 11) ** 2)
    b.box(0xb5bec4, x + 1.52 * j, 28.387, z, 0.13, 0.19, 26.91 * l, 0, shine)
  }
  for (let j = 0; j < 72; j++) {
    const [u, w] = hallEdge((tau * j) / 72, 0.827)
    const [u2, w2] = hallEdge((tau * (j + 1)) / 72, 0.827)
    b.line(0xadbbc1, [u, w], [u2, w2], 26.11, 0.31, 0.18, staticMat, false)
    b.post(0x8f9ca2, u, 26.42, w, 0.073, 0.89, shine, false)
  }
  makeMesh(scene, shell.build(), mat)
  makeMesh(scene, roof.build(), roofs)
  for (let j = 0; j < 54; j++) {
    const a = (j / 54) * tau,
      [u, w] = hallEdge(a, 0.89)
    b.post(0xabb7bb, u, 10, w, 0.149, 20, shine)
  }
  b.ao(x, z, 116, 107)
  return glass
}
export function architecture(
  scene: T.Group,
  b: Batch,
  map: District,
  bt: boolean,
  env: Weather,
  space: Space,
) {
  const walls = new Surfaces(),
    roof = new Surfaces(),
    bands = new Surfaces(),
    facade = facadeMaterial(env)
  const fill = (p: Point[], h: number, kind: number, seed: number, base = 0) => {
    prism(
      walls,
      roof,
      p,
      base,
      h,
      [kind, seed, h],
      kind === 2 ? 0x9eafb6 : kind === 3 ? 0xbcbec0 : 0xbbb9b1,
    )
  }
  const towers = galaxyTowers(map)
  // Cap full-detail facades on imported maps, including dense city centres.
  const localOffices = new Set(
    bt
      ? []
      : map.ways
          .filter((f) => f.t.building && !f.t['building:part'] && f.pts.length <= 96)
          .map((f) => {
            const { x, z, w, d } = extent(f.pts)
            return { f, nearest: Math.hypot(x, z), width: Math.max(w, d), height: solidHeight(f) }
          })
          .filter(
            (v) =>
              v.nearest < 295 &&
              v.width < 191 &&
              v.height > 30 &&
              (v.height < 286 || v.f.t.building !== 'apartments'),
          )
          .sort((a, b) => a.nearest - b.nearest)
          .slice(0, 52)
          .map((v) => v.f),
  )
  for (const f of map.ways) {
    const { t, id } = f
    if (!t.building && !(t['building:part'] && t.height)) continue
    const { x, z, w, d } = extent(f.pts)
    const h = solidHeight(f)
    if (h <= 0 || w < 0.18 || d < 0.18 || f.pts.length < 3) continue
    if (towers.includes(f)) {
      glassTower(x, z, walls, bands, b, f === towers[1] ? 1 : -1, space)
      continue
    }
    const rand = random(id + 55),
      seed = rand() * 8
    const kind =
      t.building === 'retail'
        ? 5
        : t.building === 'commercial' || t.building === 'office' || t['building:part'] || (!bt && h > 60)
          ? 2
          : t.building === 'apartments'
            ? 3
            : 4
    const base = parseFloat(t.min_height) || 0
    if (base >= h) continue
    const burj = env.desert && t['building:part'] && Math.hypot(x + 23, z) < 65 && h >= 35
    fill(f.pts, h, burj ? 1.75 : kind, seed, base)
    if (burj && h > 68) {
      const rim = outline(f.pts)
      for (let j = 0; j < rim.length; j++) {
        const u = rim[j],
          v = rim[(j + 1) % rim.length]
        b.line(0xc6d5df, u, v, h - 0.36, 0.63, 0.86, staticMat, false)
        if (j % 5 === 0)
          glow(
            b,
            u[0],
            h + 0.49,
            u[1],
            h > 800 ? 13.5 : 4.1,
            h > 800 ? 0xff2821 : 0xffc67d,
            h > 800 ? 2 : 0.74,
          )
      }
    }
    const rich = bt ? Math.abs(x) < 307 && Math.abs(z) < 315 : localOffices.has(f)
    if (rich && kind <= 3 && h > 33) facadeDetails(b, f.pts, h, kind, seed)
    if (w > 14 && d > 14 && h > 11 && !t['building:part'] && f.id !== 446646206) {
      roofDetails(b, space, f.pts, h, id, kind, rich)
    }
    if (Math.abs(x) < 375 && Math.abs(z) < 350) b.ao(x, z, w * 1.7, d * 1.7)
  }
  if (bt) {
    sidePlaza(scene, b, fill)
    makeMesh(scene, artCenter(scene, b).build(), facade).layers.enable(2)
  }
  if (bands.pos.length)
    makeMesh(
      scene,
      bands.build(),
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.4,
        metalness: 0.13,
        side: T.DoubleSide,
      }),
      false,
    )
  if (bt && env.relief) horizon(scene, env, env.relief, fill, map)
  else {
    // Only desktop map imports, Dubai and the offline fallback use a synthetic skyline.
    const rand = random(858)
    for (let j = 0; j < (bt ? 321 : env.desert ? 273 : 91); j++) {
      const a = rand() * tau,
        l = bt
          ? Math.min(992 / (Math.abs(Math.cos(a)) + 0.001), 775 / (Math.abs(Math.sin(a)) + 0.001)) +
            94 +
            rand() * 514
          : env.desert
            ? 717 + rand() * 1220
            : 778 + rand() * 572
      const X = Math.cos(a) * l,
        Z = Math.sin(a) * l
      if (bt && X > 0 && Z > 45 && rand() < 0.81) continue
      const height = 13 + rand() ** 2 * (bt ? 124 : 212)
      const groupWidth = 21 + rand() * 17
      for (let k = 0; k < 7; k++) {
        const x = X + ((k % 3) - 1) * (groupWidth + 7.35),
          z = Z + (Math.floor(k / 3) - 1) * 39
        const w = groupWidth,
          d = 22 + rand() * 13,
          h = height * (0.83 + rand() * 0.21)
        fill(
          [
            [x - w / 2, z - d / 2],
            [x + w / 2, z - d / 2],
            [x + w / 2, z + d / 2],
            [x - w / 2, z + d / 2],
          ],
          h,
          height > 87 && j % 2 ? 2 : height > 45 ? 3 : 4,
          j * 0.57,
        )
      }
    }
  }
  makeMesh(scene, walls.build(), facade).layers.enable(2)
  makeMesh(scene, roof.build(), roofs).layers.enable(2)
  return bt ? new Porticos(scene, b) : undefined
}
