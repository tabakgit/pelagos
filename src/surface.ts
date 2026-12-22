import {dermisGLSL} from './materials'
import {poolGLSL} from './refraction'
import * as T from 'three'
import {waterlineGLSL} from './immersion'
import {dolphinWake} from './dolphinWake'
import {cycle} from './swim'
import {dolphin} from './dolphin'
const {sin,cos}=Math

// Match the vertex weights in scripts/dolphin.py. Each vertex needs at most
// two bones. Compute weights once and share the same rest mesh across the pod.
function bindDolphin(){
 const geo=dolphin(),position=geo.getAttribute('position')
 const weights=new Float32Array(position.count*3)
 const knots=[-.24,.28,.75,1.17]
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),z=position.getZ(i)
  if(x>1.04&&Math.abs(z)>.108){
   weights.set([4,z>0?7:8,T.MathUtils.smoothstep(Math.abs(z),.108,.537)],3*i)
  }else if(x<0&&Math.abs(z)>.27){
   weights.set([0,z>0?5:6,T.MathUtils.smoothstep(Math.abs(z),.27,.54)],3*i)
  }else{
   const j=knots.findIndex(k=>x<k+.19)
   weights.set(j<0?[4,4,0]:[j,j+1,T.MathUtils.smoothstep(x,knots[j]-.19,knots[j]+.19)],3*i)
  }
 }
 geo.setAttribute('joint',new T.BufferAttribute(weights,3))
 return geo
}
const rotation=new T.Quaternion(),next=new T.Quaternion(),offset=new T.Vector3(),unit=new T.Vector3(1,1,1)
function pose(bones:T.Matrix4[],angle:number){
 const frame=T.MathUtils.euclideanModulo(angle/6.283185,1)*cycle.length
 const key=Math.floor(frame),f=frame-key
 const a=cycle[key],b=cycle[(key+1)%cycle.length]
 for(let i=0;i<bones.length;i++){
  const j=i*7
  offset.set(a[j]+(b[j]-a[j])*f,a[j+1]+(b[j+1]-a[j+1])*f,a[j+2]+(b[j+2]-a[j+2])*f)
  rotation.set(a[j+4],a[j+5],a[j+6],a[j+3])
  next.set(b[j+4],b[j+5],b[j+6],b[j+3])
  bones[i].compose(offset,rotation.slerp(next,f).normalize(),unit)
 }
}
const sea=`
 uniform float t;
 varying vec3 point,local,normalV;
 varying vec4 grain;
 varying float detail,section,span;
`
const vertexShader=sea+`
 attribute vec4 info,tint;
 attribute vec3 joint;
 uniform mat4 bones[9];
 void main(){
  local=position;grain=tint;span=info.x;detail=info.z;section=cos(6.283185*info.y);
  mat4 pose=bones[int(joint.x)]*(1.-joint.z)+bones[int(joint.y)]*joint.z;
  normalV=mat3(modelMatrix)*mat3(pose)*normal;
  point=(modelMatrix*pose*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
  // The near wave grid is a background when seen through the wet half.
  // Reserve the near depth band for the pod while keeping its internal order.
  gl_Position.z=gl_Position.z*.32;
 }`
