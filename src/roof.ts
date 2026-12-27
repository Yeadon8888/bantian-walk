import * as T from 'three'
import {type Point,outline,random} from './geo'
import {Batch,staticMat,shine,bloom,tau} from './kit'
import {type Space} from './space'
import {type Bay,roofPlan} from './roof-plan'

const silver=0xd5dbd8,cap=0x87969e,trim=0x59656c,voidColor=0x26343a
const fanRim=new T.CylinderGeometry(.5,.5,1,18)
const fanGrill=new T.TorusGeometry(.5,.013,4,26)

/** Planar glass, tilted PV racks, planted terraces, vent housings and access rooms.
 * Dimensions and details are scenery, not a record of actual building services.
 */
function equipment(b:Batch,space:Space,base:number,bay:Bay,rich:boolean,seed:number){
 const {x,z,w,d,turn,part}=bay
 const c=Math.cos(turn),s=Math.sin(turn)
 const at=(a:number,q:number):Point=>[x+c*a+s*q,z+c*q-s*a]
 const box=(col:number,a:number,h:number,q:number,W:number,H:number,D:number,pitch=0,mat:T.Material=staticMat)=>{
  const [X,Z]=at(a,q)
  b.shape('cube',col,X,base+h,Z,W,H,D,pitch,turn,0,mat,false)
 }
 const high=part==='plant'?2.45+seed*1.65:part==='garden'?2.12:part==='vent'?1.89:1.14
 if(rich)space.block(x,z,w,d,base+high+.15,'屋顶设施',turn,base-.08)
 box(0x596771,0,.068,0,w+.21,.12,d+.21)
 box(0x9eaaaa,0,.175,0,w,.13,d)
 if(!rich){
  if(part==='plant'){
   box(0xafbab5,0,high*.5,0,w*.76,high,d*.82)
   box(silver,0,high+.038,0,w*.81,.18,d*.87)
  }else if(part==='garden')box(0x5b8656,0,.38,0,w*.9,.42,d*.87)
  else for(const a of [-1,0,1])box(part==='glass'?0x668b9a:0x405a72,a*w*.32,.38,0,w*.29,.34,d*.91)
  return
 }
 b.ao(x,z,w*1.81,d*2.1,base+.048,turn)
 if(part==='plant'){
  const wall=seed>.49?0xbbc2be:0x959fa1
  box(wall,0,high/2,0,w*.9,high,d*.89)
  box(trim,0,high-.225,0,w*.958,.22,d*.94)
  box(silver,0,high,0,w,.221,d)
  for(const sign of [-1,1]){
   box(trim,w*.11,high*.51,sign*d*.452,w*.49,high*.53,.067)
   for(let j=-3;j<=3;j++)box(cap,w*.11,high*(.51+j*.075),sign*(d*.452+.052),w*.48,.061,.112,.35)
   box(0x687882,-w*.293,1.27,sign*d*.452,1.026,2.1,.1)
   for(let k=-1;k<=1;k++)box(cap,w*.458*sign,high*.5,d*k*.31,.15,high,.19)
   box(cap,0,high+.144,sign*d*.46,w,.109,.119)
  }
  for(let j=-1;j<=1;j++){
   box(cap,j*w*.222,high+.157,0,w*.172,.14,d*.46)
   box(0x4e6168,j*w*.222,high+.235,0,w*.148,.064,d*.42)
  }
 }else if(part==='solar'||part==='glass'){
  const solar=part==='solar'
  const n=solar?3:2,dep=d*.871/n,pitch=solar?.191:.128
  for(let j=0;j<n;j++){
   const offset=(j-(n-1)*.5)*(dep+.072)
   const a=solar?pitch:(j===0?-pitch:pitch)
   const H=.532+.5*dep*Math.sin(pitch)
   box(0xa7b6b7,0,H,offset,w*.94,.114,dep,a)
   box(solar?0x243d61:0x558da7,0,H+.076,offset,w*.909,.06,dep*.91,a,shine)
   for(let i=-3;i<=3;i++)box(silver,i*w*.117,H+.115,offset,.049,.035,dep*.94,a)
   box(0xc6d4d5,0,H+.129,offset,w*.91,.03,.048)
   for(const i of [-1,1])box(trim,i*w*.38,.39,offset,.116,.52,dep*.46)
  }
 }else if(part==='vent'){
  const fans=w>8?3:2
  const size=Math.min(w*.826/fans,d*.784,3.18)
  for(let i=0;i<fans;i++){
   const u=(i-(fans-1)/2)*w*.94/fans
   const [X,Z]=at(u,0)
   box(trim,u,.783,0,size*1.054,1.121,size*1.029)
   box(silver,u,1.363,0,size*1.118,.182,size*1.077)
   for(const a of [-1,1]){
    for(let j=1;j<=4;j++)box(cap,u,.27+j*.207,a*size*.515,size,.074,.14,.33)
    box(silver,u+a*size*.51,.753,0,.115,1.047,size*1.06)
   }
   b.shape(fanRim,cap,X,base+1.56,Z,size,.31,size,0,0,0,staticMat,false)
   b.shape(fanRim,voidColor,X,base+1.712,Z,size*.9,.039,size*.9,0,0,0,bloom,false)
   for(let k=0;k<6;k++){
    const theta=k*tau/6+seed
    b.shape('cube',trim,X+Math.sin(theta)*size*.229,base+1.747,Z+Math.cos(theta)*size*.229,.139*size,.049,.371*size,.032,theta+.32,0,staticMat,false)
   }
   b.shape(fanGrill,cap,X,base+1.81,Z,size*.729,size*.729,size*.729,Math.PI/2,0,0,bloom,false)
   b.post(0x99a2a3,X,base+1.79,Z,.154*size,.131,staticMat,false)
  }
 }else{
  box(0x936e4c,0,.307,0,w*.948,.189,d*.93)
  for(const i of [-1,1]){
   box(0xddcdb8,0,.526,i*d*.308,w*.91,.52,d*.255)
   box(0x597940,0,.811,i*d*.308,w*.87,.07,d*.215)
   for(let k=-3;k<=3;k++){
    const [X,Z]=at(w*.128*k,i*d*.309)
    const height=.71+.27*Math.sin(seed+k*4+i)
    b.shape('pebble',[0x4d7533,0x38684b,0x80a045][(k+3)%3],X,base+1.13,Z,w*.15,height,d*.253,0,turn,0,bloom,false)
   }
  }
 }
}

