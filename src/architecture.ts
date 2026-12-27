import {sidePlaza,facadeDetails} from './district'
import {Porticos} from './portico'
import * as T from 'three'
import {type Point,type District,extent,outline,random,building,twinIds} from './geo'
import {Batch,makeMesh,Surfaces,tau,ink,shine,staticMat,v,type V3,sign} from './kit'
import {clamp,dist,hallEdge,mix,theatre,angleDiff} from './space'
import {common,type Weather} from './sky'

const surfaceCode=common+`
uniform samplerCube cityView;
varying vec3 wn;
varying vec3 wp;
varying vec2 st;
varying vec3 info;

vec3 city(vec3 refl,float seed){
 float hz=clamp(refl.y*.68+.31,0.,1.);
 vec3 c=mix(vec3(.112,.253,.354),vec3(.545,.8,.976),hz)+.075;
 float angle=atan(refl.x,refl.z)*3.;
 float tower=floor(angle*4.+seed);
 float size=hash(vec2(tower,11.))*.64-.21;
 float fence=smoothstep(-.009,.009,size-refl.y);
 float blob=value(vec2(angle*1.7,refl.y*11.));
 c+=smoothstep(.25,.73,blob)*.15;
 c=mix(c,mix(vec3(.21,.343,.453),vec3(.48,.58,.691),hash(vec2(tower,1.5)))*(.81+.34*blob),fence*.62);
 c+=vec3(1.,.95,.777)*pow(sat(dot(refl,sunshine)),21.)*.89;
 c+=dusk*vec3(.41,.084,-.058)*sat(.94-abs(refl.y));
 vec3 image=skyColor(refl);
 float above=smoothstep(-.18,.28,refl.y);
 return mix(c*vec3(.83,.918,.934),image,above*.89);
}
void main(){
 float kind=info.x;
 bool twin=kind<1.5;
 bool office=kind<2.5;
 bool retail=kind>4.5;
 float seed=info.y;float H=info.z;
 vec3 N=normalize(wn); vec3 V=normalize(cameraPosition-wp);
 float distanceToCam=length(cameraPosition-wp);
 vec3 R=reflect(-V,N);
 float fres=pow(1.-abs(dot(N,V)),3.);
 float sun=max(0.,dot(N,sunshine));
 float gi=pow(sat(wp.y/(H+.01)),.48);
 float light=.76+.205*gi+.26*sun;
 float y=wp.y;
 float floorHt=office?4.1:3.25;
 vec2 lattice=vec2(st.x/(twin?1.67:office?1.72:3.3),st.y/floorHt);
 float wave=0.;
 if(twin){
  float p=st.x/176.*6.283185;
  wave=sin(2.*p+5.9*y/369.+seed*.14);
  lattice.y=(y-10.6)/4.73;
 }
 vec2 fp=fract(lattice);vec2 mid=abs(fp-.5);
 float row=floor(lattice.y);
 float h=hash(vec2(floor(lattice.x)+seed,row));
 float unit=hash(vec2(floor(lattice.x/2.),row+seed));
 float activeRoom=smoothstep(.49,.76,unit);
 float dots=1.-smoothstep(.23,.58,fwidth(lattice.x)+.42*fwidth(lattice.y));
 vec3 glaze=city(R,seed);
 // Glass panes differ by a few milliradians along the mullions.
 vec3 dRefl=normalize(vec3(R.x,R.y+(wp.y-15.)*.0037,R.z)+vec3(.008*(h-.5),.007*(unit-.5),.0));
 vec4 probe=textureCube(cityView,dRefl,clamp(log2(max(distanceToCam,12.)*.0075),.0,1.45));
 vec3 viewed=sRGBTransferOETF(probe).rgb;
 float probeMix=step(.005,probe.r+probe.g+probe.b);
 viewed*=.96+.03*h;
 glaze=mix(glaze,viewed,probeMix*(twin?.82:.69));
 vec3 color;
 if(office){
  vec3 tint=mix(vec3(.215,.424,.497),vec3(.445,.548,.637),hash(vec2(seed,1.)));
  if(H<100.) tint=mix(tint,vec3(.399,.431,.434),.53);
  if(twin) tint=vec3(.523,.617,.688);
  color=glaze*(tint+.27);
  if(twin) color=mix(color,vec3(.016,.064,.097),.259);
  color= mix(color,vec3(.03,.105,.23)+glaze*.137,night);
  float drapes=step(.81,h)*step(.45,fp.y)+step(.82,unit)*.44;
  color+=(h-.55)*.082*dots+drapes*vec3(.079,.074,.066)*dots;
  float vert=min(fp.x,1.-fp.x);
  float slit=1.-smoothstep(.013,.027+fwidth(lattice.x)*.52,vert);
  float ceiling=smoothstep(.44,.9,fp.y)*step(.05,unit);
  color*=1.-ceiling*dots*.145;
  color*=.985-.156*step(.97,fp.y)*dots;
  color+=step(.968,fp.y)*vec3(.44,.38,.26)*dots*night;
  vec3 warm=mix(vec3(1.,.603,.263),vec3(.991,.968,.802),h);
  color=mix(color,warm,(.08+night*.78)*activeRoom*(.49+.51*dots)*step(.08,fp.y));
  float spandrel=1.-smoothstep(.08,.125,fp.y);
  color*=1.-spandrel*.36;
  color*=1.-slit*dots*.61;
  color+=.025*step(.972,fp.x)*dots;
  color=mix(color,glaze*tint*.86,dots*.08*(1.-night));
  color=mix(color,skyColor(R),.14*fres);
  if(twin){
   float a=.116+.093*(1.+wave);
   float band=1.-smoothstep(a-.014,a+.014,fp.y);
   vec3 rim=mix(vec3(.92,.947,.982),vec3(.329,.397,.453),smoothstep(.011,a,fp.y));
   rim+=.2*pow(sat(dot(R,sunshine)),7.);
   rim=mix(rim,vec3(.13,.23,.434)+vec3(.97,.72,.415)*smoothstep(.55,.89,wave)*.72,night);
   color=mix(color,rim,band*.94);
   color+=vec3(.16,.18,.19)*smoothstep(.962,.995,fp.y);
   color+=vec3(1.,.875,.628)*smoothstep(.975,1.,fp.y)*night*.6;
   if(y<9.9)color=mix(color*.67,vec3(.97,.788,.527),night*.33);
   color*=1.-.49*step(.947,fract((y-2.)/77.))*step(16.,y);
   color*=1.-.22*smoothstep(.73,.98,fp.y)*dots;
   color+=pow(sat(dot(R,sunshine)),50.)*vec3(.69,.673,.49)*(1.-night);
   color+=vec3(1.,.732,.495)*.26*pow(sat(dot(R,sunshine)),8.)*dusk;
  }else{
   float metal=step(.931,fp.y)*step(.43,fract(seed*8.22));
   color=mix(color,mix(vec3(.68,.747,.788),vec3(.07,.109,.199),night),metal*.84);
  }
 }else{
  vec3 walls=mix(vec3(.644,.581,.516),vec3(.876,.844,.791),hash(vec2(seed,.2)));
  if(kind<3.5)walls=mix(walls,vec3(.476,.324,.249),step(.69,fract((lattice.x+.22)*.295))*.95);
  if(kind>3.5)walls=mix(walls,vec3(.879,.687,.596),hash(vec2(seed,.62))*.51);
  if(retail)walls=vec3(.70,.718,.71);
  color=walls*light*mix(1.,.32,night);
  float glass=step(mid.x,retail?.472:.35)*step(mid.y,retail?.37:.31)*step(y,H-.76);
  vec3 wnd=mix(glaze*.63+vec3(.084,.063,.016),vec3(.053,.134,.215),night);
  wnd=mix(wnd,mix(vec3(1.,.645,.27),vec3(1.,.91,.67),h),(.076+night*.9)*activeRoom);
  wnd*=.75+step(.034,mid.x)*.25;
  wnd*=.794+step(fp.y,.69)*.206;
  if(kind<3.5){
    if(mod(floor(lattice.x),4.)<1.5)wnd*=.47;
    float strip=step(.36,mid.x);
    float shade=smoothstep(.415,.5,mid.y);
    color*=1.-.18*shade;
    color*=.73+.24*strip;
    if(y<6.)color*=.59;
    float balcony=1.-smoothstep(.018,.052,abs(fp.y-.37));
    wnd*=.52+.48*smoothstep(.4,.72,fp.y);
    wnd+=balcony*.183;
   }
  color=mix(color,wnd,glass*(.61+.38*dots));
  color=mix(color,(walls*.715+.07)*mix(1.,.44,night),.49*(1.-dots));
  color*=1.-(1.-smoothstep(.0,.12,fp.y))*.19*dots;
  if(y<3.7)color=mix(color,glaze*.34+vec3(.079,.089,.128),.58);
 }
 color*=.80+.20*smoothstep(0.,7.,y);
 color*=mix(light,1.,office?.54:.9);
 color+=vec3(.17,.035,-.07)*dusk*sun;
 gl_FragColor=outputColor(mix(color,haze,distanceFog(distanceToCam)));
}`

