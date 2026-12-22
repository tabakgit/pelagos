import {seq,random,n,move,oval,p,g,line} from './paint'

const svg=(box:string,inside:string,cls:string,fit='xMidYMid slice')=>'<svg class="'+cls+'" viewBox="'+box+'" preserveAspectRatio="'+fit+'" aria-hidden="true">'+inside+'</svg>'
export function school(){
 const r=random(794)
 const fish=p('M0 0Q11 -7 18 -4L25 -8L24 -4L32 -1L40 -6L38 0L41 5L32 1L20 4L17 7L15 4Q5 3 0 0','currentColor')
 const shoal=(x:number,y:number,w:number,h:number,k:number,s:number)=>seq(k,()=>{
  const u=r()
  return move(fish,'translate('+n(x+w*u)+' '+n(y+h*(r()-.5)*Math.sin(Math.PI*u)+35*Math.sin(u*5))+') rotate('+n(r()*32-16)+') scale('+n(s*(r()+.51))+')')
 })
 return svg('0 0 1440 900',g(shoal(303,212,405,99,29,.43),'class="shoal"')+g(shoal(820,674,470,136,36,.58),'class="shoal" style="animation-delay:-10s"')+shoal(1094,192,263,95,10,.35),'school')
}
export function dust(){
 const r=random(943)
 return svg('0 0 1400 900',seq(3,i=>g(p(seq(98,()=>{
  const radius=n(.45+r()*1.15)
  return 'M'+n(r()*1400)+' '+n(r()*980)+'a'+radius+' '+radius+' 0 1 0 .01 0'
 }),'currentColor','opacity="'+(.4+i*.21)+'"'),'class="drift" style="animation-delay:-'+i*3+'s;animation-duration:'+(10+8*i)+'s"')),'dust')
}
export function reef(){
 const r=random(421)
 const fan=(x:number,y:number,scale:number)=>{
  const branch=(len:number,depth:number):string=>{
   const a=n((r()-.5)*len),b=n(-len)
   return line('M0 0q'+n(-a*.35)+' '+n(b/2)+' '+a+' '+b,'currentColor',depth*1.5+1)+
    (depth?seq(2,i=>move(branch(len*(.57+r()*.31),depth-1),'translate('+a+' '+b+') rotate('+n((i?1:-1)*(10+r()*43))+')')):'')
  }
  return move(branch(55,3),'translate('+x+' '+y+') scale('+scale+')')
 }
 const edge=()=>seq(27,i=>{
  const x=n(i*16),y=n(156+Math.sin(i*.29)*72+6*i+r()*17)
  const blade=n((r()-.42)*147),h=n(34+r()*145)
  return p('M'+x+' '+y+'q'+n(blade*.74)+' '+n(-h*.42)+' '+blade+' -'+h+'q'+n(-blade*.28)+' '+n(h*.46)+' '+n(21-blade)+' '+h+'L'+x+' 403Z','currentColor')
 })+p('M0 109Q44 99 102 174T248 227Q366 189 448 316Q505 301 673 362L900 409H0Z','currentColor')
 return svg('0 0 1440 400',g(edge()+move(edge(),'translate(1440 83) scale(-.9 .9)'),'color="#052a3c" opacity=".7"')+
  g(move(edge(),'translate(0 156) scale(.76)')+move(edge(),'translate(1440 43) scale(-1.2 1.1)')+fan(38,304,.96)+fan(1335,281,1.2)+fan(1127,383,.8),'color="#011624"')+
  g(move(edge(),'translate(0 169)')+move(edge(),'translate(1440 180) scale(-1 1)')+fan(239,377,.7)+fan(1410,211,1.57),'color="#000e1c"'),'reef','none')
}
export function trench(){
 const r=random(101)
 return svg('0 0 1440 820',seq(3,i=>{
 const edge=()=>p('M0 0'+seq(34,j=>'L'+n((146+j*9+r()*67)*(1.3-.37*i))+' '+n(24*j))+'V830H0Z','#010616')
 return g(edge()+move(edge(),'translate(1440 0) scale(-1 1)'),'opacity="'+(.34+i*.26)+'"')
 })+p('M0 614Q253 701 453 698T897 727Q1066 690 1440 671V820H0Z','#020813'),'trench','none')
}
