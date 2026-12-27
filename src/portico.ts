import * as T from 'three'
import {Batch,group,makeMesh,part,sign,ink,shine,staticMat,tau,Surfaces,v} from './kit'
import {materialMap} from './materials'
import {Space,dist,mix} from './space'
import type {Point} from './geo'

const metal=new T.MeshStandardMaterial({metalness:.25,roughness:.29})
const canopyGlass=new T.MeshStandardMaterial({color:0x89b9c7,roughness:.066,metalness:.26,transparent:true,opacity:.33,depthWrite:false,side:T.DoubleSide})
const gold=0xd1aa70,satin=0xcacfca, bronze=0x875c3b,black=0x30383e
const light=new T.MeshBasicMaterial({color:0xffebac})
export interface Entrance {x:number;z:number;n:number;title:string;en:string;code:string}
export const portals:Entrance[]=[
 {x:-59.12,z:34.83,n:1,title:'星 河 双 子 塔　西 座',en:'GALAXY TWIN TOWERS    /    WEST',code:'W'},
 {x:59.06,z:33.3,n:1,title:'星 河 双 子 塔　东 座',en:'GALAXY TWIN TOWERS    /    EAST',code:'E'},
 {x:-79,z:111.58,n:-1,title:'星 河 文 化 艺 术 中 心',en:'GALAXY CULTURAL ARTS CENTER',code:'艺'}
]
export function portalBarriers(space:Space){
 for(const {x,z,n} of portals){
  space.block(x,z-n*1.55,20,3.32,5.4,'门厅')
  space.circle(x,z+n*.57,1.94,3.81,'旋转门')
  for(const d of [-1,1]){
   space.circle(x+d*9.57,z+n*4,.295,5.68,'门廊柱')
   space.block(x+d*6.7,z+n*4.3,1.4,.69,2.6,'导览牌')
   for(let j=0;j<3;j++)space.circle(x+d*(4+1.5*j),z+n*6.37,.17,.88,'路桩')
  }
 }
}
export class Porticos{
 doors:T.Group[]=[]
 constructor(city:T.Group,b:Batch){
  const g=group(city)
  for(const {x,z,n,title,en,code} of portals){
   const turn=n===1?0:Math.PI
   const Z=(d:number)=>z+n*d
   const bg=n===1?'#212e35':'#34232b'
   // Dark bronze spandrel and recessed bays, split into paired doors.
   b.box(0x1d2933,x,2.67,Z(-1.7),20.92,5.31,3.41)
   for(let j=-7;j<=7;j++){
    const u=x+j*1.368
    b.box(j%2?0x344856:0x3b525d,u,2.62,Z(.054),1.32,5.07,.09,0,metal)
    b.box(0x788284,u+.658,2.67,Z(.131),.086,5.13,.133,0,metal)
    b.box(0x212d34,u,3.46,Z(.124),1.42,.189,.1)
    b.box(0xcfc6ae,u,.32,Z(.164),1.35,.225,.079,0,metal)
    b.box(j%3===0?0xe2c285:0x7597a0,u,3.88,Z(.112),1.18,.061,.051)
    if(Math.abs(j)===2||Math.abs(j)===3){
     for(const dir of [-1,1]){
      b.post(gold,u+.44*dir,1.41,Z(.23),.033,1.24,shine)
      for(const y of [.89,1.93])b.box(gold,u+.44*dir,y,Z(.165),.049,.056,.163)
     }
     b.box(0xc3bea8,u,1.31,Z(.175),1.31,.087,.061,0,shine)
    }
   }
   b.shape('disc',0x807a71,x,.119,Z(.49),4.2,.112,4.2)
   b.shape('disc',0x5c6972,x,3.52,Z(.49),4.17,.246,4.17)
   b.shape('disc',0xe3b472,x,3.391,Z(.49),4.19,.043,4.19,0,0,0,light,false)
   const hub=group(g,x,0,Z(.497))
   this.doors.push(hub)
   part(hub,'tube',0xa8b6b8,[0,1.72,0],[.158,3.42,.158])
   for(let j=0;j<4;j++){
    const leaf=group(hub);leaf.rotation.y=j*Math.PI/2
    part(leaf,'cube',canopyGlass,[.957,1.758,0],[1.859,3.21,.046],[0,0,0],false)
    part(leaf,'cube',satin,[1.901,1.758,0],[.061,3.19,.083])
    for(const y of [.224,1.34,3.29])part(leaf,'cube',y===1.34?gold:satin,[.967,y,0],[1.869,.092,.072])
   }
   for(const d of [-1,1]){
    const X=x+d*9.57
    b.post(satin,X,2.815,Z(4),.266,5.53,metal)
    b.post(black,X,.249,Z(4),.286,.386,metal)
    for(let i=0;i<4;i++){
     b.post(0x606467,X,1.09+i*.98,Z(4),.272,.034)
    }
    b.bar(0x7c8587,[X,3.93,Z(4)],[X,5.11,Z(5.87)],.128)
    b.bar(0x7c8587,[X,3.93,Z(4)],[X-1.38*d,5.21,Z(3.99)],.128)
    b.box(0x252f36,x+d*6.7,1.41,Z(4.3),1.33,2.77,.354)
    b.box(0x948167,x+d*6.7,.35,Z(4.3),1.34,.49,.36)
    sign(g,code,[x+d*6.7,1.965,Z(4.489)],1.114,1.18,bg,'#e2bc87',turn)
    sign(g,n===1?'大堂入口':'剧场入口',[x+d*6.7,.996,Z(4.491)],1.247,.655,bg,'#f1e8d2',turn,'ENTRANCE')
    for(let j=0;j<3;j++){
     const u=x+d*(4+1.5*j)
     b.post(black,u,.479,Z(6.37),.117,.879)
     b.post(satin,u,.873,Z(6.37),.123,.124,metal)
     b.post(0xffe3b5,u,.731,Z(6.37),.125,.068,light)
     b.ao(u,Z(6.37),.78)
    }
   }
   b.box(0x373738,x,5.38,Z(2),24,.46,9.3)
   b.box(0xd6d3c9,x,5.66,Z(2),24.27,.137,9.4)
   b.box(0x827971,x,5.812,Z(2),23.31,.27,8.43)
   for(let j=-40;j<=40;j++)b.box(j%3?0xb27b52:0xbd8a62,x+j*.29,5.147,Z(2),.18,.144,9.22)
   for(let j=-5;j<=5;j++){
    b.box(0xffdaa8,x+j*2.03,5.059,Z(3.19),.128,.054,5.93,0,light,false)
    b.box(0x536269,x+j*2.08,5.675,Z(2),.111,.133,9.11)
   }
   b.box(0x232f34,x,5.491,Z(6.701),24.16,.943,.287)
   b.box(0xf4c783,x,5.027,Z(6.735),24.03,.063,.32,0,light,false)
   sign(g,title,[x,5.507,Z(6.875)],7.742,.907,bg,'#ffefcd',turn,en)
   b.ao(x,Z(1.74),33,16)
  }
 }
 update(t:number){
  this.doors.forEach((d,i)=>{d.rotation.y=t*.384+i*2.38})
 }
}