export function roofDetails(b:Batch,space:Space,p:Point[],h:number,id:number,kind:number,rich:boolean){
 const source=random(id*23+7)
 const plan=roofPlan(p,id,kind,rich)
 if(rich&&(kind>3||h<=33)){
  const poly=outline(p)
  for(let i=0;i<poly.length;i++){
   const a=poly[i],v=poly[(i+1)%poly.length]
   b.line(0xb2babb,a,v,h+.36,.27,.69,staticMat,false)
   b.line(silver,a,v,h+.765,.38,.135,staticMat,false)
  }
 }
 for(const zone of plan)equipment(b,space,h,zone,rich,source())
}

export function towerPlant(b:Batch,space:Space,x:number,z:number,dir:number){
 const turn=.50,c=Math.cos(turn),s=Math.sin(turn)
 const at=(a:number,q:number):Point=>[x+c*a+s*q,z+c*q-s*a]
 const box=(col:number,a:number,h:number,q:number,w:number,d:number,l:number)=>{
  const [X,Z]=at(a,q)
  b.box(col,X,358.5+h,Z,w,d,l,turn,staticMat,false)
 }
 const base=358.5
 box(0x324249,0,.153,0,31,.3,26)
 box(0x99a4a1,0,.372,0,30.4,.18,25.4)
 for(const j of [-1,1]){
  for(const k of [-1,1]){
   const [X,Z]=at(8.54*j,7.91*k)
   equipment(b,space,base+.46,{x:X,z:Z,w:11.55,d:6.52,turn,part:j===dir?'vent':'solar'},true,.272)
  }
  box(0x637278,0,.96,j*3.99,28,.65,1.15)
  for(let k=-6;k<=6;k++)box(silver,k*2.19,.972,j*3.99,.154,.732,1.22)
  for(const q of [12.91,16.25,19.51]){
   box(trim,0,.106,j*q,22,.222,.172)
   for(let k=-5;k<=5;k++){
    const [X,Z]=at(k*2.2,j*q)
    b.post(silver,X,base+.592,Z,.045,1.134,staticMat,false)
   }
   box(0xe2e7e4,0,1.139,j*q,22,.069,.093)
  }
 }
 equipment(b,space,base+.46,{x,z,w:17.19,d:6.09,turn,part:'plant'},true,.92)
 for(const sign of [-1,1]){
  for(const height of [1.05,.9])box(silver,sign*15.71,height,0,.055,.055,23)
  for(let j=-5;j<=5;j++){
   const [X,Z]=at(15.71*sign,j*2.3)
   b.post(silver,X,base+.514,Z,.043,1.04,staticMat,false)
  }
 }
}
