// A lightweight point rendering of the humpback, independent of the WebGL
// context being prepared. Model units run from the rostrum to the flukes.
const {sin,cos,PI,abs,pow,min,max}=Math
const circle=2*PI
const clamp=(u:number)=>max(0,min(1,u))
const smooth=(v:number)=>{const u=clamp(v);return u*u*(3-2*u)}
const sections=[
 [-5.46,.24,.023,.098],[-5.33,.241,.259,.507],[-4.94,.238,.407,.807],
 [-4.35,.209,.503,.962],[-3.37,.164,.709,1.049],[-2.76,.184,.883,1.09],
 [-2.24,.131,1.009,1.082],[-1.54,.066,1.146,1.129],[-.44,.012,1.203,1.132],
 [.738,-.042,1.068,.979],[1.744,-.033,.892,.741],[2.578,-.022,.729,.533],
 [3.51,-.094,.562,.382],[4.6,-.19,.355,.215],[5.327,-.17,.262,.204],[5.898,-.134,.119,.243]
]
function sample(u:number,k:number){
 const p=u*(sections.length-1),i=Math.floor(p),v=p-i
 const l=sections[max(i-1,0)][k],a=sections[i][k],b=sections[min(i+1,sections.length-1)][k],r=sections[min(i+2,sections.length-1)][k]
 return a+.5*v*(b-l+v*(2*l-5*a+4*b-r+v*(3*a-3*b+r-l)))
}

