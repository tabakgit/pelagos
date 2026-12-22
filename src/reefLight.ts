// The reef and the turtle use the same view-space solar projection.
export const projectionGLSL=`
 vec4 sunClip(vec3 p){
  vec2 plane=p.xz+vec2(.31,-.59)*p.y;
  return vec4(plane.x/12.,(plane.y+12.)/12.,-p.y/14.,1.);
 }
`

export const reefFrame=`
 uniform float t,ratio,center,track,fade,lower,lookDown;
 uniform vec2 aim;
 float current(vec3 p){
  float a=p.x*.71+p.z*.62;
  return sin(1.27*t+a)+.45*sin(.69*t-1.4*a+.8*p.y);
 }
 float narrow(){return 1.-smoothstep(.54,1.59,ratio);}
 vec3 reefView(vec3 p){
  float compact=narrow();
  float z=p.z-track;
  p.x+=aim.x*(.46-.18*compact)-.69*sin(track*.58)*(1.-.73*compact);
  float aimY=.488+.119*compact-.11*lookDown;
  p.y-=3.68-lower+.64*compact;
  p.y+=aim.y*.32+(center-aimY)*z/1.12;
  p.y-=z*.54*(1.-fade);
  return vec3(p.xy,-z);
 }
`
export const reefVertex=reefFrame+`
 attribute vec4 plant;
 attribute float rootX;
 varying vec4 data;
 varying vec3 point,local,smoothN;
 vec3 colony(){
  vec3 p=position;
  float compact=narrow();
  float span=mix(1.,.526,compact);
  if(plant.z>.5){
   p.x=p.x*span+rootX*ratio*.61;
   p.y*=mix(1.,.81,compact);
  }
  local=p;
  float wave=current(p);
  if(plant.z>4.5&&plant.z<5.5){
   p.x+=plant.x*plant.x*(.183+.17*wave+.049*sin(3.*plant.x+plant.w*7.+t));
   p.y+=.048*plant.x*wave;
  }else if(plant.z>3.5&&plant.z<4.5){
   float flex=pow(max(.0,p.y-.61),2.)*.031;
   p.x+=flex*wave;
   p.z+=flex*.79*cos(t+p.x);
  }
  data=plant;
  smoothN=vec3(normal.x,normal.y,-normal.z);
  return reefView(p);
 }
`
export const reefFragment=`
 varying vec4 data;
 varying vec3 point,local,smoothN;
 uniform sampler2D heights;
 uniform float t,fade,ratio;
 float shadow(vec3 p){
  vec2 uv=sunClip(p).xy*.5+.5;
  float border=1.-smoothstep(.41,.498,max(abs(uv.x-.5),abs(uv.y-.5)));
  float v=0.;
  for(int i=0;i<9;i++){
   float a=float(i)*2.399963;
   vec2 d=vec2(cos(a),sin(a))*sqrt(float(i)+.27);
   float y=(texture2D(heights,uv+d*.00194).r-.5)*28.;
   v+=smoothstep(.089,.39,y-p.y);
  }
  return v*(border/9.);
 }
 float ridges(vec2 uv){
  float w=uv.y*11.5+1.63*uv.x+3.4*sin(uv.x*1.29+.44*uv.y)+3.1*dermNoise(uv*.86);
  return sin(w)+.24*sin(2.*w+.37);
 }
 void main(){
  float id=data.z,seed=data.w,u=data.x;
  vec3 geom=normalize(cross(dFdx(point),dFdy(point)));
  vec3 n=normalize(smoothN+vec3(.00001));
  if(dot(n,geom)<0.)n=-n;
  n=normalize(mix(n,geom,.21));
  vec2 uv=local.xz+vec2(.61,.78)*local.y;
  float grain=dermNoise(uv*84.);
  float grit=dermNoise(uv*29.+2.4*grain);
  float patchiness=.67*dermNoise(uv*3.49)+.33*dermNoise(uv*8.7);
  float distance=-point.z;
  vec3 albedo;
  float bump=.001*grain+.004*grit,ao=1.;
  float wrap=.18;
  if(id<.5){
   float ridge=ridges(local.xz);
   float ripples=.5+.5*ridge;
   vec3 sand=mix(vec3(.397,.382,.268),vec3(.877,.817,.622),.35+.61*patchiness);
   albedo=sand*(.79+.19*ripples+.21*(grain-.5)+.24*(grit-.5));
   float fleck=smoothstep(.79,.93,grain);
   albedo*=1.-.29*fleck;
   bump+=.011*ridge+.001*fleck;
  }else if(id<1.5){
   float crust=dermNoise(uv*6.6+patchiness);
   albedo=mix(vec3(.068,.108,.116),vec3(.43,.372,.232),smoothstep(.26,.73,crust));
   albedo=mix(albedo,vec3(.459,.134,.153),smoothstep(.68,.8,patchiness));
   bump+=.045*crust+.022*patchiness;
   ao=.39+.52*smoothstep(-.02,.86,local.y);
  }else if(id<2.5){
   float rim=smoothstep(.91,.999,u);
   float rings=sin(66.*u+grain*2.+patchiness*4.);
   albedo=mix(vec3(.656,.134,.123),vec3(.989,.551,.151),seed);
   if(seed>.66)albedo=vec3(.685,.313,.482);
   albedo*=.78+.084*rings+.19*grit;
   albedo=mix(albedo,vec3(1.,.89,.611),rim*.84);
   bump+=.006*rings;
   ao=.42+.58*u;
   wrap=.31;
  }else if(id<4.5){
   float tips=smoothstep(.55,1.,u);
   if(id>3.5){
    albedo=mix(vec3(.773,.115,.058),vec3(1.,.394,.128),seed);
    albedo+=.26*smoothstep(.55,.95,grain);
   }else{
    albedo=mix(vec3(.977,.479,.192),vec3(.34,.233,.624),smoothstep(.42,.68,seed));
    albedo=mix(albedo,vec3(.992,.93,.758),.48*tips+.21*grit);
   }
   ao=.52+.48*smoothstep(.46,1.81,local.y);
   wrap=.49;
  }else if(id<5.5){
   float rib=1.-smoothstep(.006,.14,abs(data.y-.5));
   albedo=mix(vec3(.025,.184,.128),vec3(.528,.74,.204),seed*.73+rib*.24);
   ao=.21+u*.76;
   wrap=.49;
  }else if(id<6.5){
   albedo=mix(vec3(.814,.157,.071),vec3(1.,.616,.106),seed);
   albedo+=.231*exp(-abs(u-.71)*27.);
   ao=(.43+.55*u)*(1.-.87*smoothstep(.72,.9,u));
  }else{
   float cells=sin(uv.x*64.+patchiness*26.+4.*sin(uv.y*21.+patchiness*7.)+seed*15.);
   albedo=mix(vec3(.201,.149,.078),vec3(.63,.513,.283),.51+.43*cells);
   bump+=.009*cells;
  }
  n=relief(n,point,bump);
  float lit=clamp((dot(n,normalize(vec3(-.31,1.,.59)))+wrap)/(1.+wrap),0.,1.);
  float shade=shadow(point);
  vec3 sampleAt=cameraPosition+point;
  sampleAt.z=-sampleAt.z;
  float field=clamp(irradiance(sampleAt,1.76),.21,3.5);
  float glints=caustics(uv*.8+patchiness*.13,t*.61);
  float flux=.461+.33*field+.867*glints;
  vec3 ambient=vec3(.143,.24,.257)+vec3(.14,.167,.093)*max(.0,n.y);
  if(id>.5&&id<6.9){
   ambient+=vec3(.207,.091,.061)*wrap;
   if(id>1.5&&id<4.5)ambient+=vec3(.182,.131,.123);
  }
  vec3 col=albedo*(ambient+vec3(.783,.941,.982)*lit*flux*(1.-.9*shade))*ao;
  col*=.906+.174*grain;
  col+=vec3(.034,.197,.196)*glints*lit*(1.-shade);
  col*=exp(-vec3(.055,.021,.012)*max(0.,distance-4.));
  float haze=smoothstep(5.,25.,distance);
  col=mix(col,vec3(.013,.254,.328),.134+.833*haze);
  float edge=1.-smoothstep(19.,28.,distance);
  gl_FragColor=vec4(col,edge*smoothstep(0.,.67,fade));
 }`