function facadeMaterial(env:Weather){
 return new T.ShaderMaterial({
 uniforms:env.u,side:T.DoubleSide,
 vertexShader:`attribute vec3 facade;varying vec3 wn;varying vec3 wp;varying vec2 st;varying vec3 info;
 void main(){wn=normal;wp=position;st=uv;info=facade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:surfaceCode})
}
const roofs=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
const flat=(p:Point[])=>p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-b[0]*a[1]},0)
export function prism(s:Surfaces,roof:Surfaces,p0:Point[],base:number,h:number,data:V3,color:string|number){
 const p=outline(p0)
 if(p.length<3)return
 if(flat(p)<0)p.reverse()
 let run=0
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],len=dist(a,b)
  if(len<.012)continue
  const n:V3=[(b[1]-a[1])/len,0,(a[0]-b[0])/len]
  const k=s.vertex(a[0],base,a[1],n,run,base,data)
  s.vertex(a[0],h,a[1],n,run,h,data)
  s.vertex(b[0],base,b[1],n,run+len,base,data)
  s.vertex(b[0],h,b[1],n,run+len,h,data)
  s.ids.push(k,k+1,k+2,k+2,k+1,k+3)
  run+=len
 }
 roof.horizontal(p,h,color)
}
const roundDistance=(a:number,r:number,d:number)=>{
 const x=Math.abs(Math.cos(d)),z=Math.abs(Math.sin(d)),c=a-r
 if(Math.min(x,z)/Math.max(x,z)*a<=c)return a/Math.max(x,z)
 return c*(x+z)+Math.sqrt(Math.max(0,r*r-c*c*(x-z)**2))
}
function twinPoint(x:number,z:number,t:number,ang:number,offset=0):Point{
 const side=mix(27.8,24.6,t**1.5),r=11.1+7.1*Math.max(0,(t-.34)/.66)**1.45
 const l=roundDistance(side,r,ang+.50)+offset
 return [x+l*Math.cos(ang),z+l*Math.sin(ang)]
}
function quad(s:Surfaces,k:number,n:number){
 s.ids.push(k-n-1,k-1,k-n,k-n,k-1,k)
}
function glassTower(x:number,z:number,walls:Surfaces,bands:Surfaces,b:Batch,dir:number,scene:T.Group){
 const n=96,rows=26,seed=dir===1?3:1
 for(let i=0;i<=rows;i++){
  const t=i/rows
  for(let j=0;j<=n;j++){
   const a=j/n*tau,[u,w]=twinPoint(x,z,t,a)
   const pa=twinPoint(x,z,t,a-.005),pb=twinPoint(x,z,t,a+.005)
   const l=dist(pa,pb)
   const normal:V3=[(pb[1]-pa[1])/l,.011,(pa[0]-pb[0])/l]
   const y=t*359.7+(i===rows?4.5+dir*(u-x)*.175:0)
   const k=walls.vertex(u,y,w,normal,176*j/n,y,[1,seed,369])
   if(i&&j)quad(walls,k,n+1)
  }
 }
 // The metal bands are three-dimensional flanges, independently of the window shader.
 for(let i=0;i<76;i++){
  const h=10.6+i*4.73
  for(let row=0;row<3;row++)for(let j=0;j<=n;j++){
   const a=j*tau/n
   const off=.38+.26*Math.sin(a*2+5.9*h/369+seed*.14)
   const [u,w]=twinPoint(x,z,h/369,a,row===0?-.08:.32+off*.44)
   const y=h+(row===2?off+.17:0)
   const k=bands.vertex(u,y,w,[Math.cos(a),row===0?-.84:.22,Math.sin(a)],u,y,undefined,new T.Color(row===0?0x698295:row===1?0x94a9ba:0xe3eff5))
   if(row&&j)quad(bands,k,n+1)
  }
 }
 const crown:Point[]=[]
 for(let row=0;row<4;row++)for(let j=0;j<=n;j++){
  const a=j/n*tau,[u,w]=twinPoint(x,z,1,a,[.02,.07,-.86,-.86][row])
  const y=(row===0||row===3?355:364.2+dir*(u-x)*.175)
  const k=bands.vertex(u,y,w,[Math.cos(a),row===2?1:.2,Math.sin(a)],u,y,undefined,new T.Color(row===0?0x3b6479:row===3?0x526776:0xd5e1eb))
  if(row&&j)quad(bands,k,n+1)
  if(row===1&&j<n)crown.push([u,w])
 }
 bands.horizontal(crown,358.5,0x8294a1)
 b.box(0x5a6a77,x,359.45,z,20,1.9,18,.5)
 for(let k=-2;k<=2;k++)b.box(0xd7e0df,x+k*3,360.57,z,2,.36,12)
 for(let i=0;i<20;i++){
  const a=i/20*tau,[u,w]=twinPoint(x,z,0,a,.02)
  b.post(0xb6c6d2,u,5,w,.42,10,shine)
 }
 b.ao(x,z,98,92)
}
export function artCenter(scene:T.Group,b:Batch){
 const shell=new Surfaces(),glass=new Surfaces(),roof=new Surfaces()
 const n=152
 const rim=(a:number,i:number)=>{
  const t=i/13
  return 8.91+24.23*t+Math.sin(3*a+.7+t*1.68)*3.95+Math.cos(2*a+1.55)*2.95+Math.sin(a+2.4)*1.67
 }
 const skirt=(a:number,t:number)=>.94+.182*Math.pow(Math.sin(t*1.72),.93)+.075*Math.cos(3*a-1.+t)
 const inner=Array.from({length:n},(_,i)=>hallEdge(i/n*tau,.89))
 prism(glass,roof,inner,0,26,[2,3,26],0x707d81)
 for(let i=0;i<13;i++){
  for(let row=0;row<4;row++)for(let j=0;j<=n;j++){
   const a=j/n*tau,t=(i+(row>=2?.79:0))/13
   const thick=clamp(.91+.16*Math.sin(2*a+t*4.3)+.136*Math.cos(5*a)+.231*Math.cos(t*7),.36,1)
   const scale=skirt(a,t)-(row===0||row===3?.073:0)
   const [x,z]=hallEdge(a,scale)
   const y=mix(rim(a,i),rim(a,i+1),row>=2?thick:0)
   const k=shell.vertex(x,y,z,[Math.cos(a),row===0?-2.6:row===3?1.72:.042,Math.sin(a)],j/1.16,y*.66,undefined,new T.Color(row===0?0x354758:row===1?0xa1acb3:row===3?0x757e84:0xd2dadd))
   if(j&&row)quad(shell,k,n+1)
  }
 }
 const [x,z]=theatre
 for(let row=0;row<3;row++)for(let j=0;j<=n;j++){
  const a=tau*j/n
  const [u,w]=hallEdge(a,row===0?skirt(a,1)-.028:row===1?.908:.843)
  const y=row===0?rim(a,13)-.22:row===1?rim(a,13)-1.31:25.74
  const k=shell.vertex(u,y,w,[Math.cos(a)*.1,1,Math.sin(a)*.1],j/1.16,row,undefined,new T.Color(row===0?0xced4d1:row===1?0x8f999f:0x545f64))
  if(row&&j)quad(shell,k,n+1)
 }
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.38,roughness:.29})
 mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec2 panelUv;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\npanelUv=uv;')
   shader.fragmentShader='varying vec2 panelUv;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 grid=abs(fract(panelUv)-.5);
   float tiling=(1.-smoothstep(.04,.52,fwidth(panelUv.x)));
   diffuseColor.rgb*=1.-.29*smoothstep(.472,.50,max(grid.x,grid.y))*tiling+.084*sin(dot(floor(panelUv),vec2(48.,37.4)));
   `)
 }
 // Raised skylight, maintenance bands and a recessed shaded roof deck.
 for(let j=0;j<4;j++){
  b.shape('disc',[0x3f484b,0xa9b3b3,0x4a585e,0x3e5966][j],x,26.41+j*.44,z,40.5-j*1.62,.93,32-j*1.36,0,.32,0,shine)
 }
 for(let j=-10;j<=10;j++){
  const l=Math.sqrt(1-(j/11)**2)
  b.box(0xb5bec4,x+1.52*j,28.387,z,.13,.19,26.91*l,0,shine)
 }
 for(let j=0;j<72;j++){
  const [u,w]=hallEdge(tau*j/72,.827)
  const [u2,w2]=hallEdge(tau*(j+1)/72,.827)
  b.line(0xadbbc1,[u,w],[u2,w2],26.11,.31,.18,staticMat,false)
  b.post(0x8f9ca2,u,26.42,w,.073,.89,shine,false)
 }
 makeMesh(scene,shell.build(),mat)
 makeMesh(scene,roof.build(),roofs)
 for(let j=0;j<54;j++){
  const a=j/54*tau,[u,w]=hallEdge(a,.89)
  b.post(0xabb7bb,u,10,w,.149,20,shine)
 }
 b.ao(x,z,116,107)
 return glass
}
export function architecture(scene:T.Group,b:Batch,map:District,bt:boolean,env:Weather){
 const walls=new Surfaces(),roof=new Surfaces(),bands=new Surfaces(),facade=facadeMaterial(env)
 const fill=(p:Point[],h:number,kind:number,seed:number,base=0)=>{
   prism(walls,roof,p,base,h,[kind,seed,h],kind===2?0x9eafb6:kind===3?0xbcbec0:0xbbb9b1)
 }
 for (const f of map.ways){
  const {t,id}=f
  if(!t.building&&!(t['building:part']&&t.height))continue
  const {x,z,w,d}=extent(f.pts)
  let {height:h}=building(f)
  if(h<=0||w<.18||d<.18||f.pts.length<3)continue
  if(bt&&twinIds.some(tid=>tid===id)){
   glassTower(x,z,walls,bands,b,x>0?1:-1,scene)
   continue
  }
  if(!bt&&id===446646206)h=14.88
  const rand=random(id+55),seed=rand()*8
  const kind=t.building==='retail'?5:t.building==='commercial'||t.building==='office'||t['building:part']||(!bt&&h>60)?2:t.building==='apartments'?3:4
  const base=parseFloat(t.min_height)||0
  if(base>=h)continue
  fill(f.pts,h,kind,seed,base)
  if(bt&&Math.abs(x)<307&&Math.abs(z)<315&&kind<=3&&h>33)facadeDetails(b,f.pts,h,kind,seed)
  if(w>14&&d>14&&h>11&&!t['building:part'] && f.id!==446646206){
   const a=Math.min(w,d)*.28
   b.box(0xa8b1ad,x,h+.8,z,a,1.6,a*.73)
   b.box(0xdce0d8,x,h+1.74,z,a+.36,.28,a*.73+.4)
   if(kind===2||h>80){
    for(let j=-1;j<=1;j++) b.box(0x697f89,x+j*.23*a,h+1.93,z,a*.14,.18,a*.56)
    b.post(0x9daebb,x+.38*a,h+4.7,z,.13,6)
    b.ball(0xf56a44,x+.38*a,h+7.78,z,.54,.48,.54,ink)
   }
  }
  if(Math.abs(x)<375&&Math.abs(z)<350)b.ao(x,z,w*1.7,d*1.7)
 }
 if(bt){
  sidePlaza(scene,b,fill)
  makeMesh(scene,artCenter(scene,b).build(),facade).layers.enable(2)
  if(bands.pos.length)makeMesh(scene,bands.build(),new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.13,side:T.DoubleSide}),false)
 }
 // A deliberately non-geographic far skyline fades behind the playable boundary.
 const rand=random(858)
 for(let j=0;j<(bt?321:91);j++){
  const a=rand()*tau,l=bt?Math.min(992/(Math.abs(Math.cos(a))+.001),775/(Math.abs(Math.sin(a))+.001))+94+rand()*514:778+rand()*572
  const X=Math.cos(a)*l,Z=Math.sin(a)*l
  if(bt&&X>0&&Z>45&&rand()<.81)continue
  const height=13+rand()**2*(bt?124:212)
  const groupWidth=21+rand()*17
  for(let k=0;k<7;k++){
   const x=X+(k%3-1)*(groupWidth+7.35),z=Z+(Math.floor(k/3)-1)*39
   const w=groupWidth,d=22+rand()*13,h=height*(.83+rand()*.21)
   fill([[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],h,height>87&&j%2?2:height>45?3:4,j*.57)
  }
 }
 makeMesh(scene,walls.build(),facade).layers.enable(2)
 makeMesh(scene,roof.build(),roofs).layers.enable(2)
 return bt?new Porticos(scene,b):undefined
}
