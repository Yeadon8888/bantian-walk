import * as T from 'three'
import {clamp,mix} from './space'
import {v,makeMesh,Surfaces,tau} from './kit'
import {random} from './geo'
export const common=`
uniform float night;
uniform float clockT;
uniform float dusk;
uniform vec3 sunshine;
uniform vec3 haze;
uniform float air;
float sat(float v){return clamp(v,0.,1.);}
float hash(vec2 v){vec3 p=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float value(vec2 v){vec2 fv=fract(v);fv=fv*fv*(3.-2.*fv);vec2 i=floor(v);return mix(mix(hash(i),hash(i+vec2(1,0)),fv.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),fv.x),fv.y);}
vec3 skyColor(vec3 ray){
 float t=pow(sat(ray.y*1.2+.025),.52);
 vec3 zen=mix(vec3(.078,.488,.876),vec3(.02,.054,.178),night);
 zen=mix(zen,vec3(.265,.423,.715),dusk*.77);
 vec3 base=mix(haze,zen,t);
 float sun=pow(sat(dot(ray,sunshine)),5.);
 return base+sun*vec3(.17,.118,.058)*(1.-night*.86);
}
float distanceFog(float d){return 1.-exp(-pow(max(d*air,0.),1.4));}
`
export class Weather{
 sun=new T.DirectionalLight(0xffebce,2.25)
 hemi=new T.HemisphereLight(0xcdefff,0xffdea6,1.88)
 rim=new T.DirectionalLight(0xa8d7ff,1.02)
 sky:T.Mesh
 u={night:{value:0},clockT:{value:0},dusk:{value:0},sunshine:{value:v()},haze:{value:v()},air:{value:.00068}}
 mode=0;level=0;warm=0;indoors=false
 target=v(0,0,0)
 constructor(public scene:T.Scene,public renderer:T.WebGLRenderer,public desert=false){
  scene.fog=new T.FogExp2(0xc2e5f6,.00098)
  scene.add(this.hemi,this.sun,this.rim,this.sun.target);this.rim.position.set(-85,50,-90)
  this.sun.castShadow=true
  const s=this.sun.shadow
  s.mapSize.set(2048,2048); s.normalBias=.045;s.bias=-.00022;s.radius=2
  Object.assign(s.camera,{left:-46,right:46,top:46,bottom:-46,near:1,far:940});s.camera.updateProjectionMatrix()
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  this.sky=makeMesh(scene,new T.SphereGeometry(2700,36,22),new T.ShaderMaterial({
   side:T.BackSide,uniforms:this.u,depthWrite:false,
   vertexShader:`varying vec3 direction;
   void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
   fragmentShader:common+`
   varying vec3 direction;
   void main(){
    vec3 d=normalize(direction);vec3 rgb=skyColor(d);
    float a=dot(d,sunshine);
    vec2 xy=d.xz/(max(.015,d.y)+.069)*1.55+vec2(clockT*.007,4.);
    float w=value(xy);
    float n=value(xy*1.95+w)*.5+value(xy*4.1-w)*.24+value(xy*8.5)*.118+value(xy*17.3)*.078+value(xy*33.)*.045+value(xy*64.)*.019;
    float mask=smoothstep(.48,.66,n*.72+w*.34)*smoothstep(.0,.145,d.y);
    vec3 clouds=mix(vec3(.828,.906,.975),vec3(1.,.996,.967),smoothstep(.51,.665,n+w*.05));
    clouds=mix(clouds,vec3(1.,.742,.646),dusk*.63);
    rgb=mix(rgb,clouds,mask*(1.-night)*.92);
    rgb+=vec3(.58,.367,.188)*pow(sat(a),72.)*(1.-night)*.68;
    rgb+=vec3(1.,.98,.78)*smoothstep(.99955,.99975,a)*(1.-night);
    if(night>.01 && d.y>0.){
     vec2 st=d.xz/(d.y+.34)*310.;
     float r=hash(floor(st));
     rgb+=night*step(.997,r)*smoothstep(.34,.05,length(fract(st)-.5))*smoothstep(.04,.28,d.y)*(.68+.24*sin(clockT+r*12000.));
     float m=length(d-normalize(vec3(-.25,.58,-.95)));
     rgb+=night*vec3(.86,.97,1.)*(1.-smoothstep(.026,.028,m)+.26*exp(-10.*m));
    }
    gl_FragColor=vec4(rgb,1.);
   }`
  }),false,false)
  this.sky.frustumCulled=false;this.sky.renderOrder=-100
  if(!desert)this.hills()
  this.set(0,true)
 }
 private hills(){
  for(let k=0;k<3;k++){
   const s=new Surfaces(),rng=random(k*2378+132)
   const n=214
   for(let i=0;i<=n;i++){
    const a=tau*(i%n)/n
    let h=35+53*k+38*Math.sin(a*4+1.7*k)+21*Math.sin(a*9+k)+14*Math.sin(a*18+3)+Math.sin(a*35+1.6*k)*4+rng()*10
    h+=k===0?Math.max(0,Math.cos(a-1.4))*112:79
    for(let j=0;j<6;j++){
     const t=j/5,rad=720+k*380+t*420+rng()*38
     const c=new T.Color(0x447d6c).lerp(new T.Color(0x669b93),.29*k).multiplyScalar(.66+rng()*.28+t*.15)
     const a0=s.vertex(Math.cos(a)*rad,t*h-28,Math.sin(a)*rad,[0,1,0],0,0,undefined,c)
     if(j&&i)s.ids.push(a0-7,a0-6,a0,a0-7,a0,a0-1)
    }
   }
   makeMesh(this.scene,s.build(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),false,false)
  }
 }
 set(mode:number,now=false){
  this.mode=mode
  if(now){this.level=mode===2?1:mode===1?.19:0;this.warm=mode===1?1:0}
 }
 update(t:number,dt:number,cam:T.Camera,center:T.Vector3){
  const k=1-Math.exp(-dt*3.25)
  this.level=mix(this.level,this.mode===2?1:this.mode===1?.19:0,k);this.warm=mix(this.warm,this.mode===1?1:0,k)
  const n=this.level,w=this.warm
  const u=this.u
  u.night.value=n;u.clockT.value=t;u.dusk.value=w
  u.air.value=this.desert?.00093:.00078
  u.haze.value.set(this.desert?.991:.833,this.desert?.924:.931,this.desert?.82:1).lerp(v(.997,.697,.5),w).lerp(v(.134,.206,.352),n)
  const fog=this.scene.fog as T.FogExp2
  fog.color.setRGB(...u.haze.value.toArray(),T.SRGBColorSpace)
  fog.density=this.desert?.00114:.00096
  u.sunshine.value.set(.46-w*1.1,.775-w*.55,.575-w*.27).normalize()
  this.sky.position.copy(cam.position)
  const x=Math.round(center.x/3)*3,z=Math.round(center.z/3)*3
  this.sun.position.set(x,center.y,z).addScaledVector(u.sunshine.value,540)
  this.sun.target.position.set(x,center.y,z);this.sun.target.updateMatrixWorld()
  this.sun.color.set(0xffefd5).lerp(new T.Color(0xffae71),w).lerp(new T.Color(0x9cb8ff),n)
  this.sun.intensity=2.13-n*1.39+w*.43
  this.hemi.color.set(0xc9e6ff).lerp(new T.Color(0xffd2ba),w*.59).lerp(new T.Color(0x92b0ff),n*.86)
  this.hemi.groundColor.set(0xffe4c4).lerp(new T.Color(0xdab2ed),n)
  this.hemi.intensity=(this.indoors?2.66:1.94)-n*(this.indoors?.5:.96)
  this.rim.intensity=clamp(.6-.22*n,.2,.9)
 }
}
