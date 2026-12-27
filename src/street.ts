import * as T from 'three'
import { type Point,type District,random } from './geo'
import {Batch,group,sign,part,ribbon,paint,ink,bloom,staticMat,shine,shadow,tau,v} from './kit'
import {Space,dist,mix,clamp,angleDiff} from './space'
import {findPlace,stationExits,spawn,stars,type City} from './places'
import {glow,wash} from './lighting'
import {star,glint} from './doll'
import {type Garden} from './garden'
import type {Weather} from './sky'
const ivory=0xfff1cf, yellow=0xffc14c,iron=0x264054,blue=0x147784,orange=0xf97036,pale=0xebeada
const glass=new T.MeshStandardMaterial({color:0x99dbf4,roughness:.18,transparent:true,opacity:.38,depthWrite:false,side:T.DoubleSide})
const lampMat=new T.MeshBasicMaterial({color:0xffefa8})
function bench(b:Batch,s:Space,x:number,z:number,turn=0,seat=false){
 const c=Math.cos(turn),d=Math.sin(turn)
 const q=(u:number,w:number)=>[x+c*u+d*w,z+c*w-d*u] as Point
 for(const side of [-1,1]){
  const [a,k]=q(side*1.01,-.26)
  b.box(iron,a,.51,k,.078,1.02,.09,turn)
  for(const m of [-.256,.256]){
   const [cx,cz]=q(side*1.01,m)
   b.box(iron,cx,.246,cz,.084,.49,.082,turn)
  }
 }
 for(let j=0;j<5;j++){
  const [u,w]=q(0,j*.143-.286)
  b.box(0xbd733b,u,.504,w,2.65,.084,.127,turn)
 }
 for(let j=0;j<3;j++){
  const [u,w]=q(0,-.25-j*.024)
  b.box(0xcb834e,u,.69+j*.144,w,2.62,.124,.075,turn)
 }
 b.ao(x,z,4,1.72,.087,turn)
 s.block(x,z,2.62,.72,1.16,'长椅',turn)
}
function lamp(b:Batch,x:number,z:number,h=5.6,arm=0){
 b.post(iron,x,h*.5,z,.078,h)
 b.post(iron,x,.35,z,.165,.7)
 b.post(0xd9b570,x,.84,z,.099,.14)
 if(arm){
  b.bar(iron,[x,h-.22,z],[x+arm*1.55,h+.58,z],.13)
  b.soft(0x4a5860,x+arm*1.79,h+.61,z,1.38,.17,.65)
  b.box(0xffffff,x+arm*1.79,h+.513,z,1.15,.059,.53,0,lampMat,false)
 }else{
  b.post(iron,x,h-.12,z,.219,.155)
  b.shape('tube',0xffffff,x,h+.19,z,.4,.53,.4,0,0,0,lampMat,false)
  b.shape('cone',iron,x,h+.55,z,.67,.274,.67)
 }
 const lightX=x+arm*1.79
 glow(b,lightX,h+(arm?.43:.2),z,arm?4.3:3.65,0xffc86f,.86)
 wash(b,lightX,z,arm?16:13,0xffc178,.268)
 b.ao(x,z,.96)
}
function wayfinding(scene:T.Group,b:Batch,x:number,z:number,labels:string[],turn=0){
 b.post(0x254653,x,1.713,z,.097,3.42)
 b.post(0xd3933d,x,.337,z,.142,.67)
 b.ball(0xf5bd53,x,3.575,z,.33)
 labels.forEach((l,i)=>{
  const h=3.165-.43*i
  const c=['#1b746e','#275067','#c45432'][i]
  b.box(c,x,h,z,2.31,.395,.112,turn)
  sign(scene,l,[x+.122*Math.sin(turn),h,z+.122*Math.cos(turn)],2.29,.39,c,'#fff3db',turn)
  sign(scene,l.replaceAll('→','!').replaceAll('←','→').replaceAll('!','←'),[x-.122*Math.sin(turn),h,z-.122*Math.cos(turn)],2.29,.39,c,'#fff3db',turn+Math.PI)
 })
}
function metro(scene:T.Group,b:Batch,s:Space,x:number,z:number,id:string,label=true){
 const pink=0xc74d7b
 s.block(x,z,5.96,8.61,3.46,'雅宝站')
 b.box(0x31505a,x,.19,z,6,.32,8.8)
 b.box(0xb4cacf,x,3.54,z,6.41,.235,9)
 for(let k=-2;k<=2;k++)b.box(0x5ba8b3,x+1.22*k,3.68,z,1.1,.052,8.62)
 for(const side of [-1,1]){
  const u=x+side*2.945
  b.box(0xc8d2ce,u,.448,z,.256,.826,8.84)
  for(let i=-4;i<=4;i+=2)b.box(0x486168,u,1.94,z+i,.12,3.02,.11)
  b.box(0x89acb9,u,3.24,z,.12,.37,8.83)
  part(scene,'cube',glass,[u,1.968,z],[.065,2.67,8.56],[0,0,0],false)
  b.bar(iron,[u-side*.341,1.12,z+4.38],[u-side*.341,.21,z+.13],.089)
  b.box(iron,u-side*.341,.58,z+4.38,.073,1.08,.075)
 }
 b.box(0x0f293b,x,.51,z-1.25,5.67,.12,5.35)
 b.box(0x2c4451,x,1.78,z-4.215,6,3.124,.176)
 b.box(0x28635d,x,3.046,z+4.373,6.01,.846,.175)
 b.box(pink,x,2.624,z+4.375,6,.091,.184)
 for(let i=0;i<3;i++)b.box(0xb1b9b3,x,.331-i*.056,z+3.55+i*.43,5.52,.132,.42)
 b.box(0xffbf39,x,.115,z+4.26,5.21,.042,.19)
 b.post(0x17485b,x+3.86,1.78,z+3.8,.171,3.55)
 b.soft(0x158371,x+3.86,3.34,z+3.8,1.41,1.32,.38)
 wash(b,x,z+5,12,0xe7fcff,.28)
 for(const zz of [-2,1,3])b.box(0xffefdc,x,3.36,z+zz,4.94,.049,.21,0,lampMat,false)
 b.ao(x,z,9.5,13.4)
 if(!label)return
 sign(scene,'10    雅宝    '+id+'  口',[x,3.02,z+4.474],5.97,.83,'#125452','#ffffff',0,'Yabao    /    Line 10   ·   Exit '+id,'#f07499')
 sign(scene,id,[x+3.86,3.34,z+4.001],1.37,1.24,'#158371')
 sign(scene,'地铁  10 号线',[x,2.41,z-4.117],4.17,.92,'#2b3a50','#fff7d5',0,'SHENZHEN METRO')
}
function booth(scene:T.Group,b:Batch,s:Space,x:number,z:number,flavor:number,label:string,eng:string){
 const color=[orange,0x179b85,0xc95461,0x3178bd,0xf2ac35][flavor]
 const brand=['#ad431b','#126353','#a43951','#1f557d','#a8601e'][flavor]
 b.soft(0xf2d49a,x,1.635,z,5.9,3.18,3.1)
 b.box(0x69412c,x,1.815,z+1.562,5.33,1.66,.127)
 b.box(0x462e26,x,2.33,z+1.643,5.41,.125,.181)
 b.soft(color,x,.569,z+1.697,5.71,.96,.39)
 b.soft(0xffefcc,x,1.114,z+1.85,6.05,.143,.993)
 b.box(color,x,3.31,z,6.31,.32,3.56)
 for(let j=-6;j<=6;j++){
  const u=x+.472*j
  const c=(j%2===0)?color:ivory
  b.shape('cube',c,u,2.811,z+2.127,.474,.129,1.534,.352,0,0)
  b.shape('tube',c,u,2.487,z+2.854,.461,.104,.37,Math.PI/2,0,0,bloom)
  b.box(c,u,2.547,z+2.83,.47,.154,.141)
 }
 for(const dir of [-1,1]){
  b.post(0xd89451,x+dir*2.75,1.56,z+2.064,.063,2.95)
  b.post(iron,x+dir*2.75,.13,z+2.07,.13,.22)
 }
 b.soft(brand,x,3.79,z+.52,5.1,1.04,.42)
 sign(scene,label,[x,3.793,z+.747],5,.983,brand,'#fff8dc',0,eng)
 sign(scene,'手作    ·    今日限定',[x,.636,z+1.911],2.68,.512,brand,'#ffe7bb')
 for(let j=0;j<13;j++){
  const u=x-2.25+.37*j
  const c=[0xdf5442,0xffcc51,0x95cd93,ivory][j%4]
  b.post(c,u,1.893,z+1.747,.119,.36)
  b.post(0xe6d8c3,u,2.098,z+1.747,.129,.075)
 }
 for(let j=0;j<6;j++)b.ball(j%2?yellow:color,x-1.58+(j%3)*.35,1.306,z+1.864+Math.floor(j/3)*.26,.322)
 for(let j=0;j<3;j++){
  b.post(ivory,x+1+j*.37,1.404,z+2.11,.152,.419)
  b.post(color,x+1+j*.37,1.376,z+2.11,.154,.204)
  b.post(0xffffff,x+1+j*.37,1.624,z+2.11,.165,.058)
  b.post(0x6cbdab,x+1+j*.37,1.731,z+2.11,.021,.216)
 }
 b.box(0xffffff,x,2.67,z+2.12,5.18,.051,.132,0,lampMat,false)
 for(let i=-2;i<=2;i++){
  b.post(iron,x+i*1.02,2.719,z+2.71,.047,.43)
  b.ball(0xfff5db,x+i*1.02,2.414,z+2.71,.139,.174,.139,lampMat)
  glow(b,x+i*1.02,2.411,z+2.71,1.29)
 }
 wash(b,x,z+2.96,9)
 b.ao(x,z+.42,9.31,7.61)
 s.block(x,z+.37,6.15,3.89,3.7,'街角小店')
}
function parasol(b:Batch,s:Space,x:number,z:number,k:number){
 b.post(0xac7647,x,1.385,z,.051,2.73)
 b.shape('cone',k,x,2.821,z,3.84,.88,3.84)
 b.post(0xd7995a,x,3.283,z,.074,.178)
 for(let i=0;i<10;i++){
  const a=i*tau/10
  b.bar(ivory,[x,3.262,z],[x+1.91*Math.sin(a),2.39,z+1.91*Math.cos(a)],.041)
 }
 b.shape('disc',ivory,x,.81,z,1.57,.094,1.57)
 b.ao(x,z,3.48)
 s.circle(x,z,.82,2.84,'遮阳伞')
 for(const dir of [-1,1]){
  b.post(iron,x+1.13*dir,.26,z,.095,.466)
  b.post(k,x+1.13*dir,.525,z,.308,.12)
 }
}
function shops(scene:T.Group,b:Batch,s:Space){
 booth(scene,b,s,-197,116,0,'小满柑橘铺','SUNNY   ·   TEA')
 booth(scene,b,s,-208,116,1,'小岛花房','GREEN   DAYS')
 for(const [x,z,c] of [[-189,123,0xff8844],[-205,124,0x46b68c],[-199,127,0xf4b832],[-212,124,0xef7956]])parasol(b,s,x,z,c)
 sign(scene,'星河 WORLD · COCO Park',[-206.9,12.7,70.3],34,4.7,'#1e4854','#fff1c9',1.022,'BANTIAN      /      SHENZHEN','#d79460')
 for(const [x,z,c,n,en] of [[-101,57,1,'山谷面包店','VALLEY   BREAD'],[-113,57,3,'风的书店','THE   BOOK   SHOP'],[-125,57,4,'榕树冰室','ICE   CLUB'],[78,72,2,'桃子商店','MOMO   STORE'],[95,72,1,'青橘咖啡','CITRUS   COFFEE']] as const)booth(scene,b,s,x,z,c,n,en)
 for(const [x,z,c] of [[-104,68,0x4db48b],[-117,72,0xffb434],[83,83,0xff8e77],[94,84,0x39bead]])parasol(b,s,x,z,c)
}
function torus(parent:T.Object3D,x:number,y:number,z:number,r:number,thick:number,col:number){
 return part(parent,new T.TorusGeometry(r,thick,7,64),col,[x,y,z],[1,1,1],[Math.PI/2,0,0])
}
export class Plaza{
 jets:T.Group
 particles:T.InstancedMesh
 centerpiece:T.Group
 on=false; flow=0
 constructor(public root:T.Group,b:Batch,s:Space){
  this.jets=group(root);this.centerpiece=group(root,0,2.12,0);root.position.set(0,0,74)
  b.shape('disc',0xbcbbac,0,.224,74,8.4,.38,8.4)
  b.shape('disc',0x4bbbd0,0,.446,74,8,.085,8,0,0,0,shine)
  torus(root,0,.449,0,4.08,.157,ivory)
  b.post(0xe3be6c,0,.876,74,.63,1.07)
  wash(b,0,74,16,0x52c9f3,.36);glow(b,0,2.26,74,6,0xffbd50,.88)
  glint(this.centerpiece,0,0,0,2.31)
  for(let j=0;j<8;j++){
   const a=j*tau/8;const g=glint(root,3.11*Math.sin(a),.672,3.11*Math.cos(a),.36,ivory);g.rotation.y=a
  }
  s.circle(0,74,4.21,1.82,'星泉')
  this.particles=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xc3f8ff,transparent:true,opacity:.83}),288)
  this.particles.frustumCulled=false
  this.jets.add(this.particles);this.jets.visible=false
 }
 update(t:number){
  this.centerpiece.rotation.y=t*.7;this.centerpiece.rotation.z=Math.sin(1.7*t)*.16
  this.centerpiece.position.y=2.44+.23*Math.sin(2.6*t)+this.flow
  this.flow=mix(this.flow,this.on?1:0,.16)
  this.jets.visible=this.flow>.02
  if(!this.jets.visible)return
  const m=new T.Matrix4()
  for(let j=0;j<16;j++){
   const a=j*tau/16
   const hm=1.72+.47*Math.cos(t*4+2*j)+(j%2)*.89
   for(let i=0;i<18;i++){
    const p=(i/18+t*.79)%1,r=3.61-p*2.38
    const h=.45+Math.sin(p*Math.PI)*hm*this.flow
    m.makeScale(.049,.124,.049);m.setPosition(r*Math.cos(a),h,r*Math.sin(a))
    this.particles.setMatrixAt(j*18+i,m)
   }
  }
  this.particles.instanceMatrix.needsUpdate=true
 }
}

