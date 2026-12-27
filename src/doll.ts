import * as T from 'three'
import { group, part, paint, ribbon, shadow, tau, v, type V3 } from './kit'
import { mix,clamp } from './space'
export const suits=[
 {name:'小橘子',base:0xff8726,pale:0xffc244,deep:0xe65a13,trim:0x49a66f,bag:0x2d9985,shoe:0xeb613b},
 {name:'薄荷蛙',base:0x47cda2,pale:0x9fdf79,deep:0x138f85,trim:0xf6b936,bag:0xed9248,shoe:0x217f7d},
 {name:'莓莓兔',base:0xf58199,pale:0xffbccb,deep:0xd95084,trim:0x9853ac,bag:0x9653a2,shoe:0xcc4588},
 {name:'蓝莓熊',base:0x5895ee,pale:0x8dcaff,deep:0x3657ae,trim:0xffaf49,bag:0x355794,shoe:0x3461a1},
] as const
const cream=0xfff2d2,face=0xffce9c,hair=0x542d29,black=0x371e26
export const mascotScale=.73
// Recomputed smooth normals leave an isolated duplicate at each UV pole of a sphere.
function normalizePoles(geom:T.BufferGeometry){
 geom.computeVertexNormals()
 const {normal,position}=geom.attributes
 for(let i=0;i<normal.count;i++){
  const point=v().fromBufferAttribute(normal,i)
  if(point.lengthSq()<1e-8)normal.setXYZ(i,0,position.getY(i)>0?1:-1,0)
 }
}
const unit=new T.SphereGeometry(.5,36,24)
const soleGeom=new T.SphereGeometry(.5,24,16)
for(let j=0;j<soleGeom.attributes.position.count;j++){
 const pos=soleGeom.attributes.position
 const squash=(k:number)=>Math.sign(k)*Math.abs(k*2)**.68*.5
 pos.setXYZ(j,squash(pos.getX(j)),squash(pos.getY(j)),squash(pos.getZ(j)))
}
normalizePoles(soleGeom)
const bodyGeo=new T.SphereGeometry(.5,16,12)
function faceSurface(){
 const geom=new T.SphereGeometry(.5,62,38)
 const xyz=geom.attributes.position;const colors=[]
 for(let i=0;i<xyz.count;i++){
 const x=xyz.getX(i)*2,y=xyz.getY(i)*2,z=xyz.getZ(i)*2
 const blush=Math.exp(-(((Math.abs(x)-.606)/.254)**2+((y+.247)/.206)**2))
 const shade=clamp((Math.hypot(x,y)-.77)*2.8,0,.38)
 const c=new T.Color(0xffd2a1).lerp(new T.Color(0xff786b),blush*.98).lerp(new T.Color(0xcc7447),shade*.41)
 colors.push(c.r,c.g,c.b);xyz.setX(i,x*.5*(1+.036*(1-y*y)-y*.033));xyz.setZ(i,z*.5*(1-.043*y))
 }
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));normalizePoles(geom)
 return geom
}
const skinGeo=faceSurface()
const skinMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.84})
function oval(parent:T.Object3D,col:number|T.Material,x:number,y:number,z:number,w:number,h:number,d:number,turn=0){
 return part(parent,Math.max(w,h,d)>.6?unit:bodyGeo,col,[x,y,z],[w,h,d],[0,0,turn])
}
function starMesh(){
 const s=new T.Shape()
 for(let i=0;i<10;i++){
  const a=Math.PI/2+i*Math.PI/5,r=i%2?.25:.48
  if(i===0)s.moveTo(r*Math.cos(a),r*Math.sin(a));else s.lineTo(r*Math.cos(a),r*Math.sin(a))
 }
 s.closePath()
 const geom=new T.ExtrudeGeometry(s,{depth:.075,bevelThickness:.056,bevelSize:.045,bevelSegments:3})
 geom.center();return geom
}
export const star=starMesh()
export function glint(parent:T.Object3D,x:number,y:number,z:number,size:number,c=0xffce42){
 return part(parent,star,paint(c,.7),[x,y,z],[size,size,size])
}
const duo=[-1,1]
export type Pose='normal'|'wave'|'cheer'|'ride'|'sit'|'float'|'dance'|'fly'
export class Doll{
 root=new T.Group()
 rig=group(this.root)
 torso=group(this.rig,0,.585,0)
 head=group(this.torso,0,.547,.042)
 eyes:T.Group[]=[]
 feet:T.Group[]=[]
 arms:T.Group[]=[]
 ears:T.Group[]=[]
 sprout=group(this.head,0,.503,-.042)
 bag=group(this.torso,0,.04,-.256)
 shade: T.Mesh
 scooter=group(this.root)
 wheels:T.Group[]=[]
 phase=0
 running=0
 blink=1
 constructor(public parent:T.Object3D,public suit=0){
  const c=suits[suit]||suits[0]
  parent.add(this.root)
  this.root.name='Tuan Tuan';this.root.scale.setScalar(mascotScale)
  this.rig.name='Body root';this.head.name='Head';this.sprout.name='Sprout';this.bag.name='Daypack';this.torso.name='Spine'
  this.shade=shadow(this.root,0,.022,.03,1.45,.95);this.shade.name='contact shadow'
  // Tapered, rounded romper with inset shirt and a scalloped collar.
  oval(this.torso,c.base,0,-.006,0,.69,.683,.555)
  oval(this.torso,cream,0,.027,.142,.556,.62,.307)
  oval(this.torso,c.pale,0,-.115,.131,.619,.384,.338)
  oval(this.torso,c.deep,0,-.095,.28,.296,.215,.088)
  glint(this.torso,0,-.077,.33,.136,0xfff0ad)
  for(const dir of duo){
   oval(this.torso,c.pale,.166*dir,.066,.237,.089,.413,.073,.109*dir)
   oval(this.torso,cream,.165*dir,.036,.28,.058,.059,.038)
   const foot=group(this.rig,.168*dir,.354,.011);this.feet.push(foot);foot.name=dir<0?'Leg.R':'Leg.L'
   oval(foot,c.base,0,-.079,0,.269,.326,.249)
   oval(foot,cream,0,-.14,0,.228,.177,.227)
   oval(foot,c.shoe,0,-.215,.053,.289,.221,.383)
   part(foot,soleGeom,cream,[0,-.283,.054],[.296,.128,.392])
   oval(foot,cream,0,-.219,.184,.271,.138,.182)
   oval(foot,c.pale,0,-.155,.139,.19,.049,.061)
   const arm=group(this.torso,.306*dir,.129,0);this.arms.push(arm);arm.name=dir<0?'Arm.R':'Arm.L'
   oval(arm,c.base,0,-.116,0,.247,.348,.253,.07*dir)
   oval(arm,c.pale,0,-.215,.017,.234,.117,.238)
   oval(arm,face,0,-.288,.034,.189,.209,.182)
   oval(arm,face,-dir*.062,-.258,.109,.094,.121,.081)
   oval(this.torso,cream,.127*dir,.212,.192,.296,.151,.179,.17*dir)
   ribbon(this.torso,[[dir*.213,.22,-.121],[dir*.295,.175,.08],[dir*.244,-.086,.16]],.031,c.bag)
  }
  // A miniature companion face on the backpack makes the rear view expressive too.
  part(this.bag,'soft',c.bag,[0,.009,-.031],[.535,.497,.24])
  oval(this.bag,c.trim,0,.098,-.145,.51,.283,.112)
  part(this.bag,'soft',cream,[0,-.074,-.153],[.444,.236,.095])
  ribbon(this.bag,[[-.111,.228,0],[-.085,.302,0],[0,.314,0],[.085,.302,0],[.111,.228,0]],.026,c.bag)
  for(const d of duo){
   oval(this.bag,black,d*.071,-.066,-.204,.027,.042,.018)
   oval(this.bag,0xff967b,d*.124,-.101,-.204,.054,.032,.012)
   oval(this.bag,cream,d*.282,-.005,-.042,.165,.09,.075,d*.476)
   oval(this.bag,cream,d*.265,-.066,-.048,.137,.072,.053,d*.406)
  }
  ribbon(this.bag,[[-.026,-.09,-.208],[0,-.106,-.21],[.026,-.09,-.208]],.008,black)
  glint(this.bag,0,.136,-.208,.125)
  this.bag.children.at(-1)!.rotation.y=Math.PI
  // Every facial feature is a real volume. The hood continues round the back.
  oval(this.head,c.base,0,.038,-.038,1.09,1.037,.995)
  oval(this.head,c.pale,0,-.019,.104,1.078,.924,.863)
  oval(this.head,0xfff0ce,0,-.029,.164,1.024,.849,.804)
  part(this.head,skinGeo,skinMat,[0,-.055,.222],[.937,.739,.745])
  oval(this.head,hair,0,.222,.247,.816,.291,.528)
  for(const d of duo){
   oval(this.head,hair,d*.374,.06,.36,.098,.265,.136,.343*d)
   const eye=group(this.head,d*.166,-.083,.574);eye.rotation.y=d*.26;eye.name=d<0?'Eye.R':'Eye.L'
   this.eyes.push(eye)
   oval(eye,paint(black,.1),0,0,0,.093,.129,.057)
   oval(eye,0x764332,0,-.029,.019,.065,.051,.021)
   oval(eye,paint(0xffffff,-1),-.016,.025,.025,.031,.036,.014)
   oval(eye,paint(0xffecd1,-1),.017,-.028,.029,.014,.016,.009)
   oval(this.head,hair,d*.182,.034,.555,.079,.023,.027,-.19*d)
   const ear=group(this.head,d*.348,.37,-.076);this.ears.push(ear);ear.name=d<0?'Ear.R':'Ear.L';ear.rotation.z=-d*.56
   const height=suit===2?.57:.251
   oval(ear,c.base,0,height*.28,0,suit===2?.221:.275,height,.205)
   oval(ear,suit===1?0xfff3d8:0xffc37e,0,height*.3,.047,.164,height*.72,.15)
   if(suit===1)oval(ear,black,0,.1,.118,.077,.092,.031)
  }
  for(const [x,y,rz,w] of [[-.263,.172,.69,.213],[-.128,.205,.49,.236],[.025,.196,-.67,.235],[.166,.19,-.71,.204],[.286,.17,-.57,.176]]){
   oval(this.head,hair,x,y,.502-Math.abs(x)*.226,w,.182,.14,rz)
  }
  oval(this.head,0xffae83,0,-.146,.593,.049,.035,.024)
  ribbon(this.head,[[-.052,-.198,.564],[-.034,-.218,.563],[0,-.228,.56],[.034,-.218,.563],[.052,-.198,.564]],.011,0x672b2b)
  if(suit!==2){
   ribbon(this.sprout,[[0,0,0],[.014,.112,0],[.045,.193,0]],.023,0x65753a)
   oval(this.sprout,c.trim,.123,.181,-.006,.255,.109,.128,.43)
   oval(this.sprout,0x91c645,-.077,.112,.018,.21,.097,.112,-.49)
  }else{
   oval(this.sprout,cream,0,.044,.029,.18,.137,.17)
  }
  glint(this.head,-.382,.317,.208,.153)
  this.buildRide()
  // One coloured surface per animated joint keeps the detailed face affordable.
  for(const node of [this.head,this.torso,this.bag,...this.arms,...this.feet,...this.ears,this.sprout,this.scooter,...this.wheels])fuse(node)
  for(const e of this.eyes)fuse(e)
  this.scooter.visible=false
  this.pose(0,0,'normal',0)
 }
 private buildRide(){
  const m=this.scooter
  m.name='Kick scooter'
  part(m,'soft',0x238685,[0,.155,.012],[.39,.114,1.1])
  part(m,'soft',0xffb949,[0,.213,.01],[.35,.033,.81])
  for(const d of duo){
   const wheel=group(m,0,.143,.506*d);this.wheels.push(wheel)
   part(wheel,new T.TorusGeometry(.112,.043,8,24),0x303144,[0,0,0],[1,1,1],[0,Math.PI/2,0])
   part(wheel,'tube',0xffb840,[0,0,0],[.153,.082,.153],[0,0,Math.PI/2])
   part(wheel,'tube',0x425868,[0,0,0],[.054,.116,.054],[0,0,Math.PI/2])
  }
  part(m,'tube',0x13615d,[0,.542,.438],[.052,.81,.052],[-.212,0,0])
  part(m,'tube',0x2e947b,[0,.93,.351],[.052,.807,.052],[0,0,Math.PI/2])
  for(const d of duo)part(m,'tube',0x425664,[.345*d,.93,.351],[.081,.19,.081],[0,0,Math.PI/2])
  oval(m,0xffcc36,0,.798,.41,.227,.227,.143)
  glint(m,0,.805,.487,.147,0xfffbd0)
 }
 pose(t:number,speed:number,pose:Pose,air:number,dt=1/60){
  const ride=pose==='ride',sit=pose==='sit',dancing=pose==='dance',floating=pose==='float'||pose==='fly'
  this.scooter.visible=ride
  this.running=mix(this.running,ride?0:clamp(speed/4,0,1),1-Math.exp(-12*dt))
  const run=this.running
  this.phase+=dt*(5+Math.min(speed,8)*1.31)
  const stride=Math.sin(this.phase)*run,hop=Math.sin(t*7.9),breath=Math.sin(t*3.2)
  const lean=ride?.076:sit?-.106:run*.14
  this.rig.position.y=(ride?.216:sit?.115:0)+(dancing?.12*Math.abs(hop):0)+Math.abs(stride)*.042+air/mascotScale
  this.torso.position.y=.585+breath*.009
  this.torso.rotation.set(lean,-stride*.068,dancing?.16*hop:-stride*.064+breath*.017)
  this.head.rotation.set(.014-lean*.26+breath*.027+Math.sin(this.phase*2)*run*.036,Math.sin(t*1.29)*.11*(1-run),Math.sin(t*1.65)*.045-stride*.055)
  this.bag.rotation.z=-stride*.12;this.bag.position.y=.028+Math.abs(stride)*.046
  const blink= Math.min(1,Math.abs((t+1.14)%3.75-1.875)*12.5)
  for(let i=0;i<2;i++){
   const d=i?1:-1
   this.eyes[i].scale.y=.072+.928*blink
   this.ears[i].rotation.z=-d*(.56+breath*.028+stride*.08+(ride?.09:0))
   const foot=this.feet[i],step=!(ride||sit||floating||air>0||dancing)
   const swing=Math.max(0,Math.cos(this.phase)*d)*run
   foot.rotation.x=sit?-1.37:ride?d*.31:air>0||floating?d*.44:dancing?hop*.38*d:-stride*.344*d+.28*swing
   foot.position.z=.011+(step?stride*d*.126:0)
   foot.position.y=.354+(step?swing*.134-Math.abs(stride)*.042:0)
   if(step)foot.position.y+=.154*Math.abs(Math.sin(foot.rotation.x))*(foot.rotation.x>0?1:.62)
   const arm=this.arms[i]
   arm.rotation.x=ride?-1.63:sit?-.71:d*stride*.854-.106
   arm.rotation.z=d*(.254+Math.abs(stride)*.11+breath*.038)
   if(ride)arm.rotation.z=0
   if(pose==='cheer'||dancing){arm.rotation.z=d*(2.19+hop*.34);arm.rotation.x=-.53}
   else if(pose==='wave'&&i===0){arm.rotation.z=-1.89-Math.sin(t*9)*.30;arm.rotation.x=-.86}
   else if(floating||air>.06)arm.rotation.z=d*(1.34+Math.sin(t*9)*.16)
   if(ride)this.wheels[i].rotation.x+=dt*speed/.15
  }
  this.sprout.rotation.z=.11*breath+stride*.19
  this.shade.visible=!floating
  this.shade.scale.set(1.5/(1+air*.6),.94/(1+air*.59),1)
 }
}

