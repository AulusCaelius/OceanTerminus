// Unit-length coordinates in the static mesh frame (metres). Wheels and train keep their paint.
// Packed attributes: roughness / metalness / finish code / emissive gain.
uniform vec2 uTrail[10];
uniform vec3 uPark[5];
float verge(vec2 p){
  float d2=8.;
  for(int i=1;i<10;i++){
    vec2 a=p-uTrail[i-1],b=uTrail[i]-uTrail[i-1];
    vec2 q=a-b*clamp(dot(a,b)/dot(b,b),0.,1.);
    d2=min(d2,dot(q,q));
  }
  return sqrt(d2);
}
vec2 faceUV(vec3 p, vec3 n) {
  vec3 a=abs(n);
  return a.y>max(a.x,a.z) ? p.xz : vec2(a.x>a.z?p.z:p.x,p.y);
}

float joint(float u,float width) {
  float d=abs(fract(u+.5)-.5);
  float fw=fwidth(u)+.0001;
  return (1.-smoothstep(width,width+fw,d))*min(1.,width*1.8/fw);
}
// Screen-space derivatives of the same millimetre height field that colours
// the material. Both position and normal are in view space. Bound the slope
// at silhouettes and fade out subpixel relief before it can sparkle.
vec3 finishNormal(vec3 v, vec3 normal, float mm){
  vec3 dx=dFdx(v),dy=dFdy(v);
  vec3 u=cross(dy,normal),w=cross(normal,dx);
  float det=dot(dx,u);
  vec3 gradient=(u*dFdx(mm)+w*dFdy(mm))*(.001*sign(det)/max(abs(det),1.e-9));
  gradient*=inversesqrt(1.+8.*dot(gradient,gradient));
  return normalize(normal-gradient*(1.-smoothstep(9.,32.,-v.z)));
}