export class Kitten{
 root=new T.Group();head=group(this.root,0,.57,.167);tail=group(this.root,0,.402,-.303)
 paws:T.Group[]=[];current:Point=[2.23,149.8];follow=false;trail:Point[]=[]
 constructor(scene:T.Group){
  scene.add(this.root)
  const m=this.root,h=this.head
  shadow(m,0,.011,0,1.19,1.16)
  part(m,'ball',0xee8a32,[0,.32,-.038],[.464,.48,.735])
  part(m,'ball',ivory,[0,.266,.086],[.41,.375,.56])
  part(h,'ball',0xff9d3e,[0,0,0],[.64,.53,.55])
  part(h,'ball',ivory,[0,-.083,.119],[.56,.35,.373])
  for(const i of [-1,1]){
   part(h,'cone',0xf89232,[i*.185,.21,-.03],[.242,.266,.183],[0,0,-i*.28])
   part(h,'cone',0xffb695,[i*.185,.21,.014],[.166,.18,.136],[0,0,-i*.28])
   part(h,'ball',0x463124,[i*.112,-.012,.256],[.052,.078,.042])
   part(h,'ball',0xffffff,[i*.11,.001,.274],[.015,.016,.014])
   part(h,'ball',0xf68a74,[i*.169,-.08,.245],[.079,.039,.023])
   part(h,'ball',0x0869a4,[i*.073,-.224,.172],[.167,.126,.125],[0,0,i*.26])
   for(const j of [-1,1]){
    const paw=group(m,i*.131,.224,j*.203)
    this.paws.push(paw)
    part(paw,'ball',0xed872f,[0,-.074,0],[.148,.255,.153])
    part(paw,'ball',ivory,[0,-.162,.029],[.15,.124,.194])
   }
  }
  for(const j of [-1,0,1])part(h,'ball',0xcf572a,[j*.061,.18,.183],[.043,.13,.038],[.52,0,0])
  part(h,'ball',0xe96b63,[0,-.065,.303],[.06,.04,.029])
  ribbon(h,[[-.043,-.095,.298],[0,-.113,.301],[.043,-.095,.298]],.008,0x3b2820)
  part(h,'ball',yellow,[0,-.22,.215],[.071,.069,.051])
  ribbon(this.tail,[[0,0,0],[.016,.092,-.14],[0,.36,-.21],[.06,.471,-.194]],.058,0xf8912a)
  part(this.tail,'ball',ivory,[.055,.464,-.195],[.127,.165,.127])
  this.root.scale.setScalar(1.18);this.root.position.set(2.23,.09,149.8)
 }
 update(t:number,dt:number,player:Point,space:Space){
  const a=this.current;let speed=0
  if(this.follow){
   if(!this.trail.length||dist(player,this.trail.at(-1)!)>.62)this.trail.push([...player])
   if(this.trail.length>24||dist(a,player)>22){
    this.current=space.safe([player[0]+1.21,player[1]],.21);this.trail=[]
   }else if(this.trail.length>2){
    const target=this.trail[0],d=dist(a,target)
    if(d<.24)this.trail.shift()
    else{
     speed=Math.min(16,4+dist(a,player)*1.9)
     const f=Math.min(1,dt*speed/d)
     this.current=space.move(a,(target[0]-a[0])*f,(target[1]-a[1])*f,.22)
    }
   }
  }
  const target=speed?this.trail[0]:player
  if(target&&dist(a,target)>.31){
   const yaw=Math.atan2(target[0]-a[0],target[1]-a[1])
   this.root.rotation.y+=angleDiff(this.root.rotation.y,yaw)*(1-Math.exp(-dt*9))
  }
  this.root.position.set(this.current[0],.086,this.current[1])
  this.head.rotation.z=Math.sin(t*1.85)*.124
  this.head.rotation.x=-.14+Math.cos(t*2.31)*.11;this.tail.rotation.z=Math.sin(t*4.2)*.47
  for(let i=0;i<4;i++)this.paws[i].rotation.x=speed?Math.sin(t*17)*(i===0||i===3?.53:-.53):0
 }
}
function duck(scene:T.Group,size:number,white=false){
 const root=group(scene);root.scale.setScalar(size)
 const c=white?0xfff9e6:yellow
 part(root,'ball',c,[0,.213,0],[.76,.49,1.2])
 part(root,'ball',c,[0,.59,.339],[.614,.589,.591])
 part(root,'ball',orange,[0,.543,.637],[.343,.139,.333])
 for(const i of [-1,1]){
  part(root,'ball',0x221e24,[i*.193,.652,.557],[.061,.088,.051])
  part(root,'ball',white?0xd6e4df:0xf69a2f,[i*.312,.234,0],[.218,.316,.72],[.192,0,0])
 }
 for(let i=1;i<=2;i++)part(root,new T.TorusGeometry(i*.423+.236,.014,4,32),paint(0xc1f5ff,-1),[0,.037,0],[1,1,1],[Math.PI/2,0,0],false)
 return root
}
export class Street{
 fountain?:Plaza
 cat?:Kitten
 ducks:T.Group[]=[]
 flock=0
 flockT=-100
 tokens:T.Group[]=[]
 course?:T.Group
 line:Point[]=[]
 constructor(public scene:T.Group,b:Batch,public space:Space,map:District,public city:City,garden:Garden){
  const s=space
  if(city==='bantian'){
   shops(scene,b,s)
   this.fountain=new Plaza(group(scene),b,s)
   this.cat=new Kitten(scene)
   for(const node of map.nodes){
    if(node.t.railway!=='subway_entrance'||node.pts[0][1]<-80)continue
    metro(scene,b,s,...node.pts[0],node.t.ref||'B')
   }
   wayfinding(scene,b,6.15,145.6,['星空广场   ↑','艺术中心   ←','雅宝水库   →'])
   wayfinding(scene,b,-20.5,87.8,['双子塔   ↑','雅宝站   ←','剧场   ←'])
   wayfinding(scene,b,7.8,38.2,['东座   →','←   西座','观景台   →'])
   wayfinding(scene,b,-123.8,107.6,['艺术中心   →','←  COCO Park'],1.32)
   wayfinding(scene,b,110,214,['雅宝水库   →','←   雅宝站'],Math.PI)
   wayfinding(scene,b,-37.1,77.2,['果茶铺  ←','←  雅宝站','东座   →'])
   bench(b,s,9.6,139,-Math.PI/2,true)
   for(let i of [-1,1]){
    for(let z of [111,172,201])bench(b,s,i*10.1,z,-i*Math.PI/2)
    for(let z=14;z<207;z+=21)if(Math.abs(z-77)>9)lamp(b,i*14.2,z,4.75)
    for(let j=0;j<4;j++)lamp(b,i*(29+18*j),88,4.61)
    for(let j=0;j<7;j++)lamp(b,i*(23+16*j),-59,5.1)
    for(let j=-1;j<9;j++)lamp(b,i*8.21-149,j*31+24,7.6,-i)
    for(let j=0;j<5;j++)lamp(b,i*(19+26*j),214,6.9,0)
    for(const j of [38,52,66])bench(b,s,j*i,77)
   }
   for(const [x,z] of [[-114,95],[-96,94],[-63,96],[-185,108],[149,311]])bench(b,s,x,z,0)
   // Flags and starting post for the short course.
   const course=this.course=group(scene),lane=new Batch(course);course.visible=false
   for(let i=0;i<4;i++){
    const x=-7.8,z=154-i*3.25
    lane.post(0x355056,x,1.724,z,.048,3.45)
    lane.shape('cube',i%2?0x00897c:0xfe8c37,x+.08,2.59,z,1.08,1.514,.061,0,.12,.08)
    lane.ball(yellow,x,3.514,z,.16)
    glint(course,x+.14,2.64,z+.067,.6,ivory)
   }
   for(let i=0;i<12;i++)for(let j=0;j<2;j++)lane.box((i+j)%2?0xededda:iron,-6.585+i*.467,.065,153.2+j*.47,.462,.013,.461,0,staticMat,false)
   lane.flush()
   for(const [x,z,k] of [[19,95,0],[-32,101,1],[-163,69,2],[99,65,1],[121,205,0]]){
    b.soft(0x192f44,x,1.571,z,2.216,3.139,.51)
    b.box(0xe7c7a4,x,3.179,z,2.51,.184,.618)
    const txt=['星空广场','风的回声','雅宝  10'][k]
    sign(scene,txt,[x,1.733,z+.267],1.981,2.32,['#ef7032','#116f88','#126553'][k],'#fff5cf',0,['STAR PLAZA','ART  HALL','METRO'][k])
    s.block(x,z,2.39,.61,3.2,'路牌')
   }
   for(const [x,z] of [[-161,304],[110,-67],[-137,-64],[-141,209],[165,210],[-274,-71]]){
    b.post(iron,x,2.44,z,.096,4.9)
    b.soft(0x303e4b,x,4.3,z,.571,1.58,.434)
    for(let k=0;k<3;k++)b.ball([0xe95649,0xdb9d4e,0x40db97][k],x,4.776-k*.454,z+.22,.301,.301,.14,k===2?ink:staticMat)
   }
   for(let i=0;i<6;i++){
    const x=4.84+i*.78
    b.post(0x4c635e,x,.47,203,.089,.94);b.post(0xf9cf59,x,.792,203,.093,.141)
   }
   for(const [x,z] of stars){
    const p=s.safe([x,z],.68)
    this.line.push(p)
    const token=group(scene,p[0],1.1,p[1])
    glint(token,0,0,0,.69,0xffbc1f)
    part(token,new T.TorusGeometry(.48,.023,6,32),paint(0xffdf6a,-1),[0,0,0])
    this.tokens.push(token)
   }
   for(const [x1,z1,x2,z2] of [[146,339,168,309],[168,309,176,274]]){
    s.block((x1+x2)/2,(z1+z2)/2,Math.hypot(x1-x2,z1-z2),.181,1.16,'栏杆',-Math.atan2(z2-z1,x2-x1))
   }
  }else if(city==='dubai'){
   for(const [x,z] of [[-42,96],[-61,102],[-86,86],[-114,106],[-145,118],[-110,63],[9,115]])garden.palm(x,z,7.6)
   wayfinding(scene,b,-42,91,['Burj Khalifa  ↑','Lake   →','←   Palm Walk'])
   for(const [x,z] of [[-39,87],[-117,108],[-144,124],[-3,116]])lamp(b,x,z)
   for(const [x,z] of [[-32,99],[-118,108],[-143,122]])bench(b,s,x,z)
  }
  if(city!=='custom')for(let i=0;i<5;i++)this.ducks.push(duck(scene,i?.987:1.53,i===0))
 }
 update(t:number,dt:number,player:Point,env:Weather){
  this.cat?.update(t,dt,player,this.space)
  this.fountain?.update(t)
  lampMat.color.set(0xfff1d7).lerp(new T.Color(0xffcd61),env.level)
  for(const [i,o] of this.tokens.entries()){
   o.rotation.y=t*1.7+i*.36;o.rotation.z=.22*Math.sin(t*2.3+i);o.position.y=1.12+.168*Math.sin(t*2.2+i*.6)
  }
  this.flock=mix(this.flock,t-this.flockT<18?1:0,1-Math.exp(-dt*1.04))
  for(let j=0;j<this.ducks.length;j++){
   const m=this.ducks[j],a=t*.336-j*.425
   const x=this.city==='dubai'?18+Math.sin(a)*4:193+Math.sin(a)*3.5
   const z=this.city==='dubai'?178+j*1.34:317+j*2.2
   const tx=this.city==='dubai'?13+j*1.8:181+j*1.7
   const tz=this.city==='dubai'?153:309+j*1.56
   m.position.set(mix(x,tx,this.flock)+Math.sin(a*3)*.7,.045+.036*Math.sin(a*8),mix(z,tz,this.flock)+Math.cos(a)*1.6)
   m.rotation.y=-1.7+Math.sin(a*.68)*.57;m.rotation.z=.09*Math.sin(a*4)
  }
 }
}
