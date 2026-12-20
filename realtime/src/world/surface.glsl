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
void paintFinish(inout vec3 albedo, inout float rgh, vec3 p, vec3 n, float kind) {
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
  if(kind<1.5) {
    // Sun-bleached weathered cedar with vertical growth bands, silvering highlights & damp lower sills.
    vec2 axis=kind>.5 ? uv.yx:uv;
    float g=texture(uGrain,axis*vec2(.58,1.12)).b;
    float grainFine=texture(uGrain,axis*vec2(1.45,3.2)).r-.5;
    float silver=smoothstep(.45,.92,g)*smoothstep(.6,2.8,uv.y)*(.45+.55*salt);
    float sillDamp=(1.-smoothstep(.0,.58+rough.g*.12,p.y))*(1.-smoothstep(.55,.85,up));
    albedo*=1.+.67*(g-.53)+.16*dust+.29*stains+.10*grainFine;
    albedo=mix(albedo,albedo*vec3(.92,.91,.88)+vec3(.048,.042,.034),silver*.36);
    albedo+=vec3(.046,.029,.018)*smoothstep(.68,.98,g)*salt;
    albedo*=1.-ground*(.18+salt*.19)-sillDamp*.18;
    rgh+=.24*(g-.45)+silver*.08;
    if (abs(p.z+.9)<.82 && abs(p.y-1.105)<.022 && up>.85) {
      float seam=joint((p.z+.9)/.108,.009);
      float plank=texture(uGrain,vec2(floor((p.z+.9)/.108)*.31,p.x*.083)).g;
      albedo*=.91+.22*plank-.41*seam;
    }
    if (abs(p.z+.9)<.79 && p.y<.166) {
      float wet=1.-smoothstep(.021,.11,p.y+stains*.042+.014*dust);
      albedo*=1.-.42*wet;
      rgh-=.175*wet;
    }
  } else if(kind<2.5) {
    // Aged Showa coastal plaster: rainwater runoff streaks, warm ivory-ochre patina, hairline checks & mossy plinth skirt.
    float rainStreak=texture(uGrain,vec2(uv.x*.92,uv.y*.095)).b;
    float eaveWash=smoothstep(.42,.86,rainStreak)*(1.-smoothstep(.55,.9,up));
    float hair=1.-smoothstep(.0,.035,abs(texture(uGrain,uv*.43+vec2(.17,.41)).a-.51));
    float ochrePatch=smoothstep(.35,.82,broad.r+stains*.4);
    albedo*=1.+.22*dust+.18*stains-.155*pits-.075*salt;
    albedo=mix(albedo,albedo*vec3(.96,.90,.80),ochrePatch*.24);
    albedo*=1.-eaveWash*.14-hair*.045;
    albedo=mix(albedo,albedo*vec3(.46,.56,.50),ground*(.38+salt*.51));
    albedo=mix(albedo,albedo*vec3(.33,.54,.49),.68*(1.-smoothstep(.0,.36+rough.g*.10,p.y)));
    rgh+=dust*.12+eaveWash*.10;
  } else if(kind<3.5) {
    // Concrete with expansion gaps, stains from sea spray and lighter edges.
    float panel=joint(uv.x/1.65,.0029)+joint(uv.y/1.08,.0033);
    float age=texture(uGrain,uv*.28+vec2(.09,.35)).a;
    float edge=1.-smoothstep(.0,.016,abs(fract(uv.x/1.65+.5)-.5));
    albedo*=1.+.25*dust+.26*stains-.21*pits-.09*salt+.058*edge-.34*min(panel,1.);
    albedo*=1.-.13*smoothstep(.59,.92,age);
    rgh+=.18*stains+.06*rough.r;
  } else if(kind<4.5) {
    // Enamel: broad reflected highlights and a trace of road grime along the apron.
    float skirt=(1.-smoothstep(.9,1.50,p.y))*(.48+.5*salt);
    albedo*=1.+.032*dust+.045*stains-.13*skirt;
    rgh+=.026*rough.g+.07*stains+skirt*.10;
  } else if(kind<5.5) {
    // Weathered roof clay, slate and patinated copper with coastal lichen flecks.
    float lichen=smoothstep(.68,.93,texture(uGrain,uv*.37+vec2(.22,.61)).g)*(0.5+0.5*salt);
    float fadeTone=smoothstep(.35,.85,broad.r)-.5;
    albedo*=1.+.26*stains+.13*dust-.125*salt+.12*fadeTone;
    albedo=mix(albedo,vec3(.39,.44,.32),lichen*.22);
    rgh+=.15*dust+lichen*.08;
  } else if(kind<6.5) {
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
    float tileVar=texture(uGrain,vec2(floor(x)*.173,floor(z)*.241)).g-.5;
    float valleyMoss=smoothstep(.62,.92,broad.a)*(joint(z,.055)+.6*joint(x,.045));
    albedo*=1.+.24*stains+.18*dust+fade*.16*t-shadow+.16*tileVar;
    albedo=mix(albedo,vec3(.35,.41,.29),min(valleyMoss*.36,.36));
    rgh+=.15*stains-.08*fade*t+valleyMoss*.1;
  } else if(kind>7.5) {
    bool stairs=kind>8.5;
    vec2 grid=uv/(stairs?vec2(.58,.344):vec2(.66,.302));
    grid.x+=mod(floor(grid.y),2.)*.5;
    float stone=texture(uGrain,floor(grid)*.083).g;
    float edge=min(1.,joint(grid.x,.008)+joint(grid.y,.016));
    float mortarMoss=smoothstep(.48,.86,broad.g)*edge*(.45+.55*ground);
    float saltFleck=smoothstep(.76,.94,rough.r)*salt*.14;
    albedo*=1.+.41*(stone-.50)+.32*stains+.19*dust-.136*pits-.38*edge;
    albedo=mix(albedo,vec3(.28,.36,.25),mortarMoss*.55);
    albedo+=vec3(.07,.07,.065)*saltFleck;
    albedo*=1.-ground*(.18+.17*salt);
    if(stairs)albedo=mix(albedo,albedo*vec3(.81,.84,.84),.51);
  } else {
    albedo*=1.+.09*daylightDust;
    rgh+=.05*stains;
  }
}
