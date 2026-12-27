import * as T from 'three'
import {Batch,ink,shine,sign,tau,staticMat} from './kit'
import {type Point,extent,random,outline} from './geo'
import {Space,dist,interpolate,ring} from './space'

const sandstone=0xd1c4b1,iron=0x39454a,silver=0xa9b3b7,bronze=0xb98c60
export function facadeDetails(b:Batch,points:Point[],h:number,kind:number,seed:number){
 const r=random(Math.round(seed*67854)),p=outline(points)
 const clockwise=p.reduce((q,a,i)=>q+a[0]*p[(i+1)%p.length][1]-a[1]*p[(i+1)%p.length][0],0)
 if(clockwise<0)p.reverse()
 for(let i=0;i<p.length;i++){
  const a=p[i],d=p[(i+1)%p.length],l=dist(a,d)
  if(l<1.49)continue
  const tangent=-Math.atan2(d[1]-a[1],d[0]-a[0])
  const ledge=(color:number,at:number,y:number,dx:number,dy:number,depth:number,inset:number,gloss=false)=>{
   const [x,z]=interpolate(a,d,at)
   b.box(color,x-inset*Math.sin(tangent),y,z-inset*Math.cos(tangent),dx,dy,depth,tangent,gloss?shine:staticMat,false)
  }
  ledge(silver,.5,h+.38,l,.73,.34,-.055)
  ledge(0xe4ede7,.5,h+.77,l+.03,.12,.458,-.055)
  if(kind===3){
   if(l<5.8)continue
   for(const f of [.085,.89]){
    ledge(r()<.6?0x82624e:sandstone,f,h*.5,1.117,h,.39,.06)
    ledge(iron,f-.037,h*.5,.27,h-.25,.32,.03)
   }
   const cols=Math.max(1,Math.floor(l/7.6))
   for(let k=0;k<cols;k++){
    const at=(k+.52)/cols,m=Math.min(4.46,l*.52)
    if(r()<.39){
     ledge(0x393d41,at,h*.5,m*.6,h,.29,.062)
     for(let j=4;j<h;j+=3.25)ledge(0x756149,at,j,m*.6,.389,.42,.067)
    }else{
     ledge(0x6b5444,at,h*.5,m*.97,h-.78,.142,.047)
     ledge(0x333b42,at,h*.5,m*.86,h-.76,.168,.118)
     for(let j=4;j<h-2;j+=3.25){
      ledge(j%16>12?0xc9b598:0xa58d78,at,j,m,.32,.96,.38)
      ledge(0x475057,at,j+.673,m*.967,.99,.123,.75,true)
      ledge(0x98948d,at,j+1.17,m,.085,.119,.76)
     }
     for(const side of [-1,1])ledge(0xc8b39d,at+.51*side*m/l,h*.5,.146,h,.826,.311)
    }
   }
   ledge(0x77665a,.5,h-1.14,l,.28,.93,.39)
   ledge(iron,.5,5.4,l,.92,.82,.22)
  }else{
   const n=Math.max(1,Math.round(l/1.83))
   for(let j=0;j<n;j++)ledge(j%4===0?iron:0x919b9f,(j+.5)/n,h*.493,j%4===0?.18:.082,h*.986,.249,.06,true)
   for(const y of [5.38,h*.5,h-2.38])ledge(0x56646a,.5,y,l,.579,.632,.12)
   for(const y of [4.93,h*.5-.41,h-1.96])ledge(0xe6e4df,.5,y,l,.046,.79,.23)
   for(let j=0;j<n;j+=3){
    ledge(0x4f595f,(j+.5)/n,2.49,.428,4.93,.625,.26)
   }
  }
 }
}
export function sideBlocks(s:Space){
 for(const d of [-1,1])s.block(d*115.7,4,18.7,73,11.67,'沿街商廊')
}
export function sidePlaza(scene:T.Group,b:Batch,fill:(p:Point[],h:number,kind:number,seed:number,base?:number)=>void){
 for(const side of [-1,1]){
  const x=side*115.7,z=4
  const outline=(w:number,h:number,r:number)=>{
   const p:Point[]=[]
   for(let i=0;i<4;i++)for(let j=0;j<=7;j++){
    const a=tau*(i+j/7)/4
    const signX=i===0||i===3?1:-1,signZ=i<2?1:-1
    p.push([x+(w*.5-r)*signX+Math.cos(a)*r,z+(h*.5-r)*signZ+Math.sin(a)*r])
   }
   return p
  }
  const wall=outline(18.45,72.69,5.91)
  fill(wall,11.1,2,6.88)
  for(const [u,h,y] of [[0,1.06,.53],[2.29,.434,5.09],[2.22,.496,10.81],[.11,.78,11.2]]){
   const p=outline(18.58+u,72.92+u,6.094)
   for(let i=0;i<p.length;i++){
    b.line(0xd1c8b9,p[i],p[(i+1)%p.length],y,u+.225,h,shine,true)
    b.line(0xc59162,p[i],p[(i+1)%p.length],y-h*.5-.105,u+.15,.123,staticMat,false)
   }
  }
  for(let j=-17;j<=17;j++){
   const u=z+j*1.784
   for(const sign of [1,-1]){
    const X=x+sign*9.24
    b.box(j%3===0?iron:0xc7b799,X,5.5,u,.38,10.85,j%3===0?.228:.125)
    if(j%3===0){
     b.post(0xb6bdb6,X+sign*1.69,2.6,u,.251,5.21)
     b.box(0xfff0cf,X+sign*1.157,4.781,u,.11,.065,5.28,0,ink,false)
    }
   }
  }
  for(let k=-2;k<3;k++){
   const u=z+12*k
   b.box(0x1b282e,x,11.68,u,7.55,1.18,9.21)
   for(let j=-3;j<=3;j++)b.box(0x65757c,x+j,12.341,u,.913,.159,9.18)
  }
  sign(scene,side===1?'星 河 里':'星 光 里',[x,5.392,42.979],8.169,1.498,'#2a2e31','#f8d9aa',0,'BANTIAN  /  GALLERIA')
  b.ao(x,z,33,96)
 }
}

