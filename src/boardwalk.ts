import * as T from 'three'
import {random} from './geo'
import {Batch,sign,tau,staticMat,shine,ink,bloom} from './kit'
import {dist,interpolate} from './space'
import {deckLevel as y,rails,landside,shore,bank} from './shore'
import {glow,wash} from './lighting'

const bronze=0x414850,steel=0xa8bdc0,oak=0xa36136
function buoy(b:Batch,x:number,z:number,turn:number){
 const u=Math.cos(turn),v=Math.sin(turn)
 const point=(a:number,r:number):[number,number,number]=>[x+u*a+.155*v, y+.65+r, z-v*a+.155*u]
 for(let k=0;k<32;k++){
  const a=tau*k/32,h=tau*(k+1.14)/32
  const color=(k+2)%8<4?0xf64b20:0xfff2d9
  b.bar(color,point(Math.cos(a)*.35,Math.sin(a)*.35),point(Math.cos(h)*.35,Math.sin(h)*.35),.159,'tube',staticMat)
  b.bar(0xe3c5a6,point(Math.cos(a)*.47,Math.sin(a)*.47),point(Math.cos(h)*.47,Math.sin(h)*.47),.018,'tube',staticMat,false)
 }
 for(const a of [.25,.75,1.25,1.75]){
  const c=Math.cos(a*Math.PI),s=Math.sin(a*Math.PI)
  b.bar(0xffeee1,point(c*.337,s*.337),point(c*.47,s*.47),.04,'tube')
 }
}
function marsh(b:Batch){
 const r=random(160412)
 for(let i=0;i<88;i++){
   const z=278+r()*68,x=shore(z)+.04+r()*.66
   const w=.43+r()*1.12
   b.shape('pebble',[0x726d65,0x998774,0x878375,0x51565b][i%4],x,-.016,z,w,.15+r()*.4,w*1.22,r()*.33,r()*3.5,.2,bloom,false)
 }
 for(let i=0;i<34;i++){
  const z=279+r()*66
  if(z>299&&z<316)continue
  const x=shore(z)+r()*.89
  for(let k=0;k<13;k++){
   const a=x+r()*.37,c=z+r()*.64
   const h=.34+.89*r()
   b.shape('leaf',r()<.5?0x809b32:0x4c7336,a,h*.4,c,.071,h,.029,r()-.5,r()*6,r()-.5,bloom,false)
   if(k%6)continue
   b.post(0x587638,a,h*.46,c,.011,h,bloom,false)
   b.post(0x97522d,a,h-.09,c,.027,.18,bloom,false)
  }
 }
 for(let i=0;i<18;i++){
  const z=279+r()*65
  if(z>302&&z<319)continue
  const x=shore(z)+r()*2.5+2
  for(let j=0;j<10;j++){
   const d=.19+r()*.45
   b.shape('tube',r()<.5?0x448044:0x778d35,x+r()*2,.05+r()*.028,z+r()*2,d,.014,d*.91,r()*.115,r()*6,.074,bloom,false)
  }
  for(let j=0;j<8;j++){
   const angle=tau*j/8
   b.shape('puff',j%2?0xffb5be:0xffd7cc,x+.09*Math.sin(angle),.139,z+.09*Math.cos(angle),.087,.18,.075,.74,angle,0,bloom,false)
  }
  b.shape('puff',0xf9c44a,x,.144,z,.103,.111,.103,0,0,0,bloom,false)
 }
}
export function promenade(scene:T.Group,b:Batch){
 let post=0
 for(let j=1;j<bank.length;j++){
  const a=rails[j-1],d=rails[j]
  const turn=-Math.atan2(d[1]-a[1],d[0]-a[0])
  const count=Math.max(2,Math.round(dist(a,d)/2.52))
  b.line(0x634234,bank[j-1],bank[j],-.005,.098,.293,staticMat,true)
  b.line(0x76492e,landside[j-1],landside[j],.071,.09,.154,staticMat,true)
  b.line(0x322e29,a,d,y+.068,.129,.119,staticMat,true)
  b.line(0x63371f,a,d,y+.964,.14,.063,staticMat,true)
  b.line(oak,a,d,y+1.012,.184,.066,staticMat,true)
  b.line(0xe3a471,a,d,y+1.048,.151,.009,staticMat,true)
  for(let level=1;level<=6;level++)b.line(steel,a,d,y+.12+.122*level,.016,.016,shine,false)
  for(let k=0;k<count+(j===bank.length-1?1:0);k++,post++){
    const [x,z]=interpolate(a,d,k/count)
    b.box(bronze,x,y+.51,z,.123,1.027,.119,turn)
    b.box(0x384048,x,y+.065,z,.24,.124,.228,turn)
    b.box(0x29353b,x,y+.905,z,.185,.068,.146,turn)
    b.ao(x,z,.8,.74,y+.005)
    if(post%3===1){
     b.box(bronze,x,y+1.067,z,.228,.055,.214,turn)
     b.box(0xffecb6,x,y+1.16,z,.189,.136,.18,turn,ink,false)
     b.box(0x2d3838,x,y+1.25,z,.236,.053,.22,turn)
     glow(b,x,y+1.16,z,1.59,0xffb657,.74)
     wash(b,x-.45,z,5.8,0xffb94d,.30,y+.017)
    }
    if(j===3&&k===2||j===5&&k===2)buoy(b,x,z,turn)
  }
 }
 for(const i of [0,bank.length-1])b.line(0x7a4829,bank[i],landside[i],.072,.104,.156,staticMat,true)
 // Engraved plaque facing the approach between the two lookouts.
 b.soft(bronze,170,1.10,285.2,.29,2.21,3.71)
 b.box(0xc79c63,169.84,1.12,285.2,.032,1.29,3.52)
 sign(scene,'雅 宝 水 库',[169.815,1.12,285.2],3.45,1.21,'#1f4847','#fff1d4',-Math.PI*.5,'YABAO  RESERVOIR')
 wash(b,169.48,285.2,6.7,0xffc07d,.28)
 marsh(b)
}