let viewWidth=1,viewHeight=1
function luminousWhale(){
 const density=viewWidth<700?.49:1
 let seed=89828
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const points:number[]=[]
 function add(x:number,y:number,z:number,light:number,fin=0){
  points.push(x,y,z,light*(.16+random()**2*1.79),fin,random(),random(),random())
 }
 // More light on the spine, the ventral grooves and the leading edges.
 for(let i=0;i<30500*density;i++){
  const u=random(),a=random()*circle
  const x=sample(u,0),y=sample(u,1),h=sample(u,2),w=sample(u,3)
  let light=.43+.62*max(0,cos(a))+.16*sin(11*u+a)
  if(u<.34&&a>1.5)light+=.28
  if(u<.35&&abs(a-1.47-.28*sin(u*9))<.041)light=2.42
  if(a>1.78&&a<4.53&&u<.61)light+=.19+1.3*pow(.5+.5*cos(a*55+x*.64),9)
  add(x,y+h*cos(a),w*sin(a),light)
 }
 for(const side of [-1,1]){
  for(let i=0;i<3700*density;i++){
   const u=random(),v=random(),lobe=sin(u*PI)
   const x=-1.92+3.36*pow(u,1.6)+v*(1-u)*(1.31+.38*lobe)+.043*cos(61*u)*(1-v)
   add(x,-.26-.64*sin(u*2.14)+.09*cos(v*PI),side*(.844+3.43*u),(.48+1.37*pow(1-v,6))*(side<0?.3:1),1)
   if(i>=2200*density)continue
   const f=random()
   const edge=4.97+.43*u+.37*u*u+.88*u**4
   const back=5.898+.032*sin(u*PI*2)+.752*u**5
   add(edge+f*(back-edge),-.17+.46*u*u+.068*sin(PI*f),2.31*u*side,.49+1.17*pow(1-f,5),2)
  }
 }
 for(let i=0;i<680*density;i++){
  const u=random(),v=random()
  add(1.51+1.61*u+.18*v,.808-.21*u+u*(1-v)*.68,v*.07,.54+.87*(1-v))
 }
 for(let i=0;i<1150*density;i++){
  const a=random()*circle,u=random()*.317+.021
  const y=sample(u,1),lip=1.32+.37*sin((u-.01)*7.6)
  add(sample(u,0),y+sample(u,2)*cos(lip)-.065,sample(u,3)*sin(lip),.69)
  if(i<260*density)add(-2.14+.076*cos(a),.22+.051*sin(a),1.1,1.69)
 }
 const cloud=new Float32Array(points)
 // Precompute soft point-spread kernels. Writing to one transferable RGBA
 // buffer avoids activating the browser's GPU compositor for each spark.
 const glow=Array.from({length:24},(_,index)=>{
  const r=index+1
  const values=[]
  for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
   const d=Math.hypot(x,y)/r
   if(d<1)values.push(x,y,(1-d)**2/(1+21*d*d))
  }
  return new Float32Array(values)
 })
 const sparks=new Float32Array(2100)
 const motes=Float32Array.from({length:4600},random)
 let w=0,h=0,width=0,height=0,bounds=0,ratio=1
 const size=()=>{
  width=viewWidth;height=viewHeight
  ratio=min(2,Math.sqrt((width<700?760000:1450000)/(width*height)))
  w=Math.round(viewWidth*ratio)
  h=Math.round(viewHeight*ratio)
  bounds=min(w*(width<700?.064:.056),h*.082)
 }
 size()
 let tilt=0
 return (t:number,out:number,aim:number,buffer?:ArrayBuffer)=>{
  if(viewWidth!==width||viewHeight!==height)size()
  const data=new Uint8ClampedArray(buffer?.byteLength===w*h*4?buffer:new ArrayBuffer(w*h*4))
  tilt+=.062*(aim-tilt)
  const roll=.609+.128*sin(t*.63)+tilt,c=cos(roll),s=sin(roll)
  const sway=.158+.085*sin(.79*t),ca=cos(sway),sa=sin(sway)
  const unit=bounds*(.982+.033*sin(t*.39)+.41*out)
  data.fill(0)
  const centerX=w*(.532+.012*sin(.63*t)),centerY=h*(.42+.011*sin(.85*t))
  const dot=(x:number,y:number,energy:number)=>{
   if(x<1||y<1||x>=w-2||y>=h-2||energy<2)return
   const i=(Math.floor(x)+Math.floor(y)*w)*4
   const f=x-Math.floor(x),v=y-Math.floor(y)
   for(let k=0;k<2;k++){
    const a=i+4*w*k,b=energy*(k?v:1-v)
    const left=a+3,right=a+7
    data[left]+=b*(1-f)
    data[right]+=b*f
    data[a]=min(243,44+data[left]*.67);data[a+1]=min(249,172+data[left]*.34);data[a+2]=255
    data[a+4]=min(243,44+data[right]*.67);data[a+5]=min(249,172+data[right]*.34);data[a+6]=255
   }
  }
  let count=0
  const tail=sin(t*1.67+.31),flap=sin(t*1.49)
  for(let j=0;j<cloud.length;j+=8){
   const x=cloud[j],z=cloud[j+2],fin=cloud[j+4]
   const a=cloud[j+5],b=cloud[j+6],n=cloud[j+7]
   const arm=fin===1?clamp((abs(z)-.82)/3.38):0
   const weight=smooth((x-.16)/5.8)
   const y=cloud[j+1]+weight*(.41+1.12*tail-.51*cos(t*1.67)*x*.16)+arm*(.43*flap-.28)
   const depth=y*s+z*c
   const rise=y*c-z*s
   const perspective=unit*22/(22-depth)
   const brightness=cloud[j+3]*(.77+.23*depth)
   const pulse=max(0,1-abs(x-(6.7-(t*.52%1)*13.9))*.73)
   // A few points continuously peel off in the wake.
   const drifting=smooth((n-.93)*14.29)
   const scatter=(1-smooth(t*1.79+.42-.21*n))*.94+out*(1+2*n)+drifting*.73
   const u=ca*x+sa*rise+scatter*(a*4-1.12)
   const v=ca*rise-sa*x+scatter*(b*3-1.5)
   const px=centerX-u*perspective
   const py=centerY-v*perspective
   const energy=(193+215*pulse)*brightness*(1-.57*drifting)*(1-.46*out)
   if(count<sparks.length&&energy>112&&a>.965){
    sparks[count++]=px;sparks[count++]=py
    sparks[count++]=(.33+.67*pulse)*(.54+.46*sin(t*3.17+45*n))
   }
   dot(px,py,energy)
   if(energy>196){dot(px+1,py,energy*.33);dot(px,py+1,energy*.34)}
  }
  for(let k=0;k<count;k+=3){
   const power=sparks[k+2],radius=min(24,Math.ceil((3+power*15)*ratio))
   if(power<.08)continue
   const x=Math.floor(sparks[k]),y=Math.floor(sparks[k+1])
   if(x<radius||y<radius||x>=w-radius||y>=h-radius)continue
   const kernel=glow[radius-1]
   for(let j=0;j<kernel.length;j+=3){
    const f=power*kernel[j+2]
    if(f<.005)continue
    const i=(x+kernel[j]+(y+kernel[j+1])*w)*4
    const alpha=data[i+3]
    data[i]=min(251,10+alpha*.69+86*f)
    data[i+1]=min(255,153+alpha*.39+115*f)
    data[i+2]=255
    data[i+3]+=f*342
   }
  }
  for(let i=0;i<motes.length;i+=4){
   const d=motes[i+2],r=motes[i+3]
   const x=((motes[i]+t*(.004+d*.012))%1)*w
   const y=((motes[i+1]+1-(t*.019*d)%1)%1)*h
   const a=(.1+.59*r**4)*(.55+.45*sin(2.74*t+i))*smooth(min(y,h-y)/(.16*h))
   dot(x,y,a*226)
   if(d>.83){dot(x+1,y,a*146);dot(x,y+1,a*148)}
  }
  self.postMessage({pixels:data.buffer,w,h},{transfer:[data.buffer]})
 }
}

// One outstanding frame at most. The main thread returns the same buffer
// after presenting it, so a delayed frame never creates a backlog.
let paint:ReturnType<typeof luminousWhale>|undefined
self.onmessage=({data})=>{
 viewWidth=data.width
 viewHeight=data.height
 paint??=luminousWhale()
 paint(data.time,smooth(data.out),data.aim,data.pixels)
}
export {}
