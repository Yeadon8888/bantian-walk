import * as T from 'three'
import {type District,random,type Point} from './geo'
import {trafficLoops,DriverLine} from './lanes'
import {Copies,Detail,detailMaterial} from './detail'
import {tau,v,shade} from './kit'
import type {Weather} from './sky'

const body=-1,glass=0x1d3446,chrome=0xbdc6c7,dark=0x202a33,light=0xfaefff,red=0xe8322d
function car(tall:boolean,far=false){
 const c=new Detail()
 const rear=tall?-2.34:-2.248,top=tall?1.793:1.456,base=tall?1.05:.919
 c.loft(body,[
  [.175,.826,rear+.151,2.09,.33],[.281,.889,rear+.022,2.239,.29],
  [.58,.924,rear,2.293,.301],[.726,.924,rear,2.28,.31],
  [base,.881,rear+.096,1.371,.215],[base+.023,.854,rear+.16,1.118,.237]
 ],3)
 const start=tall?rear+.213:-1.796,end=tall?rear+.423:-1.209
 c.loft(glass,[
  [base-.096,.874,start,1.343,.194],
  [base+.03,.837,start+.05,1.226,.237],
  [top-.171,.765,end-.203,.61,.19],
  [top-.064,.675,end,.426,.197]
 ],3)
 c.loft(body,[
  [top-.086,.72,end-.148,.427,.19],
  [top-.028,.693,end-.099,.377,.186],[top,.605,end+.034,.268,.212]
 ],3)
 c.add('box',0x15232d,0,.222,2.081,1.624,.081,.286)
 c.add('box',chrome,0,.67,2.29,.983,.026,.025)
 c.add('box',dark,0,.348,2.245,1.244,.257,.08)
 c.add('box',dark,0,.253,rear+.022,1.323,.10,.16)
 c.add('box',0x57cb88,0,.455,2.286,.478,.159,.035)
 c.add('box',0x53bb77,0,.482,rear-.008,.477,.168,.031)
 for(const sign of [-1,1]){
  c.add('box',0x243343,.66*sign,.678,2.254,.47,.157,.095,0,.34*sign,-.055*sign)
  c.add('box',light,.652*sign,.681,2.273,.418,.102,.077,0,.36*sign,-.052*sign,1.46)
  c.add('box',red,.657*sign,.703,rear+.023,.435,.148,.057,0,-.251*sign,.059*sign,1.53)
  if(!far){
   c.bar(body,[.826*sign,base-.016,1.174],[.665*sign,top-.069,.34],.072)
   c.bar(body,[.835*sign,base,start+.054],[.649*sign,top-.072,end+.041],.14)
   c.bar(dark,[.874*sign,base-.061,-.314],[.684*sign,top-.059,-.421],.092,'box')
   c.add('box',chrome,.885*sign,base-.115,-.328,.037,.036,2.823)
   c.add('box',dark,.877*sign,.211,0,.059,.094,2.66)
   for(const z of [-1.009,-.01])c.add('box',chrome,.927*sign,base-.237,z,.054,.048,.187)
   c.add('rounded',body,.948*sign,base+.081,.841,.263,.119,.142,0,.165*sign)
   c.add('box',glass,.966*sign,base+.086,.779,.194,.075,.04,0,.171*sign)
   if(tall)c.bar(chrome,[.561*sign,top+.068,end+.072],[.561*sign,top+.068,.189],.047)
   for(const z of [-1.476,1.482]){
    c.add('post',dark,sign*.924,.36,z,.72,.048,.72,0,0,Math.PI/2)
   }
  }
 }
 c.add('box',red,0,.737,rear-.019,.946,.048,.027,0,0,0,.97)
 if(!far)for(let j=0;j<3;j++)c.add('box',chrome,0,.272+j*.065,2.293,1.13,.02,.019)
 return c.get()
}
function wheel(far=false){
 const c=new Detail()
 c.add('post',0x191b22,0,0,0,.68,.227,.68,0,0,Math.PI/2)
 if(!far){
  c.add('post',0x7c8a94,0,0,0,.474,.232,.474,0,0,Math.PI/2)
  c.add('post',0x27343e,0,0,0,.413,.25,.413,0,0,Math.PI/2)
  for(let i=0;i<4;i++)c.add('box',0xbec6cc,0,0,0,.267,.422,.053,Math.PI*i/4)
  c.add('post',0x657079,0,0,0,.095,.294,.095,0,0,Math.PI/2)
 }
 return c.get()
}
const colors=[0xf5f7ef,0x405162,0x1a3038,0x9abfd5,0xedeeee,0x454750,0x3a83ab,0xa5312c,0xdde4e5,0x32716b,0xc6cfd8,0xffecd9]

/** Scenery only. Both loops follow OSM lane geometry. No network traffic feeds. */
export class Traffic{
 routes
 drivers:DriverLine[]=[]
 layers:Copies[]=[]
 cars:{route:number;index:number;paint:number;tall:boolean}[]=[]
 constructor(map:District,scene:T.Group,sky:Weather){
  const routes=this.routes=trafficLoops(map)
  if(!routes.length)return
  const mat=detailMaterial(sky,true)
  const r=random(55210)
  const n=26
  for(let i=0;i<routes.length;i++){
   const offsets:number[]=[]
   for(let j=0;j<n;j++){
    offsets.push((j+r()*.628+.12)*routes[i].length/n)
    this.cars.push({route:i,index:j,paint:colors[Math.floor(r()*colors.length)],tall:r()>.683})
   }
   this.drivers.push(new DriverLine(routes[i],offsets,i?9.288:8.63))
  }
  for(const far of [false,true]){
   for(const high of [false,true])this.layers.push(new Copies(scene,car(high,far),mat,n*routes.length,'雅星路 · '+(high?'休旅车':'电车'),!far))
   this.layers.push(new Copies(scene,wheel(far),mat,n*routes.length*4,'车轮',false))
  }
  const contact=shade.clone();contact.opacity=.685;contact.color.set(0x0a1117)
  this.layers.push(new Copies(scene,new T.PlaneGeometry(3.77,7.31).rotateX(-Math.PI/2),contact,n*routes.length,'车底接触投影',false))
 }
 update(dt:number,point:T.Vector3,quality:number,player?:Point){
  this.drivers.forEach(d=>d.step(dt,player))
  this.layers.forEach(l=>l.reset())
  const base=new T.Matrix4(),turn=new T.Matrix4(),wp=new T.Matrix4()
  const offset=v()
  for(const o of this.cars){
   const meters=this.drivers[o.route].progress[o.index]
   const {x,z,yaw}=this.routes[o.route].get(meters)
   const d=Math.hypot(x-point.x,z-point.z,point.y)
   if(d>735||d<2.09)continue
   const far=d>(quality===0?62:122),off=far?3:0
   base.makeRotationY(yaw).setPosition(x,.066,z)
   this.layers[off+Number(o.tall)].add(base,o.paint)
   if(d<328)this.layers[6].add(wp.copy(base).setPosition(x,.074,z))
   if(d<338){
    turn.makeRotationX(meters/.34%tau)
    for(const sx of [-.896,.896])for(const sz of [-1.476,1.482]){
     wp.copy(turn).setPosition(offset.set(sx,.343,sz))
     this.layers[off+2].add(wp.premultiply(base))
    }
   }
  }
  this.layers.forEach(layer=>layer.update())
 }
}
