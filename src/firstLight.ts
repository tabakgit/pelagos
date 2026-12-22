import Echo from './echo?worker&inline'

// The first sweep is timed from the frames actually shown. A slow startup
// cannot consume the whale's screen time before its first frame exists.
function luminousWhale(canvas:HTMLCanvasElement,signal:AbortSignal,formed:()=>void,lit:()=>void){
 const ctx=canvas.getContext('2d',{alpha:true,willReadFrequently:true})
 if(!ctx||!window.Worker){formed();return ()=>{}}
 let worker:Worker
 try{worker=new Echo()}catch{formed();return ()=>{}}
 let animation=0,last=0,elapsed=0,aim=0,exit=0
 let pixels:ArrayBuffer|undefined,litOnce=false,complete=false
 function tick(now:number){
  if(signal.aborted)return
  if(now-last<22){animation=requestAnimationFrame(tick);return}
  elapsed+=last?Math.min(50,now-last):0
  last=now
  const out=exit?Math.max(0,now-exit)/840:0
  worker.postMessage({width:innerWidth,height:innerWidth<=700?Math.min(innerHeight,innerWidth*1.05):innerHeight,time:elapsed*.001,out,aim,pixels},pixels?[pixels]:[])
  pixels=undefined
 }
 worker.onmessage=({data})=>{
  if(signal.aborted)return
  const {w,h}=data
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  pixels=data.pixels as ArrayBuffer
  ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels),w,h),0,0)
  if(!litOnce&&elapsed>=850){litOnce=true;lit()}
  if(!complete&&elapsed>=1800){complete=true;formed()}
  animation=requestAnimationFrame(tick)
 }
 function stop(){
  cancelAnimationFrame(animation)
  worker.terminate()
 }
 worker.onerror=()=>{stop();formed()}
 window.addEventListener('pointermove',e=>{aim=(e.clientY/innerHeight-.5)*.32},{signal,passive:true})
 signal.addEventListener('abort',stop)
 // Wait for the browser to present the sonar background before uploading
 // the first full canvas. On cold GPUs both can otherwise block each other.
 if(window.PerformanceObserver?.supportedEntryTypes?.includes('paint')){
  const first=new PerformanceObserver(()=>{
   first.disconnect()
   animation=requestAnimationFrame(tick)
  })
  first.observe({type:'paint',buffered:true})
  signal.addEventListener('abort',()=>first.disconnect())
 }else animation=requestAnimationFrame(tick)
 return ()=>{exit=performance.now()}
}

export function firstLight(reduced:MediaQueryList){
 const root=document.documentElement,cover=document.getElementById('first-light')!
 const life=new AbortController()
 const options={signal:life.signal}
 const playing=root.classList.contains('booting')&&!scrollY&&!location.hash&&!reduced.matches
 const active=cover.querySelector('b')!,state=cover.querySelector('[role=status]')!
 const skip=cover.querySelector('button')!
 let closed=false,leaving=false,deadline=0
 let release!:()=>void,surfaceReady!:()=>void
 const sweep=new Promise<void>(resolve=>release=resolve)
 const live=new Promise<void>(resolve=>surfaceReady=resolve)
 const disperse=playing?luminousWhale(cover.querySelector('canvas')!,life.signal,release,()=>stage(3)):()=>{}
 const guard=window.setTimeout(release,5200)
 function remove(){
  if(closed)return
  closed=true
  clearTimeout(deadline)
  life.abort()
  clearTimeout(guard)
  release()
  surfaceReady()
  root.classList.remove('booting','breaking')
  cover.remove()
 }
 let currentStage=0
 const stage=(i:number)=>{
  if(closed||leaving||i<currentStage)return
  currentStage=i
  cover.style.setProperty('--done',[7,26,54,78,100][i]+'%')
  active.textContent='0'+Math.min(4,i+1)
  state.textContent=['Okyanus yükleniyor','Yüzey hazırlanıyor','Ufuk beliriyor','Gün doğuyor','Yüzey hazır'][i]
 }
 const reveal=async()=>{
  await sweep
  if(closed||leaving)return
  // Let the whale finish its first pass before linking the water shaders.
  // The exit animation reveals a live frame, with a bounded wait on slow GPUs.
  let safety=0
  await Promise.race([live,new Promise<void>(done=>{safety=window.setTimeout(done,4200)})])
  clearTimeout(safety)
  if(closed||leaving)return
  if(scrollY||reduced.matches||document.hidden){remove();return}
  stage(4)
  leaving=true
  clearTimeout(deadline)
  disperse()
  root.classList.add('breaking')
  cover.addEventListener('animationend',e=>{if(e.animationName==='sea-open')remove()},options)
  deadline=window.setTimeout(remove,1350)
 }
 if(!playing)remove()
 else{
  // Direct navigation and restoring a scroll position bypass the cover.
  skip.addEventListener('click',remove,options)
  window.addEventListener('keydown',e=>{
   if(['Escape','Tab','ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))remove()
  },options)
  window.addEventListener('scroll',()=>{if(scrollY)remove()},{...options,passive:true})
  reduced.addEventListener('change',remove,options)
  window.addEventListener('pagehide',remove,options)
  deadline=window.setTimeout(remove,24000)
 }
 return {stage,reveal,remove,sweep,surfaceReady}
}
