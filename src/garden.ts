import * as T from 'three'
import {type Point,type District,type Feature,random,roadWidth,extent} from './geo'
import {Batch,Surfaces,makeMesh,ink,staticMat,shine,bloom,tau,type V3} from './kit'
import {Space,dist,interpolate,inside,closest,rect,mix} from './space'
import {offset} from './ground'

const palettes=[
 [0x216954,0x268156,0x5fa744,0x8cbf46,0xb3d64d],
 [0x1d604b,0x277b54,0x429657,0x60b354,0x91cc63],
 [0x337a44,0x5f9a39,0x84b431,0xa3c843,0xcddc6a],
 [0x864461,0xc95481,0xeb7199,0xff9caa,0xffbec7],
 [0xb46b2b,0xe99833,0xffb236,0xffcb58,0xffdf86]
]
function frond(){
 const g=new T.BufferGeometry(),pos:number[]=[],c:number[]=[],ix:number[]=[]
 for(let i=0;i<13;i++){
  const t=i/12,y=Math.sin(Math.PI*t*.87)*.47-.44*t*t
  const scale=Math.sqrt(Math.sin(Math.PI*t))*.164
  for(let j=-1;j<=1;j++){
   pos.push(t,y-Math.abs(j)*scale*.51,j*scale)
   const l=j===0?1:.79
   c.push(l,l,l)
   if(i&&j>-1){const a=i*3+j+1;ix.push(a-4,a-1,a,a-4,a,a-3)}
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals()
 return g
}
const palmLeaf=frond()
const leafMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
export class Garden{
 rand=random(589210)
 taken:Point[]=[]
 constructor(public b:Batch,public s:Space){}
 palm(x:number,z:number,H=8){
  const {b,s,rand:r}=this
  if(s.hit(x,z,.78))return
  const y=H*(r()*.28+.84),angle=r()*tau
  this.taken.push([x,z]);s.circle(x,z,.26,y,'棕榈树')
  const dx=Math.cos(angle)*.32,dz=Math.sin(angle)*.32
  b.bar(0x815845,[x,0,z],[x+dx,y,z+dz],.47,'trunk')
  for(let j=1;j<=6;j++)b.post(0x88684d,x+dx*j/7,y*j/7,z+dz*j/7,.255-j*.008,.115)
  b.post(0x54722c,x+dx,y-.31,z+dz,.259,1.26)
  for(let j=0;j<15;j++){
   const k=j/14,t=angle+j*2.399,m=(2.75+r()*.77)*(1.05-k*.29)*(H/8)**.33
   const c=palettes[j%2][j<5?1:j<9?2:j<13?3:4]
   b.shape(palmLeaf,c,x+dx,y+k*.41,z+dz,m,m*(1+r()*.43),m,.05,t,(k-.43)*1.2,leafMat)
   if(j<4)b.shape('pebble',0xab812f,x+dx+.22*Math.cos(t),y-.17,z+dz+.21*Math.sin(t),.37,.45,.37)
  }
  b.ao(x,z,4)
 }
 tree(x:number,z:number,H=6,tone=-1,solid=true){
  const {b,rand:r,s}=this
  if(s.hit(x,z,.6))return
  if(solid)s.circle(x,z,H*.034,H,'行道树')
  this.taken.push([x,z])
  const h=H*(.9+r()*.23),p=palettes[tone<0?Math.floor(r()*3):tone],wide=h*(.34+.12*r())
  const off=r()*tau
  b.shape('trunk',0x70523b,x,h*.287,z,h*.065,h*.58,h*.062)
  b.post(0xd9dac8,x,.63,z,h*.034,.94)
  for(let j=0;j<6;j++){
   const a=off+j*2.4,k=r()*.21+.35
   const u=x+Math.cos(a)*wide*k,w=z+Math.sin(a)*wide*k
   const y=h*(.62+r()*.15)
   if(j<4)b.bar(0x644539,[x,h*.335,z],[u,y,w],h*.04,'trunk')
   const rad=wide*(.88+r()*.59)
   b.shape('pebble',p[1+(j%3)],u,y,w,rad,.84*rad,rad*1.05,.14*r(),a,0,bloom)
   if(j<4){
    const rad2=rad*.69
    b.shape('pebble',p[3+j%2],u+.11,y+rad*.254,w-.2,rad2,rad2*.82,rad2,.2,a,0,bloom)
   }
  }
  b.shape('pebble',p[3],x,h*.88,z,wide*1.42,wide*.88,wide*1.33,.25,off,.2,bloom)
  b.ao(x,z,wide*3.4,wide*3.4)
 }
 bed(x:number,z:number,w:number,d:number,flowers=false,solid=true){
  const {b,rand:r}=this
  if(solid)this.s.block(x,z,w,d,.7,'花坛')
  b.box(0xd3ccbc,x,.283,z,w,.56,d)
  b.box(0xe9e1cc,x,.521,z,w+.15,.095,d+.15)
  b.box(0x33743d,x,.605,z,w-.27,.16,d-.27)
  b.ao(x,z,w*1.78,d*1.76)
  const n=Math.max(1,Math.ceil(Math.max(w,d)/.96))
  for(let i=0;i<n;i++){
   const v=(i+.5)/n-.5
   const xx=x+(w>d?v*(w-.44):0),zz=z+(d>=w?v*(d-.44):0)
   const a=.71+r()*.46
   b.shape('pebble',palettes[i%2][1+i%3],xx,.78,zz,w>d?1.44:w-.21,a,d>=w?1.43:d-.21,0,r()*.14,0,bloom)
   if(flowers)for(let k=0;k<6;k++){
    const p=xx+(r()-.5)*.96,q=zz+(r()-.5)*.96
    b.shape('cluster',[0xf75673,0xff8f67,0xf7d844,0xfff5dc][(i%4+k%2)%4],p,.744+.41*a+r()*.21,q,.19,.17,.215,.31,r()*tau,.42,bloom)
   }
  }
 }
 border(x:number,z:number,n:number,k:number,step=10){
  for(let i=0;i<n;i++){
   const xx=x,zz=z+i*step
   this.b.box(0xbcb3a5,xx,.087,zz,2.44,.16,2.44);this.b.box(0x859f54,xx,.18,zz,2.18,.045,2.18)
   if(k===0)this.palm(xx,zz,7.2);else this.tree(xx,zz,k===1?6.9:5.3,k===1?-1:3)
  }
 }
}
function nearbyRoads(ways:Feature[]){
 const bins=new Map<string,[Point,Point,number][]>()
 const key=(x:number,z:number)=>Math.floor(x/45)+':'+Math.floor(z/45)
 for(const f of ways){
  const w=roadWidth(f.t)/2+1.3
  for(let i=0;i<f.pts.length-1;i++){
   const a=f.pts[i],b=f.pts[i+1]
   const area=extent([a,b])
   if(area.w+area.d>4200)continue
   for(let x=area.x0-w;x<area.x1+w+45;x+=45)for(let z=area.z0-w;z<area.z1+w+45;z+=45){
    const k=key(x,z);if(!bins.has(k))bins.set(k,[]);bins.get(k)!.push([a,b,w])
   }
  }
 }
 return (x:number,z:number)=>(bins.get(key(x,z))||[]).some(([a,b,w])=>dist([x,z],closest(x,z,a,b))<w)
}
export function gardens(scene:T.Group,b:Batch,s:Space,map:District,bt:boolean,roads:Feature[]){
 const garden=new Garden(b,s),r=garden.rand
 const onRoad=nearbyRoads(roads)
 if(bt){
  for(const dir of [-1,1]){
   garden.border(17.37*dir,99,10,0,11.8)
   garden.border(16.8*dir,14,5,1,10.5)
   for(const z of [99,129,158,188])garden.bed(11.93*dir,z,1.48,8.5,true)
   for(const z of [108,134,161,194])garden.bed(26*dir,z,1.75,13.2)
   garden.bed(50*dir,59,36,1.85,true)
   garden.bed(50*dir,72.8,36,1.85,true)
   for(let i=0;i<4;i++)garden.tree(dir*(34+i*10),66,6.4,i===2?3:i%3)
   for(let i=0;i<6;i++)garden.tree(dir*(37+i*10.5),-49,7.8,i===4?4:-1)
   for(let j=0;j<3;j++)garden.tree(dir*108,14+j*17,8.8,j===1?4:-1)
   for(let j=0;j<4;j++){
    garden.bed(dir*(32+j*18),46,9,1.7,true)
    garden.palm(dir*(36+j*17.5),49,8.6)
   }
  }
  for(const i of [-166,-136]){
   for(let j=0;j<22;j++){
    const z=-60+j*13.6
    if((z>94&&z<121)||(z>-3&&z<15)||s.hit(i,z,1))continue
    garden.tree(i,z,6.5,j%7===1?3:-1)
   }
  }
  garden.border(-37,106,6,2,10)
  garden.border(39,121,8,1,11)
  for(const z of [92,-31])for(let x=-124;x<130;x+=13)if(Math.abs(x)>27&&!s.hit(x,z,1.3))garden.tree(x,z,7.7,x>80?4:-1)
  for(let x=-127;x<=103;x+=12)if(Math.abs(x)>15&&Math.abs(x+84)>7)garden.palm(x,208,7.6)
  for(let i=0;i<=4;i++)garden.tree(-116+i*13.5,198,6,i%2===0?3:0)
  for(const [x,z] of [[-118,72],[-112,123],[-201,91],[-173,126],[138,256],[151,309],[147,318],[182,263],[161,278],[169,266],[-96,218],[-177,59]]){
   garden.tree(x,z,6.1,r()<.5?4:2)
  }
  for(let i=0;i<24;i++){
   const z=277+r()*72,x=132+(345-z)*.33-r()*14
   if(!onRoad(x,z)&&dist([x,z],[162,307])>9&&dist([x,z],[152,322])>8)
    garden.tree(x,z,4.3+r()*3.5,i%8===0?3:-1)
  }
 }else{
  for(const f of roads){
   if(roadWidth(f.t)<6)continue
   for(let i=0;i<f.pts.length-1;i++){
    const a=f.pts[i],c=f.pts[i+1],l=dist(a,c)
    if(l<17)continue
    for(let t=8;t<l;t+=23){
     const [x,z]=offset(a,c,roadWidth(f.t)/2+2.6,t/l)
     if(Math.hypot(x,z)<290&&!onRoad(x,z)&&!s.hit(x,z,1)&&r()>.34)garden.palm(x,z,6)
    }
   }
  }
 }
 // The perimeter is visual scenery, not a survey of individual trees.
 const far=new Batch(scene,420)
 const [xmin,zmin,xmax,zmax]=map.bounds
 const farTree=(x:number,z:number,scale:number,road=true)=>{
  if(x<xmin||z<zmin||x>xmax||z>zmax||s.hit(x,z,.76)||road&&onRoad(x,z))return
  const h=scale*(.73+r()*.52),w=h*(.63+r()*.41)
  far.shape('leaf',0x685343,x,h*.29,z,h*.116,h*.84,h*.11,0,0,0,bloom,false)
  const j=r()
  const pal=!bt?1:j<.25?2:r()>.6?0:1
  far.shape('cluster',palettes[pal][1+Math.floor(r()*3)],x,h*.71,z,w,h*.84,w*.93,.35,r()*tau,0,bloom,false)
  if(Math.abs(x)<540&&Math.abs(z)<470){
   far.shape('cluster',palettes[pal][2],x+w*.25,h*.72,z-w*.15,w*.81,h*.72,w*.8,.25,r()*tau,.2,bloom,false)
   if(Math.abs(x)<380&&Math.abs(z)<335)s.circle(x,z,.17,h,'行道树')
  }
  far.ao(x,z,w*1.52,w*1.62)
 }
 for(const f of roads){
  const w=roadWidth(f.t)
  if(w<5.3)continue
  for(let i=0;i<f.pts.length-1;i++){
   const a=f.pts[i],c=f.pts[i+1],l=dist(a,c)
   if(l>4000)continue
   for(let u=5;u<l-4;u+=bt?11.8:19.3)for(const side of [1,-1]){
    const [x,z]=offset(a,c,side*(w/2+2.35),u/l)
    if(bt?x>-185&&x<125&&z<246&&z>-56:Math.hypot(x,z)<245)continue
    if(!onRoad(x,z))farTree(x,z,6+r()*2.8,false)
   }
  }
 }
 for(let i=0;i<(bt?5900:800);i++){
  const x=mix(xmin,xmax,r()),z=mix(zmin,zmax,r())
  if(bt?x>-191&&x<141&&z<320&&z>-98:Math.hypot(x,z)<140)continue
  const thicket=bt&&(x>414||x<-472||z>385||z<-420)
  if(!thicket&&r()<.44)continue
  farTree(x,z,(thicket?12:5)+r()*(thicket?12:5))
 }
 if(bt)for(let i=0;i<1000;i++){
  const x=144+r()*557,z=190+r()*338
  if(x<185&&z<350)continue
  farTree(x,z,4+r()*9)
 }
 far.flush()
 return garden
}