const fragmentShader=sea+dermisGLSL+poolGLSL+waterlineGLSL+`
 uniform float phase,aspect,individual;
 uniform vec2 resolution;
 float hash(vec2 p){vec3 h=fract(p.xyx*vec3(.1031,.103,.0973));h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
 float noise(vec2 p){
  vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
 }
 void main(){
  vec2 stScreen=gl_FragCoord.xy/resolution;
  float boundary=waterline(stScreen.x,phase);
  if(1.-stScreen.y<=boundary)discard;
  vec3 V=normalize(cameraPosition-point);
  vec3 N=normalize(normalV);
  vec3 geom=normalize(cross(dFdx(point),dFdy(point)));
  if(dot(geom,V)<0.)geom=-geom;
  if(dot(N,V)<0.)N=-N;
  N=normalize(mix(N,geom,.065));
  vec3 hide=hideDetail(local*1.16);
  N=relief(N,point,dot(hide,vec3(.0032,.0017,.00052)));
  vec2 st=local.xy+local.z*vec2(.44,.3);
  float speck=noise(st*147.);
  float freckles=noise(st*17.)*.51+noise(st*38.)*.33+.16*speck;
  // Work in cross-section angle so the white wedges taper with the body.
  float x=local.x;
  float finBase=1.-smoothstep(.21,.34,abs(x+.718));
  float shoulder=(local.y-.028)/.301;
  float side=mix(section,shoulder,finBase)+.041*hide.x+.019*hide.y+.012*sin(9.*x+individual);
  float front=smoothstep(-1.44,-.97,x);
  float waist=smoothstep(-.59,.118,x);
  float rear=smoothstep(.122,.853,x);
  // Carry the eye streak into the flank. Vary the saddle width along
  // the spine so the two white fields meet at a fine, curved waist.
  float edge=mix(-.12,.675,front)+.078*waist-.111*rear
    +.043*sin(x*5.83+individual*.31)-.08*smoothstep(.8,1.17,x);
  float lower=mix(-.33,.026,front)+.653*waist-1.12*rear+.084*finBase
    +.045*sin(5.6*x+individual*.38)-.08*exp(-22.*(x+.41)*(x+.41));
  float fade=smoothstep(-1.49,-1.304,x)*(1.-smoothstep(1.038,1.289,x));
  float band=smoothstep(lower-.021,lower+.027,side)*(1.-smoothstep(edge-.024,edge+.027,side))*fade;
  float mask=length((local.xy-vec2(-1.098,.003))*vec2(5.1,18.9));
  float eye=1.-smoothstep(.93,1.37,mask);
  band*=1.-eye;
  float chest=mix(-.29,-.59,smoothstep(-1.31,-.58,x))-.31*rear+.037*sin(6.17*x);
  float belly=(1.-smoothstep(chest-.07,chest+.06,side))*(1.-smoothstep(.45,1.19,x));
  float pale=max(band,belly);
  // Pigment and scars live in rest coordinates. Each pod member has
  // its own pattern and orientation. Fade fine marks at long range.
  vec2 coat=vec2(local.x,local.y+.35*abs(local.z))+individual;
  float mottling=noise(coat*vec2(8.3,17.2)+.4*hide.x)*.64+
                 noise(coat*vec2(21.,42.))*.36;
  float reach=1.-smoothstep(.008,.028,length(fwidth(coat)));
  vec2 scratch=vec2(coat.x+.28*coat.y,coat.y-.27*coat.x+.051*sin(coat.x*7.4));
  float marks=abs(noise(scratch*vec2(4.,53.))-.43);
  float healed=(1.-smoothstep(.02,.11,marks))*smoothstep(.59,.84,mottling)*reach;
  float pores=noise(coat*vec2(119.,164.));
  float pigment=mix(.93,1.05,noise(coat*vec2(2.,7.7)));
  vec3 ink=mix(vec3(.025,.041,.061),vec3(.103,.137,.164),mottling);
  vec3 skin=mix(ink,vec3(.93,.936,.895)*pigment,pale);
  float fin=smoothstep(.095,.94,detail);
  skin=mix(skin,mix(ink,grain.rgb,.43),fin);
  skin*=.923+.131*freckles+dot(hide,vec3(.095,.071,.034));
  // Longitudinal pigment striations and paired fine rake marks. Only
  // resolve these at close range; all coordinates deform with the skin.
  float ridges=noise(vec2(coat.x*9.,coat.y*274.+hide.x*4.));
  float scarX=x+.18*individual;
  vec2 rake=vec2(scarX+.33*local.y,local.y-.105*scarX+.032*sin(7.*scarX));
  float lines=abs(fract(rake.y*91.)-.5);
  float scratches=(1.-smoothstep(.025,.16,lines))*exp(-dot(rake*vec2(9.,47.),rake*vec2(9.,47.)));
  skin+=vec3(.126,.154,.166)*(scratches+.27*(ridges-.5))*reach*(1.-.55*pale);
  float seam=smoothstep(.76,1.,span)*fin;
  skin+=vec3(.045,.061,.076)*seam;
  skin+=vec3(.124,.148,.149)*healed*(1.-.75*pale);
  skin+=vec3(.04,.052,.057)*smoothstep(.75,.97,pores)*reach;
  // Gentle occlusion under the flipper and along its trailing insertion.
  vec2 root=(local.xy-vec2(-.697,-.12))*vec2(4.9,12.);
  float pocket=exp(-dot(root,root))*(1.-smoothstep(.26,.37,abs(local.z)));
  skin*=1.-.37*pocket;
  float socket=length((local.xy-vec2(-1.11,.005))*vec2(12.2,24.));
  skin*=1.-.41*exp(-socket*socket);
  float jaw=length((local.xy-vec2(-1.344,-.062))*vec2(6.5,28.));
  skin*=1.-.24*exp(-jaw*jaw);
  float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
  vec3 L=normalize(vec3(-.157,.778,-.628));
  float diffuse=clamp(.43+.57*dot(N,L),.0,1.);
  vec3 samplePoint=vec3(point.xy,-point.z);
  float field=min(5.,irradiance(samplePoint,.91));
  float spread=irradiance(samplePoint,2.15);
  float caustic=smoothstep(.98,5.5,field*.77+spread*.23);
  float roof=pow(max(.0,reflect(-V,N).y),4.);
  float rough=.29+.085*hide.y+.08*(mottling-.5)+.061*fin;
  vec3 deep=skin*vec3(.463,.758,.86)*(.597+.56*diffuse);
  deep*=.9+.11*clamp(spread,.22,2.84);
  vec3 reflected=mix(vec3(.026,.108,.155),vec3(.224,.64,.72),.28*rim+.57*roof);
  deep+=reflected*(.47+.21*field);
  // The reflection of the rippling ceiling wraps around the curved back.
  vec3 R=reflect(-V,N);
  vec2 waves=R.xz*.74+point.xy*.16+vec2(.046*t,-.071*t);
  float bank=noise(waves*6.8)+.39*noise(waves*17.3);
  float flash=pow(max(.0,1.-abs(bank-.79)*3.8),3.);
  float gleam=smoothstep(.24,.98,R.y+.31*(bank-.62));
  deep+=vec3(.104,.22,.277)*pow(max(N.y,0.),4.8)*(.57+.29*spread);
  deep+=vec3(.093,.214,.253)*gleam*(.23+.42*bank+.37*flash)*(.76+.36*rim);
  deep+=vec3(.088,.169,.198)*seam*(.14+.54*diffuse+.21*field);
  deep+=vec3(.147,.192,.183)*belly*(1.-fin)*(.24+.45*max(-N.y,0.));
  deep+=vec3(.236,.404,.446)*caustic*diffuse*(.28+.72*diffuse);
  deep+=vec3(.37,.58,.66)*wetHighlight(N,V,L,rough)*(.62+.46*field);
  deep+=vec3(.011,.18,.225)*rim*(.38+.62*diffuse);
  // The light field projected from the moving waves catches the thin fin edge.
  float thin=fin*smoothstep(.58,.99,span);
  float transmitted=max(.0,dot(-N,L))*(.34+.66*caustic);
  deep+=vec3(.26,.146,.101)*thin*transmitted;
  deep+=vec3(.086,.19,.212)*rim*caustic*(.36+.64*roof);
  deep*=1.-.15*pocket*(1.-diffuse);
  if(detail>1.5)deep=grain.rgb*vec3(.53,.68,.71)+.073*deep;
  if(detail>2.5){
   vec2 iris=(local.xy-vec2(-1.114,.003))/vec2(.026,.0205);
   float r=length(iris);
   float fiber=.67+.33*sin(atan(iris.y,iris.x)*38.+12.*r);
   float pupil=smoothstep(.53,.64,length(iris*vec2(.99,1.19)));
   float ring=pupil*(1.-smoothstep(.81,1.03,r));
   vec3 cornea=vec3(.005,.014,.024)+vec3(.151,.102,.065)*fiber*ring;
   vec3 skyDir=normalize(vec3(-.34,.76,-.51));
   // The tear film is more curved than the underlying iris.
   vec3 lensNormal=normalize(N+.69*vec3(iris.xy,0.));
   vec3 ray=reflect(-V,lensNormal);
   float catchlight=pow(max(0.,dot(ray,skyDir)),42.);
   catchlight+=.53*pow(max(0.,dot(ray,normalize(vec3(-.39,.79,.39)))),29.);
   cornea+=vec3(.118,.236,.283)*smoothstep(.3,.95,R.y)*(.6+.6*bank);
   deep=cornea+vec3(.87,.983,1.)*catchlight*1.8+.049*rim;
  }
  float dist=distance(cameraPosition,point);
  vec3 ext=exp(-vec3(.095,.047,.031)*max(.0,dist-5.8));
  deep=deep*ext+vec3(.036,.264,.345)*(1.-ext);
  float fog=smoothstep(6.1,18.6,dist);
  deep=mix(deep,vec3(.026,.218,.303),.027+.48*fog);
  gl_FragColor=vec4(deep,1.);
 }`
