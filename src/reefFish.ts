import * as T from 'three'
import {Sculpture} from './sculpture'
import {silverside,startle} from './silver'
import {reefFrame} from './reefLight'

export function reefFish(uniforms:Record<string,T.IUniform>){
 const shape=silverside(true)
 const batch=new T.InstancedBufferGeometry()
 batch.setIndex(shape.index)
 for(const [name,a] of Object.entries(shape.attributes))batch.setAttribute(name,a)
 const rng=new Sculpture(),group=[]
 for(let i=0;i<52;i++)group.push(i%5,rng.roll(),rng.roll(),rng.roll())
 batch.setAttribute('shoal',new T.InstancedBufferAttribute(new Float32Array(group),4))
 batch.instanceCount=group.length/4
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
  vertexShader:reefFrame+startle+`
   attribute vec4 shoal;
   attribute float membrane;
   varying vec3 body,N;
   varying float seed,veil,depth;
   mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
   void main(){
    float lane=shoal.x;
    float side=mod(lane,2.)>.5?-1.:1.;
    seed=shoal.w;veil=membrane;
    float d=9.38+lane*2.23+2.39*(shoal.y-.5)+.22*cos(t*.83+lane*6.+shoal.z*2.);
    float offset=t*.62+lane*3.+.63*shoal.y+.84*seed;
    float leave=smoothstep(.23+lane*.71,3.41+lane*.71,track);
    float swim=.35+.65*leave;
    float reach=.79+1.56*leave+.36*sin(offset);
    float x=side*((.346*d-reach)+(seed-.5)*1.66);
    float bolt=smoothstep(2.49+seed,6.07+seed,track);
    if(lane==1.||lane==2.)x-=side*bolt*(3.73+seed);
    x+=.28*sin(1.43*offset+shoal.z*5.)+.28*(shoal.y-.5);
    float y=.59+shoal.z*1.09+.61*sin(lane*1.79+shoal.y)+.41*swim*sin(offset*1.41)+.45*leave;
    vec3 at=vec3(x*ratio,max(.48,y),d);
    at.y+=.084*current(at)+.138*sin(t*1.46+shoal.y*18.);
    at.x+=.14*sin(t*.83+lane);
    vec3 origin=reefView(at);
    vec3 kick=startle(origin,t,seed);
    origin.xy+=kick.xy*.67;
    origin.y=max(origin.y,reefView(vec3(at.x,.42,at.z)).y);
    vec3 p=position;
    body=p;
    float tail=smoothstep(-.21,.55,p.x);
    float rate=10.+seed*3.;
    float beat=t*rate+seed*53.-p.x*5.+2.7*kick.z;
    p.z+=(.134+.063*kick.z)*tail*tail*sin(beat);
    p.z+=membrane*position.z*.24*cos(t*7.1+seed*49.);
    p.y*=1.49+.42*seed;
    p.z*=1.21;
    vec3 n=normal;
    n.xz=rot(-.46*tail*cos(beat))*n.xz;
    float turn=side*.94*kick.z+.64*sin(offset+.32*shoal.z)+(side<0.?3.14159:0.);
    mat2 yaw=rot(turn),roll=rot(kick.z*(seed-.5)*2.+.28*sin(t*.93+seed*6.));
    mat2 pitch=rot(4.8*kick.y/origin.z-.13*cos(offset*1.41)-.074*sin(offset*3.));
    p.yz=roll*p.yz;n.yz=roll*n.yz;
    p.xy=pitch*p.xy;n.xy=pitch*n.xy;
    p.xz=yaw*p.xz;n.xz=yaw*n.xz;
    vec3 v=origin+p*(.214+.31*fract(seed*7.27))*mix(1.,.58,narrow());
    depth=-v.z;N=n;
    gl_Position=projectionMatrix*vec4(v,1.);
   }`,
  fragmentShader:`
   varying vec3 body,N;
   varying float seed,veil,depth;
   void main(){
    vec3 n=normalize(N);
    if(!gl_FrontFacing)n=-n;
    float x=body.x,y=body.y;
    float a=fwidth(y)*.49;
    float stripe=smoothstep(.32,.65,cos(x*27.+y*5.));
    vec3 gold=vec3(.971,.584,.083);
    vec3 skin=seed<.38?vec3(.083,.37,.736):seed<.73?vec3(.971,.367,.065):vec3(.847,.843,.693);
    skin=mix(skin,gold,smoothstep(.18,.31,x));
    if(seed>.73)skin*=1.-.89*stripe;
    if(seed<.38)skin+=vec3(.069,.258,.32)*(1.-smoothstep(.0,.019+a,abs(y-.021)));
    skin*=.58-.16*veil+.39*max(0.,n.y)+.066*cos(97.*x+13.*y);
    skin+=vec3(.19,.231,.214)*(1.-smoothstep(-.045,.05,y));
    skin*=1.-.59*(1.-smoothstep(.001,.012+a,abs(x+.245+4.9*y*y)));
    skin+=.19*exp(-abs(y+.01+.03*x)*138.);
    skin*=.85+.15*sin(x*18.+13.*y);
    float eye=length(body.xy-vec2(-.375,.02));
    skin+=.28*(1.-smoothstep(.017,.029+a,eye));
    skin=mix(vec3(.007,.024,.032),skin,smoothstep(.009,.018+a,eye));
    skin+=vec3(.244,.389,.414)*pow(max(.0,dot(n,normalize(vec3(-.37,.62,1.)))),14.);
    gl_FragColor=vec4(mix(skin,vec3(.012,.254,.316),.17+.66*smoothstep(3.,19.,depth)),1.);
   }`})
 const mesh=new T.Mesh(batch,mat)
 mesh.frustumCulled=false
 return mesh
}