const fusedPaint=new T.MeshStandardMaterial({vertexColors:true,roughness:.68})
function fuse(parent:T.Group){
 const pos:number[]=[],nor:number[]=[],colors:number[]=[],indices:number[]=[]
 const nv=v()
 for(const mesh of [...parent.children]){
  if(!(mesh instanceof T.Mesh))continue
  const m=mesh.material
  if(!(m instanceof T.MeshStandardMaterial)||m.vertexColors)continue
  mesh.updateMatrix()
  const g=mesh.geometry as T.BufferGeometry,normal=new T.Matrix3().getNormalMatrix(mesh.matrix)
  const base=pos.length/3
  for(let i=0;i<g.attributes.position.count;i++){
   nv.fromBufferAttribute(g.attributes.position,i).applyMatrix4(mesh.matrix);pos.push(nv.x,nv.y,nv.z)
   nv.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(normal).normalize();nor.push(nv.x,nv.y,nv.z)
   colors.push(m.color.r,m.color.g,m.color.b)
  }
  if(g.index)for(const i of g.index.array)indices.push(base+i)
  else for(let k=0;k<g.attributes.position.count;k++)indices.push(base+k)
  parent.remove(mesh)
 }
 if(!indices.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 part(parent,g,fusedPaint,[0,0,0])
}