// Plan distance to the actual plinths, including the recessed west wing.
float baseDistance(vec2 p, vec2 centre, vec2 width){
  return length(max(abs(p-centre)-.5*width,vec2(0.)));
}
void paintFinish(inout vec3 albedo, inout float rgh, inout float metal, out float mm,
                 vec3 p, vec3 n, float kind) {
  vec2 uv=faceUV(p,n);
  vec4 rough=texture(uGrain,uv*.78);
  vec4 broad=texture(uGrain,uv*.122);
  float stains=broad.g-.51;
  float dust=rough.r-.5;
  float pits=smoothstep(.64,.91,rough.a);
  float daylightDust=.5*stains+.38*dust;
  float up=abs(n.y);
  float ground=(1.-smoothstep(.54,.91,p.y))*(1.-smoothstep(.6,.9,up));
  float salt=smoothstep(.42,.82,rough.g+stains*.75);
  mm=0.;
  if(kind<1.5 || abs(kind-14.)<.5) {
    // The sleepers span Z. Their end grain darkens at the tidal line and
    // iron tannate stains spread out from the two sets of tie plates.
    bool sleeper=kind>13.5;
    vec2 axis=sleeper ? vec2(p.z,p.x+p.y) : kind>.5 ? uv.yx : uv;
    axis.y+=.021*stains;
    vec4 fibre=texture(uGrain,axis*vec2(.49,1.19));
    float g=fibre.b-.5;
    float split=1.-smoothstep(.19,.34,fibre.b+.15*stains);
    float bleach=smoothstep(.47,.82,fibre.g+.4*stains)*(.33+.67*up);
    albedo*=1.+.92*g+.17*dust+.4*stains-.245*split;
    albedo=mix(albedo,albedo*vec3(.91,1.13,1.29)+vec3(.027,.022,.016),bleach);
    albedo*=1.-ground*(.12+salt*.17);
    rgh+=.16*g+.18*bleach+.075*split;
    mm=1.32*g-.52*split+.27*dust;
    if(sleeper){
      float wet=1.-smoothstep(.021,.128,p.y+.081*stains+.027*dust);
      float plate=1.-smoothstep(.106,.192,abs(abs(p.z+1.34)-.5)+.05*stains);
      albedo*=vec3(1.-.42*wet)*(1.-.33*plate);
      rgh-=.29*wet;
      mm*=1.46;
    }
  } else if(kind<2.5) {
    // Vertical rain streaks break up limewash. Dark mineral deposits collect
    // near the foot of walls, with a second damp band at sea level.
    vec4 runoff=texture(uGrain,uv*vec2(.59,.077)+.032*broad.r);
    float streak=smoothstep(.58,.89,runoff.g+.31*(runoff.a-.5)+.35*stains)*(1.-up);
    float wet=1.-smoothstep(.018,.34+rough.g*.09,p.y+stains*.15);
    albedo*=1.+.29*dust+.25*stains-.21*pits-.068*salt-.125*streak;
    albedo*=mix(vec3(1.),vec3(.45,.53,.47),ground*(.32+salt*.48));
    albedo*=mix(vec3(1.),vec3(.41,.58,.54),.79*wet);
    rgh+=.16*dust-.23*wet;
    mm=1.19*dust+.64*(rough.a-.5)-.63*pits+.32*stains;
  } else if(kind<3.5 || kind>16.5) {
    // Match the chamfered 2 m slabs and plaza pavers in the GLB. Their
    // actual edges collect salt, chips and dirt instead of a second grid.
    vec4 grit=texture(uGrain,uv*.281+vec2(.09,.35));
    float gap;
    float shade=0.;
    if(kind>16.5){
      vec2 pitch=vec2(1.1875,p.z<8.6?1.2:1.05);
      vec2 d=abs(fract((p.xz-vec2(-8.5,8.6))/pitch+.5)-.5)*pitch;
      gap=min(d.x,d.y);
    }else if(abs(p.x)<16.01 && p.z>.27 && p.z<8.61 && abs(p.y-.6)<.06){
      vec4 d=abs(p.z-vec4(.28,2.2,4.,7.4));
      gap=min(abs(fract(.5*p.x+.5)-.5)*2.,min(min(d.x,d.y),min(d.z,d.w)));
      float base=baseDistance(p.xz,vec2(1.3,6.325),vec2(4.9,4.65));
      base=min(base,baseDistance(p.xz,vec2(-4.175,6.3),vec2(6.15,3.5)));
      base=min(base,baseDistance(p.xz,vec2(5.2,5.8),vec2(3.,3.7)));
      base=min(base,baseDistance(p.xz,vec2(-5.65,4.23),vec2(1.13,.69)));
      shade=(1.-smoothstep(.0,.38+.23*stains,base))*(.21+.29*salt);
      shade+=.20*(1.-smoothstep(.0,.068,abs(p.z-.56)));
    }else{
      vec2 d=abs(fract(uv/vec2(1.65,1.08)+.5)-.5);
      gap=min(d.x*1.65,d.y*1.08);
    }
    float rim=1.-smoothstep(.008,.079,gap+.038*(grit.a-.5));
    float seam=1.-smoothstep(.003,.014+fwidth(gap),gap);
    seam*=min(1.,.016/(.0001+fwidth(gap)));
    float chips=smoothstep(.638,.85,grit.a);
    float wear=smoothstep(.44,.76,grit.g+.54*stains);
    albedo*=.97+.34*dust+.39*stains+.22*(grit.r-.5)-.24*pits-.11*salt-.14*chips;
    albedo*=1.-shade-rim*(.055+.14*wear)-.31*seam;
    albedo*=mix(vec3(1.),vec3(.92,.89,.85),wear);
    rgh+=.19*stains+.11*dust-.122*wear+.085*rim;
    mm=1.6*dust+1.4*(grit.r-.5)-1.45*chips-.85*pits-.86*rim-1.71*seam;
  } else if(kind>14.5){
    // A narrow polished running surface with longitudinal scuffs. Oxides
    // on the web and flange are rough dielectric patches over steel.
    vec4 score=texture(uGrain,uv*vec2(.134,2.16));
    float contact=(kind<15.5?1.:0.)*up;
    float oxide=smoothstep(.29,.78,rough.g+.37*stains+.38*(score.a-.5))*(1.-contact);
    albedo*=1.+.19*dust+.31*stains+.29*(score.b-.5);
    albedo=mix(albedo,vec3(.196,.055,.025)*(.77+.4*rough.a),.57*oxide);
    metal*=1.-.87*oxide;
    rgh+=.27*oxide+.19*(score.b-.5)-.049*contact;
    mm=.31*(score.b-.5)+(.63*dust-.48*pits)*oxide;
  } else if(kind>12.5){
    float crown=smoothstep(.603,.608,p.y);
    float edge=joint(p.x/.30,.012);
    albedo*=.86+.18*crown+.22*dust+.3*stains-.18*salt-.24*edge;
    rgh+=.11*dust-.19*crown;
    mm=.61*dust-.52*pits;
  } else if(kind<4.5) {
    // Enamel: broad reflected highlights and a trace of road grime along the apron.
    float skirt=(1.-smoothstep(.9,1.50,p.y))*(.48+.5*salt);
    albedo*=1.+.032*dust+.045*stains-.13*skirt;
    rgh+=.026*rough.g+.07*stains+skirt*.10;
    mm=.078*dust+.15*stains;
  } else if(kind<5.5) {
    // Roof clay, slate and patinated copper.
    albedo*=1.+.24*stains+.11*dust-.125*salt;
    rgh+=.13*dust+.14*salt;
    mm=.47*dust+.62*stains-.36*pits;
  } else if(kind<6.5) {
    mm=2.3*dust+3.2*(rough.a-.5);
    float coast=1.-smoothstep(.17,.91,p.y+stains);
    float mixed=texture(uGrain,p.xz*.048).g;
    albedo*=1.+.52*stains+.29*dust+.22*(rough.g-.56);
    albedo=mix(albedo,albedo*vec3(1.44,1.03,.83),smoothstep(.48,.75,mixed));
    albedo=mix(albedo,vec3(.24,.23,.195)*(1.+.54*stains+.21*dust),coast);
    if(p.x< -17. && p.x> -76. && p.z>10. && p.z<89.){
      float d=verge(p.xz);
      // Speckled shoulders of the footpath, with pebbles about 2–5 cm across.
      vec4 grit=texture(uGrain,p.xz*.162);
      float edge=d+.42*stains+.19*(rough.g-.5)+.31*(grit.a-.5)+.12*dust;
      float track=1.-smoothstep(.428,.689,edge);
      float stones=smoothstep(.686,.756,grit.a)-.68*(1.-smoothstep(.2,.35,grit.a));
      vec3 soil=mix(vec3(.265,.158,.071),vec3(.57,.418,.245),clamp(.84-.68*d+stains,0.,1.));
      soil*=1.+.48*(grit.r-.5)+.71*stains+.38*stones+.33*(grit.g-.5);
      soil*=1.+.34*(1.-uDaylight);
      albedo=mix(albedo,soil,.93*track);
    }
  } else if(kind>11.5) {
    float streak=sin(uv.x*26.+sin(uv.y*3.)*.14);
    float drape=smoothstep(-.27,.08,sin(uv.x*2.86+sin(uv.x*8.)*.06));
    float cell=sin(floor(uv.x*2.46)*41.);
    vec3 shade=mix(vec3(.15,.27,.38),vec3(.64,.59,.46),.54*drape);
    shade*=.94+.09*streak+.19*cell;
    shade*=1.-.6*joint(uv.x*2.46,.029);
    albedo=mix(albedo,shade,.72);
    rgh=.39;
  } else if(kind>10.5) {
    // Woven green moquette with a thin, paired, diagonal pinstripe. The fine
    // yarn fades before it can alias across the other end of the carriage.
    float across=uv.x*17.;
    float along=uv.y*13.;
    float stripe=joint(across+along,.041)+joint(across-along,.041);
    vec2 weave=vec2(across+along,across-along);
    float fleck=texture(uGrain,weave*.025).a;
    float fold=1.-smoothstep(.0,.09,abs(p.y-1.534));
    float corner=1.-smoothstep(.0,.07,abs(abs(p.z+.9)-.628));
    albedo*=(1.02+.4*(fleck-.5)+.2*stains-.50*fold*corner);
    albedo+=vec3(.022,.038,.021)*stripe;
  } else if(kind>9.5) {
    // Glazed clay tiles run down the pitch on hipped and gabled roofs alike.
    vec2 lateral=normalize(vec2(n.z,-n.x)+vec2(.000001,0.));
    vec2 down=vec2(-lateral.y,lateral.x);
    float x=dot(p.xz,lateral)/.222;
    float z=dot(p.xz,down)/(.31*max(.44,up));
    float t=sin(x*6.283185);
    float fade=1.-smoothstep(.16,.66,fwidth(x));
    float shadow=.29*joint(z,.031)+.31*joint(x,.029);
    albedo*=1.+.22*stains+.18*dust+fade*.16*t-shadow;
    rgh+=.15*stains-.08*fade*t;
    mm=4.8*fade*t-5.2*shadow;
  } else if(kind>7.5) {
    bool stairs=kind>8.5;
    vec2 grid=uv/(stairs?vec2(.58,.344):vec2(.66,.302));
    grid.x+=mod(floor(grid.y),2.)*.5;
    float stone=texture(uGrain,floor(grid)*.083).g;
    float edge=min(1.,joint(grid.x,.008)+joint(grid.y,.016));
    albedo*=1.+.39*(stone-.50)+.31*stains+.19*dust-.136*pits-.36*edge;
    albedo*=1.-ground*(.16+.17*salt);
    mm=1.27*dust-2.73*edge-.8*pits;
    if(stairs)albedo=mix(albedo,albedo*vec3(.81,.84,.84),.51);
  } else {
    albedo*=1.+.09*daylightDust;
    rgh+=.05*stains;
  }
}
