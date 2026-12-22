// Surface-gradient bump mapping in the deformed frame. Pigment and relief
// are sampled in rest coordinates, so the detail travels with the animal.
export const detailNoiseGLSL=`
float dermHash(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
 a+=dot(a,a.yzx+19.19);
 return fract((a.x+a.y)*a.z);
}
float dermNoise(vec2 q){
 vec2 i=floor(q),f=fract(q);
 f=f*f*(3.-2.*f);
 return mix(mix(dermHash(i),dermHash(i+vec2(1,0)),f.x),
            mix(dermHash(i+vec2(0,1)),dermHash(i+1.),f.x),f.y);
}
`
export const dermisGLSL=detailNoiseGLSL+`
vec3 hideDetail(vec3 p){
 vec2 a=vec2(p.x-.32*p.z,p.y+.63*p.z);
 vec2 b=vec2(p.z-.39*p.y,p.x+.32*p.y);
 float m=dermNoise(a*3.7)*.67+dermNoise(b*8.2)*.33;
 float fine=.53*dermNoise(a*27.+m)+.47*dermNoise(b*47.+m*2.);
 float pores=dermNoise((a+vec2(.31,-.46)*b.yx)*121.+fine);
 float footprint=max(length(dFdx(p)),length(dFdy(p)));
 fine=mix(fine,.5,smoothstep(.014,.057,footprint));
 pores=mix(pores,.5,smoothstep(.004,.016,footprint));
 return vec3(m,fine,pores)-.5;
}
vec3 relief(vec3 n,vec3 p,float h){
 vec3 dx=dFdx(p),dy=dFdy(p);
 vec3 a=cross(dy,n),b=cross(n,dx);
 float det=dot(dx,a);
 vec3 slope=(a*dFdx(h)+b*dFdy(h))*sign(det)/max(abs(det),1.e-9);
 return normalize(n-slope*inversesqrt(1.+dot(slope,slope)*9.));
}
// GGX distribution with a Schlick Fresnel term for the film of seawater.
float wetHighlight(vec3 n,vec3 v,vec3 l,float roughness){
 vec3 h=normalize(v+l);
 float nv=clamp(dot(n,v),.002,1.);
 float nl=clamp(dot(n,l),.0,1.);
 float nh=clamp(dot(n,h),.0,1.);
 float vh=clamp(dot(v,h),.0,1.);
 float a=roughness*roughness,a2=a*a;
 float f=.021+.979*pow(1.-vh,5.);
 float d=1.+nh*nh*(a2-1.);
 float g=nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2);
 return min(2.2,f*nl*a2/(6.283185*d*d*max(.0001,g)));
}
`