export function surfaceAnimals(scene:T.Scene,shared:Record<string,T.IUniform>){
 const geometry=bindDolphin()
 const wake=dolphinWake(scene,geometry)
 const dolphins=[0,1,2].map(i=>{
  const bones=Array.from({length:9},()=>new T.Matrix4())
  const obj=new T.Mesh(geometry,new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{contact:shared.contact,receiverDepth:shared.receiverDepth,lightPool:shared.lightPool,lightCenter:shared.lightCenter,individual:{value:i*7.36},phase:shared.phase,aspect:shared.aspect,resolution:shared.resolution,t:{value:0},bones:{value:bones}},vertexShader,fragmentShader
  }))
  obj.layers.set(1)
  scene.add(obj)
  return {obj,bones}
 })
 function update(p:number,t:number,cam:T.PerspectiveCamera,center:number){
  const aspect=cam.aspect,compact=aspect<1.1
  const step=(a:number,b:number)=>T.MathUtils.smoothstep(p,a,b)
  const enter=step(1.455,1.649)
  dolphins.forEach(({obj,bones},i)=>{
   obj.visible=p>1.365&&p<1.95
   if(!obj.visible)return
   const beat=t*(3.61+.192*i)+i*2.17+2.1*p
   // Short strokes alternate with a glide. Keep phase monotonic so that
   // easing out of a kick does not reverse the fluke halfway through it.
   const cadence=.346*beat+1.7*i
   const stride=beat+.93*sin(cadence)+.29*sin(.72*beat)
   const effort=.5+.5*cos(cadence)
   // Let the lead animal overtake the viewer once its caption clears.
   // The rear pair keep swimming at different depths.
   const pass=i===0?step(1.69,1.787):0
   const bank=pass*(1-step(1.793,1.88))
   const turn=step(1.742,1.836)*(1-step(1.836,1.936))
   const glide=.017*sin(.63*beat)+.008*cos(stride-.58)
   const leave=i===0?step(1.795,1.93):step(1.66+i*.014,1.884+i*.018)
   const dist=7.97+3.44*i+(.51-.32*pass)*cos(beat*.172)-pass*(compact?1.34:3.38)-leave*1.68*(1-pass)
   const x=(compact?[.52,.724,.226]:[.674,.789,.537])[i]+.081*(1.-enter)-leave*(i===0?1.62:1.39)-.024*sin(beat*.19)-pass*(compact?-.014:.124)
   const y=(compact?[.331,.469,.207]:[.482,.701,.292])[i]+(.341-.052*i)*(1.-enter)+glide-.182*leave+pass*(compact?.074:.004)+(i===1?(compact?.206:.132):0)*step(1.69,1.762)
   obj.position.copy(cam.position)
   obj.position.x+=(x-.5)*aspect*dist/1.12
   obj.position.y+=(center-y)*dist/1.12
   obj.position.z-=dist
   // Bank through the pass, then expose the top of both flukes as
   // the animal peels away. Keep the rostrum steadier than the tail.
   const roll=.117*sin(.32*beat)+.036*cos(stride)+.39*bank-.56*turn
   const yaw=.32+.15*pass+(.192-.079*pass)*cos(beat*.19+i)-.77*leave
   const pitch=(.012+.017*effort)*sin(stride+.34)+.045*cos(beat*.38)-.087*leave-.052*turn
   obj.rotation.set(roll,yaw,pitch,'YXZ')
   obj.scale.setScalar(Math.min(compact?1.37:1.49,aspect*(compact?1.55:.898))*[1,.864,.84][i])
   obj.material.uniforms.t.value=t
   pose(bones,stride)
  })
  wake(p,t,cam,dolphins[0].obj,dolphins[0].bones,shared.resolution.value.y)
 }
 return {update}
}
