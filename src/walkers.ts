import {inDeck,deckLevel} from './shore'
import * as T from 'three'
import {Detail,Copies,detailMaterial} from './detail'
import {type Point,random} from './geo'
import type {Weather} from './sky'
import {shade,v} from './kit'
import {gait,stroll} from './gait'
import {Space,dist} from './space'

const skin=0xf3bc91,hair=0x322934,dye=-1
const shirts=[0xffe8b8,0xf2f5eb,0x60c7b8,0xd4513f,0xe9b948,0x477c9d,0x82abc7,0xbc7892]
const denim=[0x334863,0x313b4e,0x31313d,0x8f7364,0x455a74]
const pavements=[
// Boardwalk and plaza paths are always checked against built collision volumes.
 [-4.1,89,-4.1,177],[3.51,91,3.51,142],[-1.94,175,-1.94,207],
 [12.81,92,12.81,154],[-13.49,107,-13.49,198],[3.6,177,3.6,207],
 [-35,82,-8,82],[7,83,54,83],[-111,102,-85,102],[-74,87,-19,87],
 [22,51,72,51],[-79,55,-34,55],[-21,7,-21,49],[2,54,2,12],[-2,3,-2,52],
 [28,79,86,79],[86,87,108,87],[-179,121,-165,121],[-208,121,-193,121],
 [-142,33,-142,104],[-139,126,-139,199],[-159,114,-159,182],
 [-125,179,-125,121],[-127,103,-127,74],[42,136,19,136],[56,144,91,144],
 [104,136,104,107],[64.96,99,64.96,111],[60,115,49,115],[70,115,82,115],
 [-21,185,-21,159],[-104,194,-31,194],[39,209,94,209],[126,175,126,119],
 [176.6,280,172.5,302],[168.1,319,154.6,337],[-62,42,-82,42],[-123,66,-88,66],
 [1.61,65,27,65],[-124,80,-88,80],[-183,112,-162,112],[123,50,123,106]
]
function traveler(variant:number){
 const d=new Detail(),formal=variant===0,ponytail=variant===1,cap=variant===2
 const hairDye=ponytail?0x512c22:hair
 d.loft(dye,[[-.034,.174,-.119,.131,.069],[.061,.179,-.139,.142,.071],
   [.18,.151,-.125,.128,.07],[.367,.187,-.124,.153,.085],[.465,.198,-.106,.111,.081],[.501,.111,-.081,.097,.05]],3)
 d.add('post',skin,0,.527,.013,.128,.157,.12)
 d.add('ball',skin,0,.687,.023,.283,.348,.266)
 d.add('ball',hairDye,0,.737,-.018,.309,.324,.273)
 d.add('ball',hairDye,-.051,.804,.079,.221,.113,.147,0,.156,-.226)
 d.add('ball',hairDye,.084,.794,.062,.16,.118,.142,0,-.1,-.46)
 for(const side of [-1,1]){
  d.add('ball',skin,.138*side,.674,.016,.047,.065,.052)
  d.add('ball',0x2d2426,.052*side,.681,.145,.023,.034,.021)
  d.add('ball',0xff9c74,.078*side,.64,.121,.047,.018,.022)
  d.add('ball',hairDye,.121*side,.729,.042,.052,.138,.106,-.14)
  if(ponytail)d.add('ball',0xffcd5b,.141*side,.641,.031,.026,.049,.031)
  if(formal){
   d.add('box',0xf9f7e6,.067*side,.458,.107,.102,.069,.053,0,-.18*side,-.47*side)
   d.bar(0x395568,[side*.098,.493,.091],[.008,.275,.163],.016,'box')
  }else{
   d.add('ball',0x313f51,.13*side,.36,-.006,.063,.317,.299,.09)
   d.add('ball',dye,.13*side,.366,-.002,.063,.289,.258,.09)
  }
 }
 d.add('ball',0x8f4f3b,0,.612,.145,.066,.014,.013)
 d.add('ball',0xe8ab83,0,.647,.154,.031,.042,.034)
 if(ponytail){
  d.add('ball',hairDye,0,.763,-.154,.178,.18,.171)
  d.add('ball',hairDye,0,.648,-.201,.129,.307,.145,.503)
  d.add('post',dye,0,.72,-.176,.152,.043,.158,.44)
 }
 if(cap){
  d.add('cap',dye,0,.784,.012,.352,.31,.34)
  d.add('ball',dye,0,.786,.142,.34,.027,.237)
  d.add('box',0xffedbe,0,.842,.173,.079,.044,.031)
 }
 if(formal){
  d.add('box',0x294a64,0,.242,.164,.084,.121,.021)
  d.add('box',0xffffff,0,.253,.176,.069,.076,.009)
  d.add('box',0x1b9289,0,.28,.185,.063,.023,.004)
 }else{
  d.add('rounded',cap?0xa45c34:0x23435c,0,.256,-.182,.302,.398,.191)
  d.add('rounded',cap?0xdfa24a:0x376781,0,.202,-.262,.248,.176,.108)
  d.add('box',0xfdf6df,0,.324,-.28,.061,.064,.028)
 }
 return d.get()
}
function limbs(){
 const arm=new Detail(),thigh=new Detail(),shin=new Detail(),foot=new Detail()
 arm.add('ball',dye,0,-.065,0,.145,.194,.153)
 arm.add('taper',dye,0,-.146,.006,.135,.173,.14,0,0,Math.PI)
 arm.add('pipe',skin,0,-.263,.012,.107,.158,.108,-.167)
 arm.add('ball',skin,0,-.334,.026,.12,.14,.121)
 arm.add('taper',skin,0,-.456,.059,.112,.24,.111,-.293,0,Math.PI)
 arm.add('ball',skin,0,-.61,.106,.092,.154,.106,-.224)
 thigh.add('taper',dye,0,-.183,0,.172,.47,.183,0,0,Math.PI)
 thigh.add('ball',dye,0,-.416,0,.138,.16,.152)
 shin.add('taper',dye,0,-.186,0,.149,.418,.157,0,0,Math.PI)
 shin.add('post',0xeadfc9,0,-.402,0,.111,.073,.121)
 foot.add('rounded',0xede5d0,0,-.064,.036,.142,.047,.256)
 foot.add('rounded',dye,0,-.015,.035,.14,.096,.246)
 foot.add('box',0xe7e4cb,0,.034,.078,.096,.021,.084,.273)
 return [arm,thigh,shin,foot].map(d=>d.get())
}
type Walker={a:Point;b:Point;style:number;shirt:number;trousers:number;shoes:number;shift:number;pace:number;scale:number}

