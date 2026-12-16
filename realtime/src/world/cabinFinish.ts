// All coordinates are metres in the moving carriage. The side glass reflects
// a simplified ceiling and opposite wall without a second scene render.
export function finish(kind:string) {
  const metal=['metal','chrome','alloy'].includes(kind)
  const treatment:Record<string,string>={
    paint:`
      float isSide=smoothstep(1.208,1.238,lateral);
      float isNose=smoothstep(11.47,11.68,abs(localP.x));
      float outer=max(isSide,isNose)*smoothstep(.88,.92,localP.y);
      if(outer>.001){
        vec2 skin=vec2(abs(localP.x)+lateral,localP.y);
        vec2 grainUV=skin*vec2(.35,.048);
        vec3 speck=texture2D(grain,skin*1.4).rgb-.5;
        float runoff=texture2D(grain,grainUV).r;
        float grime=(1.-smoothstep(1.,1.49,localP.y+.13*runoff));
        float lip=exp(-abs(localP.y-1.923)*22.)+.66*exp(-abs(localP.y-3.28)*14.);
        float wear=clamp(.04+.48*grime+.3*lip+.16*runoff,0.,1.)*outer;
        float drips=smoothstep(.57,.90,runoff)*(1.-smoothstep(1.95,2.,localP.y));
        diffuseColor.rgb*=1.-.19*wear-.09*drips+.052*speck.g;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.116,.082,.046),grime*.21);
        // Gloss enamel. Long reflections bend slightly between the ribs.
        roughnessFactor=mix(roughnessFactor,.196+.46*wear+.075*speck.b,outer);
        vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float h=R.y+.054*(1.7-localP.y)+.009*sin(localP.x*5.56)+.01*speck.r;
        float light=smoothstep(-.046,.085,h);
        vec3 strip=mix(vec3(.036,.107,.114),vec3(.42,.68,.87),light);
        strip+=vec3(.89,.69,.47)*exp(-abs(h-.071)*37.);
        strip*=.25+.75*smoothstep(.008,.092,abs(h+.07));
        totalEmissiveRadiance+=strip*(.051+.36*pow(rim,3.))*(1.-.84*night)*(1.-wear)*outer;
      }
    `,
    white:`
      float sideIn=1.-smoothstep(.85,1.18,lateral);
      float wash=smoothstep(1.55,2.55,localP.y);
      float dust=texture2D(grain,vec2(localP.x+localP.z,localP.y)*1.1).g;
      diffuseColor.rgb*=.845+.115*wash+.062*dust;
      roughnessFactor=.31+.13*dust;
      totalEmissiveRadiance+=vec3(.048,.033,.017)*sideIn*wash;
    `,
    wood:`
      float woodLines=localP.z*530.+sin(localP.x*2.5+localP.z*24.)*3.+sin(localP.x*9.+localP.z*71.);
      float wear=1.-smoothstep(.18,.62,lateral);
      diffuseColor.rgb*=(.89+.085*wear+.047*sin(woodLines)+.027*cos(woodLines*1.39)+.044*sin(woodLines*.27))
        *(1.-.44*smoothstep(.47,.80,lateral)*row);
      float pattern=texture2D(grain,localP.xz*vec2(.15,2.4)).r;
      diffuseColor.rgb*=.81+.28*pattern;
      roughnessFactor-=.235*wear-.084*pattern;
      float streak=pow(max(0.,rim),2.)*(.7+.3*cos(5.56*localP.x));
      totalEmissiveRadiance+=vec3(.103,.078,.053)*streak*(.61+.56*pattern);
    `,
    cloth:`
      vec2 weave=vec2(localP.x,localP.z+localP.y)*740.;
      float fade=1.-smoothstep(1.,3.,max(fwidth(weave.x),fwidth(weave.y)));
      float nap=.5+.5*cos(13.25*localP.x+sin(localP.y*12.+localP.z*8.)+sin(4.*localP.x));
      float mottle=texture2D(grain,vec2(localP.x,localP.y+localP.z)*2.).g;
      diffuseColor.rgb*=.71+.19*mottle+.072*nap+.086*fade*sin(weave.x)*sin(weave.y);
      diffuseColor.rgb*=1.-.39*exp(-abs(localP.y-1.54)*20.)*smoothstep(.90,1.04,lateral);
      totalEmissiveRadiance+=vec3(.054,.127,.076)*rim*rim*(.64+.36*nap);
    `,
    glass:`
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float edge=1.-smoothstep(.004,.053,min(abs(localP.y-2.02),abs(localP.y-2.725)));
      float outerGlass=step(0.,ray.z*(localP.z+1.34))*step(1.13,lateral);
      float windscreen=step(11.45,abs(localP.x))*step(0.,ray.x*localP.x);
      float outside=max(outerGlass,windscreen);
      float drops=texture2D(grain,vec2(localP.x+lateral,localP.y)*vec2(.72,.11)).b;
      diffuseColor.a=.042+.077*edge+.28*rim*rim+.086*night+outside*(.08+.045*drops);
      float sky=smoothstep(-.04,.12,ray.y);
      vec3 colour=mix(vec3(.061,.16,.16),vec3(.57,.77,1.),sky);
      totalEmissiveRadiance+=outside*colour*(.19+.44*rim)*(1.-.79*night);
      roughnessFactor=.065+.07*drops;
      totalEmissiveRadiance+=vec3(.15,.28,.38)*rim;
      if(lateral>1.13 && ray.z*(localP.z+1.34)<0.){
        float depth=1./max(.08,abs(ray.z));
        vec2 opposite=localP.xy+ray.xy*(2.32*depth);
        float frame=1.-smoothstep(.023,.065,abs(mod(opposite.x+.565,1.13)-.565));
        float bench=smoothstep(1.38,1.55,opposite.y)*(1.-smoothstep(1.91,1.98,opposite.y));
        vec3 refl=mix(vec3(.048,.085,.11),vec3(.21,.19,.15),frame);
        refl=mix(refl,vec3(.035,.13,.087),bench);
        for(int i=0;i<2;i++){
          vec2 q=localP.xy+ray.xy*((i==0?.768:1.662)*depth);
          float tube=abs(q.y-3.21);
          float seg=1.-smoothstep(1.03,1.12,abs(mod(abs(q.x)-.495,2.45)-1.225));
          float lamp=(1.-smoothstep(.025,.051,tube)+.26*exp(-tube*12.))*seg*step(abs(q.x),10.18);
          refl+=vec3(1.,.83,.57)*lamp*1.62;
        }
        float veil=smoothstep(.04,.28,abs(ray.z))*(.05+.46*night);
        totalEmissiveRadiance+=refl*veil;
        diffuseColor.a+=.045*veil;
      }
    `,
    warning:`totalEmissiveRadiance+=diffuseColor.rgb*flash;`,
    lamp:`totalEmissiveRadiance+=diffuseColor.rgb*(.55+1.75*night);`,
    red:`totalEmissiveRadiance+=diffuseColor.rgb*(.25+.59*night);`
  }
  return `
    float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    float lateral=abs(localP.z+1.34);
    float row=smoothstep(2.,2.3,abs(localP.x))*(1.-smoothstep(8.7,9.,abs(localP.x)));
    float cabin=smoothstep(.99,1.1,localP.y)*(1.-smoothstep(1.15,1.27,lateral))*(1.-smoothstep(3.28,3.4,localP.y));
    ${treatment[kind]||''}
    ${metal?`
      vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float sky=smoothstep(-.18,.21,r.y);
      vec3 band=mix(vec3(.125,.078,.048),vec3(.43,.62,.78),sky);
      band*=.29+.71*smoothstep(.014,.12,abs(r.y+.065));
      band+=vec3(1.,.9,.72)*(1.-smoothstep(.025,.102,abs(r.y-.41)))*1.55;
      band+=vec3(.7,.77,.82)*pow(rim,4.);
      totalEmissiveRadiance+=band*diffuseColor.rgb*${kind==='chrome'?'.88':kind==='alloy'?'.32':'.19'}*(1.-.39*night);
    `:''}
    float lightPool=.5+.5*cos(2.565*(abs(localP.x)-1.72));
    float bounce=(.18+.26*lightPool+.11*(1.-lateral*.75))*mix(.54,1.,smoothstep(1.11,1.65,localP.y));
    float corner=1.-.22*row*smoothstep(1.,1.16,lateral)*(1.-smoothstep(1.93,2.07,localP.y));
    diffuseColor.rgb*=mix(1.,corner,cabin);
    totalEmissiveRadiance+=diffuseColor.rgb*(.012+cabin*(.018+bounce*night))*vec3(1.,.864,.665);
  `
}
