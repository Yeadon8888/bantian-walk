// Project a view ray through a 3-pane bay. All coordinates below are local to
// one office, measured as fractions of its width, height and visual depth.
// These are invented rooms for the skyline. Enterable floors are separate meshes.
float softPanel(vec2 p,vec2 centre,vec2 halfSize,float edge){
 vec2 sd=abs(p-centre)-halfSize;
 return 1.-smoothstep(-edge,edge,max(sd.x,sd.y));
}

vec3 officeView(vec3 normal,vec3 eye,vec2 lattice,float roomSeed,float floorSeed,
                 float occupancy,float distanceToCam,float reveal,float lower){
 vec3 tangent=normalize(vec3(-normal.z,0.,normal.x));
 vec2 uv=vec2(fract(lattice.x/3.),clamp((fract(lattice.y)-reveal)/(1.-reveal),.005,.995));
 vec3 ray=vec3(-dot(eye,tangent),-eye.y,abs(dot(normal,eye))+.0001)
          /vec3(5.03,mix(3.87,4.32,lower),mix(6.25,8.2,lower));
 vec3 local=vec3(uv,.0);
 vec3 side=step(vec3(.0),ray);
 vec3 cuts=(side-local)/(ray+vec3(.000001));
 float t=min(cuts.z,min(cuts.x,cuts.y));
 vec3 hit=clamp(local+ray*t,0.,1.);
 float edge=clamp(.003+distanceToCam*.000094,.004,.066);
 float floorDim=.53+.45*floorSeed;
 float warm=step(.44,roomSeed*.32+.68*floorSeed);
 vec3 lamp=mix(vec3(.93,.969,1.),vec3(1.,.816,.566),warm);
 vec3 white=mix(vec3(.69,.738,.74),vec3(.871,.766,.605),roomSeed);
 float lit=occupancy*(.75+.23*floorSeed);
 float nightLight=night*lit;
 float style=fract(76.571*(roomSeed+.72*floorSeed));
 float flip=step(.55,fract(roomSeed*217.411));
 vec3 paint=white*(.71+.23*roomSeed);
 float door=.0;
 if(t==cuts.y){
  vec2 cell=hit.xz*vec2(5.,7.);
  vec2 seam=abs(fract(cell)-.5);
  float grout=smoothstep(.477-edge,.5,max(seam.x,seam.y));
  if(ray.y>0.){
   // Suspended ceiling with recessed linear fittings.
   vec2 uvLight=vec2(fract(hit.x*2.),fract(hit.z*3.));
   float linearLamp=softPanel(uvLight,vec2(.5),vec2(.105,.38),edge*2.);
   float halo=pow(max(0.,1.-abs(uvLight.x-.5)*2.),4.);
   paint=white*(1.-.25*grout)*(.77+.21*hit.z);
   paint+=lamp*(linearLamp*1.08+halo*.42)*(.36+lit*.78);
  }else{
   paint=vec3(.31,.342,.366)*(.97-.15*grout);
   paint+=lamp*.146*pow(max(.0,1.-abs(fract(hit.x*2.)-.5)*2.),4.)*lit;
  }
 }else{
  // Back wall and the two partition walls meet with a dark skirting strip.
  bool farWall=t==cuts.z;
  vec2 p=vec2(farWall?hit.x:hit.z,hit.y);
  p.x=mix(p.x,1.-p.x,flip);
  paint*=farWall?1.:.78;
  float trims=smoothstep(.47-edge,.5,abs(fract(p.x*4.)-.5));
  paint*=.98-.24*trims;
  paint*=.49+.51*smoothstep(.03,.12,p.y);
  if(farWall){
    float openDoor=softPanel(p,vec2(.226,.36),vec2(.135,.368),edge);
    door=softPanel(p,vec2(.226,.355),vec2(.114,.354),edge);
    paint*=1.-.64*openDoor;
    paint+=lamp*door*(.35+.34*p.y);
    // The picture rail and the exhibition panel are visible through the glass.
    vec2 art=vec2(.695,.569);
    float rim=softPanel(p,art,vec2(.23,.178),edge);
    float panel=softPanel(p,art,vec2(.208,.154),edge);
    paint=mix(paint,vec3(.229,.216,.178),rim);
    vec3 graphic=mix(vec3(.138,.346,.385),vec3(.964,.609,.238),step(.496,p.y-.067*sin(12.*p.x+roomSeed)));
    if(style<.31){
     float shelving=step(.90,fract(p.y*8.));
     float pattern=hash(floor(p*vec2(43.,8.)));
     vec3 books=mix(vec3(.242,.143,.095),vec3(.778,.698,.478),pattern)*(.89-.49*shelving);
     paint=mix(paint,books,softPanel(p,vec2(.694,.415),vec2(.236,.397),edge));
    }else if(style<.64){
     graphic=mix(vec3(.191,.306,.423),vec3(.267,.619,.645),style+.31);
     graphic+=.187*step(.437,fract(p.y*26.));
     paint=mix(paint,graphic,panel*.96);
    }else{
     graphic=mix(graphic,graphic.bgr,step(.85,style));
     paint=mix(paint,graphic,panel*.88);
    }
  }else{
    float line=step(.55,roomSeed)*smoothstep(.077,.17,p.y)*(1.-smoothstep(.62,.723,p.y));
    float shelving=smoothstep(.402-edge,.5,abs(fract(p.y*6.)-.5));
    paint=mix(paint,vec3(.39,.306,.222)*(.73+.39*trims+.64*shelving),line);
  }
  paint+=lamp*(.048+.24*lit)*pow(p.y,4.);
 }
 // Furniture on a second depth plane casts a silhouette in front of the back wall.
 vec2 desk=local.xy+ray.xy*(.525/ray.z);
 if(t*ray.z>.525&&roomSeed>.08){
  desk.x=mix(desk.x,1.-desk.x,flip);
  if(style<.21){desk.x+=.17;desk.y+=.04;}
  float slab=softPanel(desk,vec2(.47,.242),vec2(.397,.022),edge);
  float legs=softPanel(vec2(abs(desk.x-.47),desk.y),vec2(.324,.119),vec2(.017,.124),edge);
  float screen=softPanel(desk,vec2(.57,.384),vec2(.119,.079),edge);
  float neck=softPanel(desk,vec2(.57,.282),vec2(.024,.058),edge);
  float chair=softPanel(desk,vec2(.319,.279),vec2(.093,.113),edge*3.);
  paint=mix(paint,vec3(.258,.218,.174),max(slab,legs));
  if(style>.73){
   chair=max(chair,softPanel(desk,vec2(.659,.262),vec2(.105,.11),edge*3.));
   screen=0.;neck=0.;
  }
  paint=mix(paint,vec3(.119,.153,.182),max(max(screen,neck),chair));
  paint+=vec3(.072,.221,.362)*screen*softPanel(desk,vec2(.57,.383),vec2(.11,.069),edge)*step(.64,floorSeed);
 }
 paint*=.86+.27*hit.y;
 paint=mix(paint,paint*lamp*(.98+.42*lit)+.069*lamp,lit*.61);
 paint*=mix(.96,.11+lit*1.01,night);
 // Roller blinds at the front plane vary in height by office.
 float drop=mix(.11,.88,fract(roomSeed*41.79))*step(.68,roomSeed);
 float shades=smoothstep(.99-drop,1.01-drop,uv.y);
 float lines=1.-.13*step(.62,fract(uv.y*36.))*(1.-smoothstep(20.,88.,distanceToCam));
 return mix(paint,white*lines*(.62+.32*floorDim)*mix(1.,.24+nightLight,night),shades);
}