export class Walkers{
 people:Walker[]=[]
 parts:Copies[]=[]
 constructor(space:Space,scene:T.Group,sky:Weather){
  const rand=random(5783)
  for(const [x,z,u,r] of pavements){
   const a:Point=[x,z],b:Point=[u,r]
   if(!space.clear(a,b,.36))continue
   const style=Math.floor(rand()*3)
   const scale=.93+.131*rand()
   this.people.push({a,b,style,scale,shift:rand()*dist(a,b)*1.8,pace:(.94+rand()*.36)*scale,shirt:shirts[Math.floor(rand()*shirts.length)],
    trousers:denim[Math.floor(rand()*denim.length)],shoes:rand()<.5?0x132531:0xe0e7ea})
  }
  const mat=detailMaterial(sky),n=this.people.length
  for(let i=0;i<3;i++)this.parts.push(new Copies(scene,traveler(i),mat,n,'行人'))
  for(const model of limbs())this.parts.push(new Copies(scene,model,mat,2*n,'行走'))
  const sh=shade.clone();sh.opacity=.58
  this.parts.push(new Copies(scene,new T.PlaneGeometry(.99,1.21).rotateX(-Math.PI/2),sh,n,'脚下投影',false))
 }
 update(t:number,eye:T.Vector3){
  for(const part of this.parts)part.reset()
  const base=new T.Matrix4(),part=new T.Matrix4(),s=v()
  const draw=(id:number,x:number,y:number,z:number,pitch:number,color:number)=>{
   part.makeRotationX(pitch).setPosition(x,y,z)
   this.parts[id].add(part.premultiply(base),color)
  }
  for(const w of this.people){
   const {x,z,yaw,steps,weight}=stroll(w.a,w.b,t+w.shift,w.pace)
   const dist2=(eye.x-x)**2+(eye.z-z)**2+eye.y**2
   if(dist2>175*175||dist2<3.11)continue
   base.makeRotationY(yaw).scale(s.setScalar(w.scale)).setPosition(x,inDeck(x,z)?deckLevel+.017:.052,z)
   draw(7,0,.045,0,0,0xffffff)
   for(const side of [-1,1]){
    const {hip,thigh,kneeZ,kneeY,ankle,along,shin,shoe}=gait(steps/w.scale,side,weight)
    if(side<0)draw(w.style,0,hip,0,.023+.022*weight,w.shirt)
    const a=.095*side
    draw(3,.201*side,hip+.431,.008,along*.975-.033,w.shirt)
    draw(4,a,hip,0,thigh,w.trousers)
    draw(5,a,kneeY,kneeZ,shin,w.trousers)
    draw(6,a,ankle,along,shoe,w.shoes)
   }
  }
  for(const part of this.parts)part.update()
 }
}
