import {Room} from './rooms'
import {type RoomName,roomInfo} from './rooms-layout'
import {sideBlocks} from './district'
import {portalBarriers} from './portico'
import {Court} from './court'
import {readyMaps} from './materials'
import {Street} from './street'
import {places,spawn} from './places'
import {plan} from './nav'
import {gardens} from './garden'
import {Doll,type Pose} from './doll'
import {ground} from './ground'
import * as T from 'three'
import { Weather } from './sky'
import { Batch,group,v } from './kit'
import {architecture} from './architecture'
import {makeSpace} from './space'
const canvas=document.querySelector('#world') as HTMLCanvasElement
const r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
r.setSize(innerWidth,innerHeight)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,innerWidth/innerHeight,.21,4300)
const url=new URLSearchParams(location.search)
const bt=!url.has('dubai'), map=await fetch('./data/'+(bt?'bantian':'dubai')+'.json').then(r=>r.json())
const sky=new Weather(scene,r,!bt);sky.set(Number(url.get('mode')||0),true)
const city=group(scene),b=new Batch(city),space=makeSpace(map,bt)
const portals=architecture(city,b,map,bt,sky);if(bt){portalBarriers(space);sideBlocks(space)}portals?.update(1.36)
const {roadList:roads,pool}=ground(city,b,map,bt,sky);const garden=gardens(city,b,space,map,bt,roads)
const area=bt?'bantian':'dubai'
const street=new Street(city,b,space,map,area,garden);street.update(3,.4,spawn[area],sky)
if(street.fountain)street.fountain.on=true
const court=bt?new Court(city,b):null
for(const tk of street.tokens)tk.visible=false
b.flush()
if(url.has('audit')){
 let pos=spawn[area]
 for(const o of places(area)){
  const route=plan(space,pos,o.at)
  console.log(o.id,space.hit(...o.at,.64),route.length)
  pos=o.at
 }
}
const point=url.get('c')?.split(',').map(Number)??(bt?[218,180,474,0,136,0]:[510,240,700,0,362,0])
camera.position.set(point[0],point[1],point[2]);camera.lookAt(point[3],point[4],point[5]);camera.fov=point[6]??53;camera.near=Math.max(.22,point[1]*.083);camera.updateProjectionMatrix()
sky.update(3,1,camera,v(point[0],0,point[2]))
const doll=new Doll(scene,Number(url.get("suit")||0))
doll.root.position.set(0,.089,153.8);doll.root.rotation.y=Number(url.get('angle')||0)
doll.pose(4.1,0,url.get('pose') as Pose,0)
const roomName=url.get('room') as RoomName
const room=roomInfo[roomName]?new Room(roomName,scene,sky):undefined
garden.grove.update(camera.position);await readyMaps();sky.bake(bt?[0,17,64]:[-45,20,94])
if(room){
 city.visible=roomName==='deck'||roomName==='studio'
 room.g.visible=true
 room.update(3,0,true,true)
 doll.root.visible=false
 camera.position.copy(room.position(point[0],point[1],point[2]))
 camera.lookAt(room.position(point[3],point[4],point[5]))
 sky.indoors=roomName!=='deck'
 sky.update(3,1,camera,room.position(0,1,0))
}
if(city.visible)pool.update(camera,3)
r.render(scene,camera)
console.log('frame',r.info.render.calls,r.info.render.triangles,space.solids.length)
document.body.dataset.ready='1'
