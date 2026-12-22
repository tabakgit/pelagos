import {random} from './paint'

// School, marine snow and bioluminescent wakes share a single canvas.
// Each particle has a persistent depth, so reversing the scroll reveals the same water.
export class Current{
 private canvas=document.createElement('canvas')
 private ctx=this.canvas.getContext('2d')!
 private w=0
 private h=0
 private m=0
 private position=0
 private still=false
 private frame=0
 private last=0
 private time=0
 private pointer={x:-9999,y:-9999,t:0}
 private streaks:{x:number,y:number,vx:number,vy:number,life:number}[]=[]
 private rings:{x:number,y:number,life:number}[]=[]
 private rnd=random(384)
 private particles=Array.from({length:145},()=>({x:this.rnd(),y:this.rnd(),z:this.rnd(),phase:6.28*this.rnd()}))
 constructor(){
  this.canvas.className='current'
  document.querySelector('.ocean')!.insertBefore(this.canvas,document.querySelector('.dust'))
  window.addEventListener('resize',this.resize)
  window.addEventListener('pointermove',this.touch,{passive:true})
  window.addEventListener('pointerdown',this.touch,{passive:true})
  document.addEventListener('visibilitychange',()=>this.wake())
 }
 private resize=()=>{
  const scale=Math.min(1.4,devicePixelRatio,1500/innerWidth)
  this.w=innerWidth;this.h=innerHeight
  this.canvas.width=this.w*scale;this.canvas.height=this.h*scale
  this.ctx.setTransform(scale,0,0,scale,0,0)
 }
 private touch=(e:PointerEvent)=>{
  if(this.still||(e.target as Element).closest('button,dialog,nav'))return
  const x=e.clientX,y=e.clientY
  this.pointer={x,y,t:this.time}
  const ping=e.type==='pointerdown'
  if(ping){
   this.rings.push({x,y,life:1})
   if(this.rings.length>4)this.rings.shift()
  }
  for(let i=0;i<(ping?22:2)&&this.streaks.length<85;i++){
   this.streaks.push({x,y,vx:(this.rnd()-.5)*61,vy:-4-this.rnd()*54,life:.5+this.rnd()*.5})
  }
  this.wake()
 }
 update(m:number,t:number,still:boolean){
  this.m=m;this.position=t;this.still=still
  if(still){
   this.rings=[];this.streaks=[]
   if(this.w)this.ctx.clearRect(0,0,this.w,this.h)
  }else if(t>0)this.wake()
 }
 private wake(){
  if(!this.frame&&!document.hidden&&!this.still)this.frame=requestAnimationFrame(this.paint)
 }
 private paint=(now:number)=>{
  this.frame=0
  if(this.still||document.hidden)return
  if(now-this.last<30){this.wake();return}
  if(!this.w)this.resize()
  const dt=Math.min(.06,(now-this.last)/1000)
  this.last=now;this.time+=dt
  const {ctx:c,w,h,m,position:s,time:t,pointer}=this
  const {sin,cos,PI}=Math
  c.clearRect(0,0,w,h)
  const amount=Math.min(1,s)
  const blue=m<1500?'#acfaff':m<4000?'#83abff':'#8ffff1'
  c.fillStyle=blue
  if(s>.005){
   if(m>3900&&m<6000||m>8750)this.floor()
   for(const {x,y,z,phase} of this.particles){
    const px=x*w+sin(t*.38+phase)*27
    const py=((y+100+t*.003*(z+.2)-s*(.15+z*z*.54))%1)*(h+52)-26
    const distance=Math.hypot(px-pointer.x,py-pointer.y)
    const intensity=Math.max(0,1-distance/220)*Math.max(0,1-(t-pointer.t)*.42)
    const radius=(.35+z*z*1.55)*(1+intensity*1.8)
    const luminance=.48+.34*sin(phase+t*z*1.75)
    c.globalAlpha=amount*Math.min(1,luminance+intensity)
    c.fillStyle=blue
    c.beginPath();c.arc(px,py,radius,0,2*PI);c.fill()
    if(z>.84||intensity>.1){
      c.globalAlpha*=.21
      c.beginPath();c.arc(px,py,radius*3.1,0,2*PI);c.fill()
    }
   }
   if(m<1100)this.fish()
  }
  for(const point of this.streaks){
   point.x+=point.vx*dt;point.y+=point.vy*dt;point.life-=dt*.8
   c.fillStyle=blue
   c.globalAlpha=Math.max(0,point.life*.68)
   c.beginPath();c.arc(point.x,point.y,.5+point.life*1.7,0,PI*2);c.fill()
   c.globalAlpha*=.18
   c.beginPath();c.arc(point.x,point.y,3+point.life*3,0,PI*2);c.fill()
  }
  for(const pulse of this.rings){
   pulse.life-=dt*.6
   c.lineWidth=1;c.strokeStyle=blue
   for(let j=1;j<=3;j++){
    c.globalAlpha=Math.max(0,pulse.life*.54/j)
    c.beginPath();c.arc(pulse.x,pulse.y,(1-pulse.life)*260/j,0,PI*2);c.stroke()
   }
  }
  c.globalAlpha=1
  this.rings=this.rings.filter(p=>p.life>0)
  this.streaks=this.streaks.filter(p=>p.life>0)
  if(s>.005||this.rings.length||this.streaks.length)this.wake()
 }
 private fish(){
  const {ctx:c,w,h,m,position:s,time:t,pointer}=this
  const {sin,cos,PI}=Math
  const q=Math.min(1,s,1-m/1100)
  for(let i=0;i<44;i++){
   const a=this.particles[i]
   const u=((a.x*.6+12+t*.021+s*.29)%1.52)-.23
   const x=u*w
   const y=h*(.61+sin(u*5+s*.85)*.19+(a.y-.5)*.26)+cos(t*.86+a.phase)*12
   const dx=x-pointer.x,dy=y-pointer.y
   const avoid=Math.max(0,1-Math.hypot(dx,dy)/180)*Math.max(0,1-(t-pointer.t)*.4)
   const size=(.18+a.z*.65)*Math.min(w/850,1)
   c.save();c.translate(x+dx*avoid,y+dy*avoid)
   c.rotate(.35*cos(u*5+s*.85)+sin(t*3+a.phase)*.07+avoid*dy*.02)
   c.scale(size,size)
   c.globalAlpha=q*.44
   c.fillStyle='#000e22'
   c.beginPath();c.moveTo(17,0);c.quadraticCurveTo(5,-10,-13,0);c.quadraticCurveTo(6,8,17,0)
   c.lineTo(15,0);c.moveTo(-10,0);c.lineTo(-20+2*cos(t*5),5);c.lineTo(-20+2*cos(t*5),-5);c.closePath();c.fill()
   if(m>260){c.fillStyle='#9ef5ff';c.beginPath();c.arc(6,2,1.6,0,PI*2);c.fill()}
   c.restore()
  }
 }
 private floor(){
  const {ctx:c,w,h,m,time:t}=this
  const {sin,cos}=Math
  const rise=m>8750?Math.min(1,(m-8750)/2140):Math.min(1,(m-3900)/780,(6000-m)/940)
  c.globalAlpha=1
  for(let i=0;i<3;i++){
   c.fillStyle=['#09223b','#05192d','#020c1f'][i]
   c.beginPath();c.moveTo(0,h)
   for(let x=0;x<w+12;x+=8){
    const f=x/w+i*.57+rise*.12
    const y=h*(1.1-rise*(.35-i*.066+.063*cos(f*8)+.026*sin(f*19)+.012*cos(f*45)+.005*sin(f*245)))
    c.lineTo(x,y)
   }
   c.lineTo(w,h);c.closePath();c.fill()
  }
  if(m<6000){
   const coral=(x:number,y:number,size:number)=>{
    c.strokeStyle='#285068';c.lineWidth=size*.063;c.lineCap='round'
    for(let i=-5;i<6;i++){
     const tx=x+i*size*.11+sin(t*.48+i)*3,ty=y-size*(.65+.32*cos(i*7.3))
     c.beginPath();c.moveTo(x+i*size*.035,y);c.quadraticCurveTo(x,y-size*.42,tx,ty);c.stroke()
     c.fillStyle='#c57862';c.beginPath();c.arc(tx,ty,size*.045,0,6.29);c.fill()
    }
   }
   coral(w*.83,h*(1.12-.22*rise),Math.min(90,w*.11))
   coral(w*.15,h*(1.16-.21*rise),Math.min(110,w*.13))
  }
 }
}
