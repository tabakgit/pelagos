// All drawings use the same 1000 × 640 coordinate system.
export const seq=(n:number, draw:(i:number)=>string)=>Array.from({length:n},(_,i)=>draw(i)).join('')
export function random(seed:number){return ()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296}
export const n=(v:number)=>+v.toFixed(1)
export const p=(d:string,fill:string,extra='')=>'<path d="'+d+'" fill="'+fill+'" '+extra+'/>'
export const line=(d:string,color:string,w=2,opacity=1,extra='')=>p(d,'none','stroke="'+color+'" stroke-width="'+w+'" opacity="'+opacity+'" '+extra)
export const oval=(x:number,y:number,rx:number,ry:number,color:string,op=1,extra='')=>'<ellipse cx="'+n(x)+'" cy="'+n(y)+'" rx="'+n(rx)+'" ry="'+n(ry)+'" fill="'+color+'" opacity="'+op+'" '+extra+'/>'
export const g=(content:string,attr:string)=>'<g '+attr+'>'+content+'</g>'
export const move=(content:string,t:string)=>g(content,'transform="'+t+'"')
export const motion=(content:string,cls:string,x:number,y:number,delay=0)=>g(content,'class="'+cls+'" style="transform-origin:'+x+'px '+y+'px;animation-delay:'+delay+'s"')
export const paint=(id:string)=>'url(#_'+id+')'
export function grad(name:string,colors:string,dir='v'){
  const c=colors.split(' ')
  const stops=c.map((v,i)=>'<stop offset="'+n(i/(c.length-1)*100)+'%" stop-color="#'+v.slice(0,6)+'" stop-opacity="'+(v.slice(6)||'1')+'"/>').join('')
  return dir==='r'?'<radialGradient id="_'+name+'">'+stops+'</radialGradient>':'<linearGradient id="_'+name+'" x2="'+(dir==='v'?0:1)+'" y2="'+(dir==='h'?0:1)+'">'+stops+'</linearGradient>'
}
export const mask=(name:string,path:string,art:string)=>'<clipPath id="_'+name+'"><path d="'+path+'"/></clipPath>'+g(art,'clip-path="'+paint(name)+'"')
export const eye=(x:number,y:number,r:number,c='76cfde')=>move(
 oval(0,1,1.24,1.24,'#06182b',.6)+oval(0,0,1.1,1.1,'#'+c)+oval(.02,.04,.97,.96,'#0b2937')+oval(-.1,.12,.84,.84,'#010817')+oval(-.36,-.46,.26,.19,'#fff')+oval(.12,-.54,.09,.09,'#defeff')+line('M-.7 .68Q0 1.13 .52 .75','#'+c,.08,.8),'translate('+x+' '+y+') scale('+r+')')
export const glow=(x:number,y:number,r:number,c='#ccffff')=>oval(x,y,r,r,paint('shine'))+oval(x,y,r*.12,r*.12,c)
export function frame(id:string,art:string){
 const inner=grad('shine','94ffff.94 46ecff.23 15d1fe.06 18bded0','r')+art
 return '<svg viewBox="0 0 1000 640" fill="none" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">'+inner.replaceAll('"_','"'+id+'-').replaceAll('#_', '#'+id+'-')+'</svg>'
}
