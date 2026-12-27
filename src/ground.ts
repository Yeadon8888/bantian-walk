import * as T from 'three'
import {type District,type Feature,type Point,outline,roadWidth,random} from './geo'
import {Batch,Surfaces,makeMesh,texture,ink,staticMat,tau} from './kit'
import {dist,interpolate,rect,ring,Space,mix} from './space'
import {common,type Weather} from './sky'

function tileSet(type:'stone'|'grass'|'road'|'deck'){
 const r=random(867)
 const tex=texture(512,512,(g,W,H)=>{
  g.fillStyle=type==='grass'?'#85b961':type==='stone'?'#929891':type==='deck'?'#7b4d32':'#4b5662'
  g.fillRect(0,0,W,H)
  if(type==='stone'||type==='deck'){
   const deck=type==='deck',w=deck?256:128,h=deck?32:64
   for(let j=0;j<512;j+=h){
    for(let i=-w;i<512;i+=w){
     let a=i+(Math.floor(j/h)%2)*w*.5
     const L=deck?60+r()*10:77+r()*6
     g.fillStyle=deck?'hsl(30 44% '+L+'%)':'hsl('+(35+r()*12)+' 9% '+L+'%)'
     g.fillRect(a+1,j+1,w-2,h-2)
     g.fillStyle='#ffffff66';g.fillRect(a+1,j+1,w-2,1)
     g.fillStyle='#232b341f';g.fillRect(a+1,j+h-2,w-2,1)
     if(deck)for(let k=0;k<8;k++){
      g.fillStyle='#6d342321';g.fillRect(a+1+r()*40,j+1+r()*(h-3),r()*194,r()*2+.3)
     }
    }
   }
  }else if(type==='grass'){
   for(let i=0;i<6200;i++){
    const x=r()*W,y=r()*H
    g.fillStyle=r()>.47?'#42895022':'#d2df6733';g.beginPath();g.ellipse(x,y,2+r()*14,1+r()*5,r()*3,0,tau);g.fill()
   }
  }
  const im=g.getImageData(0,0,W,H),pixels=im.data
  for(let i=0;i<pixels.length;i+=4){
   const t=(r()-.5)*(type==='stone'?14:type==='road'?26:22)
   pixels[i]+=t;pixels[i+1]+=t;pixels[i+2]+=t
  }
  g.putImageData(im,0,0)
 })
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.repeat.setScalar(type==='stone'?.143:type==='deck'?.248:.105)
 const m=new T.MeshLambertMaterial({map:tex,vertexColors:true,side:T.DoubleSide})
 return m
}
function waterMat(env:Weather){
 return new T.ShaderMaterial({uniforms:env.u,side:T.DoubleSide,vertexShader:`varying vec3 p;
 void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:common+`
 varying vec3 p;
 void main(){
  vec2 q=p.xz;
  vec3 v=normalize(cameraPosition-p);
  float a=value(q*.51+vec2(.2,-.3)*clockT)+value(q*vec2(.75,3.5)+.28*clockT)*.48;
  float b=value(q*vec2(1.,3.)*.54+clockT*.24);
  vec3 n=normalize(vec3((b-.5)*.229,1.,(a-.71)*.21));
  vec3 re=reflect(-v,n);
  vec3 base=mix(vec3(.027,.485,.526),vec3(.09,.692,.735),sat(.44*a+.52*b));
  vec3 c=mix(base,skyColor(re),.24+.55*pow(1.-sat(dot(v,n)),3.));
  c=mix(c,vec3(.025,.116,.211)+vec3(.061,.146,.233)*b,night);
  c+=vec3(1.,.837,.491)*pow(sat(dot(re,sunshine)),44.)*(1.-night);
  c+=vec3(.72,.96,1.)*smoothstep(1.19,1.405,a)*.64;
  c+=vec3(.96,.78,.43)*night*smoothstep(.61,.94,b)*smoothstep(.63,.92,value(vec2(q.x*.33,q.y*.07)));
  gl_FragColor=vec4(mix(c,haze,distanceFog(length(cameraPosition-p))),1.);
 }`})
}
function path(geom:Surfaces,a:Point,b:Point,width:number,y:number,c:number,cap=.01){
 const l=dist(a,b)
 if(l<.05)return
 geom.horizontal(rect((a[0]+b[0])*.5,(a[1]+b[1])*.5,l+cap,width,-Math.atan2(b[1]-a[1],b[0]-a[0])),y,c)
}
export function offset(a:Point,b:Point,d:number,t:number):Point{
 const [x,z]=interpolate(a,b,t),l=dist(a,b)||1
 return [x-(b[1]-a[1])*d/l,z+(b[0]-a[0])*d/l]
}
export function ground(scene:T.Group,b:Batch,map:District,bt:boolean,env:Weather){
 const grass=new Surfaces(),paving=new Surfaces(),roads=new Surfaces(),pool=new Surfaces(),varnish=new Surfaces(),deck=new Surfaces()
 grass.horizontal(rect(0,0,5200,5200),-.044,bt?0xcadec0:0xffe8bf)
 if(!bt)paving.horizontal(rect(0,0,2800,2800),-.04,0xffedcd)
 const light=0xf3f1e4
 const roadList:Feature[]=[]
 const tile=tileSet('stone')
 const grassTile=tileSet('grass')
 for(const f of map.ways){
  const t=f.t,pts=outline(f.pts)
  if(t.natural==='water'&&pts.length>=3){pool.horizontal(pts,.022,0xffffff);continue}
  if(pts.length>2){
   if(t.landuse==='residential'||t.landuse==='industrial'||t.landuse==='education'||t.landuse==='commercial') paving.horizontal(pts,-.029+(f.id%29)*.0002,t.landuse==='industrial'?0xcccbc7:0xe4e5df)
   if(t.natural==='wood'||t.leisure==='park'||t.landuse==='grass'||t.leisure==='garden')grass.horizontal(pts,-.005,0x77b090)
   if(t.leisure==='pitch'&&bt)paving.horizontal(pts,.001,0x7ec99c)
  }
  if(!t.highway)continue
  const width=roadWidth(t)
  if(width<.3)continue
  const car=width>=4&&!['pedestrian','footway','steps','path','cycleway'].includes(t.highway)
  const road=car?roads:paving
  if(car)roadList.push(f)
  const y=car?.045:.025
  for(let i=1;i<f.pts.length;i++){
   const a=f.pts[i-1],d=f.pts[i],l=dist(a,d)
   if(l<.1)continue
   if(car&&width>=6)path(paving,a,d,width+6,.014,0xe0e1de,1.4)
   path(road,a,d,width,y,car?0xffffff:0xf0eee3,.18)
   if(i>1&&l>1.2)road.horizontal(ring(a[0],a[1],width*.498,width*.498,10),y,0xffffff)
   if(!car||width<5||l<2.5)continue
   const edge=width*.5-.23
   for(const u of [-edge,edge]){
    const v=Math.min(.14,1.9/l)
    path(varnish,offset(a,d,u,v),offset(a,d,u,1-v),.125,.064,0xe7eae1)
   }
   if(t.oneway!=='yes'){
    path(varnish,a,d,.155,.064,0xf9b440,-.55)
   }
   if(l>6&&width>6){
    const marks=t.oneway==='yes'?[0]:width>11?[-width*.23,width*.23]:[]
    for(let j=2;j<l-3;j+=6.8)for(const u of marks)
     path(varnish,offset(a,d,u,j/l),offset(a,d,u,(j+3)/l),.144,.065,0xf5f2da)
   }
  }
 }
 for(const f of map.ways){
  if(!f.t.building||f.t.building==='train_station')continue
  const pts=f.pts
  if(pts.length<3)continue
  paving.horizontal(outline(pts),-.01,0xc1c8cc)
 }
 const cross=(x:number,z:number,l:number,turn=0)=>{
  for(let k=-l/2+.65;k<l/2;k+=.91){
   const dx=Math.cos(turn)*k,dz=-Math.sin(turn)*k
   varnish.horizontal(rect(x+dx,z+dz,.43,4.65,turn),.072,light)
  }
 }
 if(bt){
  paving.horizontal(rect(-4,69,277,279),.003,0xfefeff)
  paving.horizontal(rect(-165,106,23,213),.005,0xebe7dc)
  paving.horizontal(rect(-96,261,73,62),-.002,0xd4dcd8)
  paving.horizontal(rect(0,147,45,156),.012,0xfff5df)
  for(const xx of [-19,-15.7,15.7,19]){
   path(paving,[xx,17],[xx,216],.72,.023,0xaba796)
   path(varnish,[xx,17],[xx,216],.077,.029,0xfff6d0)
  }
  for(const [x,z,w,d] of [[-41,85,63,14],[33,84,49,14],[-104,105,65,12],[34,132,34,14],[23,11,6,31],[-23,11,6,31]]){
   paving.horizontal(rect(x,z,w,d),.019,0xe4dacc)
  }
  for(const [x,z,w,d] of [[-114,22,39,120],[113,18,28,125],[-67,-52,82,22],[67,-52,82,22],[-49,65,42,18],[50,64,47,19],[-39,131,19,60],[88,113,62,21],[41,176,25,58],[-87,200,77,18],[-5,-39,20,32]]){
   grass.horizontal(rect(x,z,w,d),.032,0xcce9af)
  }
  cross(-148,110,11.7,.017);cross(-149,8,11.4,.01);cross(-148,211,11.4,0)
  cross(2,223.5,8.4,Math.PI/2);cross(126,223,9,Math.PI/2);cross(-4,-81,14.5,Math.PI/2)
  // Pocket boardwalk set back from the actual Yabao shoreline.
  path(deck,[141,336],[163,306],11,.073,0xffffff)
  path(deck,[163,306],[171,274],11,.073,0xffffff)
  path(paving,[132,239],[168,290],5.5,.015,0xe4cba3)
  path(paving,[132,239],[123,224],5.5,.016,0xe4cba3)
  for(const [ax,az,bx,bz] of [[146,339,168,309],[168,309,176,274]]){
   for(let i=0;i<=12;i++)b.post(0x8e5636,mix(ax,bx,i/12),.59,mix(az,bz,i/12),.092,1.19)
   for(const y of [.51,1.1])b.line(0xba7751,[ax,az],[bx,bz],y,.16,.12,staticMat,true)
  }
  const pl=ring(0,74,10.8,10.8,60)
  paving.horizontal(pl,.043,0xb4c3bb)
  for(let i=0;i<60;i++){
   for(const r of [5.5,9.9,10.65]){
    const a=i*tau/60,c=a+tau/60
    path(varnish,[r*Math.cos(a),74+r*Math.sin(a)],[r*Math.cos(c),74+r*Math.sin(c)],.13,.055,0xffefba)
   }
  }
 }else{
  for(const f of map.ways)if(f.t.highway==='pedestrian'&&f.pts.length>=4&&dist(f.pts[0],f.pts.at(-1)!)<.05)paving.horizontal(outline(f.pts),.01,0xffefd8)
 }
 if(grass.pos.length)makeMesh(scene,grass.build(),grassTile,false)
 if(paving.pos.length)makeMesh(scene,paving.build(),tile,false)
 if(roads.pos.length)makeMesh(scene,roads.build(),tileSet('road'),false)
 if(deck.pos.length)makeMesh(scene,deck.build(),tileSet('deck'),false)
 if(varnish.pos.length)makeMesh(scene,varnish.build(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),false)
 if(pool.pos.length)makeMesh(scene,pool.build(),waterMat(env),false,false)
 return roadList
}
