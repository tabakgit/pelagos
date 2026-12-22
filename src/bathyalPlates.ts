// Small, self-contained plates also used by the non-WebGL fallback.
export function bathyalPlate(id:string){
 const path=(d:string,color='url(#'+id+'-shade)',w=0)=>w?`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`:`<path d="${d}" fill="${color}"/>`
 const circle=(x:number,y:number,r:number,c:string)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
 const eye=(x:number,y:number,r:number)=>circle(x,y,r,'#a5cbd4')+circle(x,y,r*.84,'#030918')+circle(x-r*.27,y-r*.32,r*.19,'#e8fcff')
 const repeat=(n:number,fn:(j:number)=>string)=>Array.from({length:n},(_,j)=>fn(j)).join('')
 let art='',ink='526778',rim='acc9cc'
 if(id==='kasalot'){
  art=path('M52 305Q43 191 125 185C271 168 346 207 502 218Q561 224 624 177L668 230Q742 259 814 269L951 170Q950 273 872 301Q938 328 961 380L800 319Q719 325 534 407Q395 467 272 400Q175 395 90 364Z')+path('M71 342Q173 369 319 357M441 251l23 125m8-119 26 108m5-110 23 88','#233647',5)+path('M339 361Q346 467 493 488L414 366Z','#27394a')+eye(303,328,10)
 }else if(id==='devkalamar'){
  ink='ae483a';rim='ffc6ab'
  art=repeat(10,j=>path('M462 320 Q572 '+(169+j*31)+' 678 '+(226+j*24)+'T'+(j===2||j===8?973:804)+' '+(137+j*42),'#cf7061',j%3?12:7))+
  path('M28 312Q103 165 238 224L210 243Q357 223 398 260Q490 218 511 320Q493 403 390 381Q356 416 221 397L241 431Q131 492 28 312Z')+eye(442,301,51)
 }else if(id==='pelikan'){
  art=path('M93 238Q246 110 435 219C613 377 799 141 927 297Q806 173 674 277Q556 350 402 256Q376 501 90 469L382 264Z')+
  path('M106 459Q308 464 379 263L201 386Z','#9a4856')+eye(152,206,14)+circle(925,296,9,'#a9ffff')
 }else if(id==='erenna'){
  art=path('M492 70Q600 184 449 413L498 566','#ffc2a8',8)+repeat(19,j=>{
   const x=492+47*Math.sin(j*.35),y=67+j*25,s=j%2?1:-1
   return circle(x+17*s,y,27,'#e998996e')+circle(x,y,9,'#ffbea4')+(j<5?'':path('M'+x+' '+y+'q'+(140*s)+' -61 '+(214*s)+' 66','#e6c3b0',3)+circle(x+214*s,y+66,11,'#ff4a26'))
  })
 }else if(id==='kirmizifener'){
  ink='242439';rim='6b8491'
  art=path('M66 268Q240 142 612 262L702 180L759 273L925 201L862 303L949 390L769 339Q586 437 297 363Q111 413 77 389L256 346Z')+
   repeat(9,j=>path('M'+(103+j*15)+' 391l9 -46 4 44Z','#dddbc9'))+eye(195,264,29)+circle(199,308,15,'#ff3926')+circle(264,257,8,'#69edff')
 }else if(id==='kulakli'){
  ink='be5f54';rim='fccba9'
  art=path('M302 262Q121 316 96 95Q248 62 324 179C345 27 661 13 693 191Q794 62 903 101Q885 301 691 252L692 365L799 541Q689 462 607 552Q520 477 433 555Q341 483 229 517L291 367Z')+eye(361,262,40)+eye(629,261,40)+repeat(5,j=>path('M'+(328+83*j)+' 361l'+(-77+j*37)+' 152','#f3a883',11))
 }else if(id==='osedax'){
  art=path('M92 509Q162 368 672 409Q892 410 911 536L354 576Z','#a29976')+repeat(16,j=>{
   const x=173+41*j,h=107+83*Math.cos(j*4.51)
   return path('M'+x+' 471q-21 -45 12 -'+h,'#ede1b1',11)+repeat(4,k=>path('M'+(x+12)+' '+(471-h)+'q9 -79 '+(k*27-39)+' -126',k%2?'#eb7359':'#c64142',13))
  })
 }else if(id==='ucayak'){
  art=path('M118 196Q356 77 801 206L929 116L880 229L936 286L788 235Q312 335 118 196Z')+
   path('M414 241L246 567M436 231L501 548M822 226L902 561M319 222L70 71M329 231L63 102','#dad69b',8)+eye(216,191,10)
 }else if(id==='camsungeri'){
  ink='517885';rim='e3ecd8'
  art=repeat(3,i=>{
   const h=[.49,.63,1][i],x=[266,692,480][i]
   return '<g transform="translate('+x+' 578) scale('+h+')">'+
    path('M-62 0Q-182-369-134-509Q0-547 134-509Q188-280 62 0Z')+
    repeat(10,j=>path('M'+(-55+j*12)+' 0Q'+(-211+j*25)+'-264 '+(132-j*29)+'-507M'+(55-j*12)+' 0Q'+(211-j*25)+'-264 '+(-132+j*29)+'-507','#d1ded2',3))+
    repeat(10,j=>{const r=67+12*j-.43*j*j;return path('M-'+r+' -'+(j*49+10)+'q'+r+' 40 '+(r*2)+' 0','#f3e4c4',4)})+
    '<ellipse cy="-509" rx="134" ry="32" fill="#143846" stroke="#cfdbc9" stroke-width="11"/></g>'
  })
 }else if(id==='yilanyildizi'){
  ink='ba5831';rim='ffce8c'
  art='<g transform="translate(495 318) scale(1.28 .88)">'+repeat(5,i=>{
   let arm=''
   for(let j=0;j<32;j++){
    const x=51+8.2*j,y=.079*j*j+24*Math.sin(j*.183+i*.59),r=21-.56*j
    arm+=path('M'+x+' '+(y-r*1.65)+'l-6 '+(3.3*r),'#df945f',4)+circle(x,y,r,j%4?'#d5804c':'#9f402d')+circle(x,y-r*.25,r*.46,'#efb477')
   }
   return '<g transform="rotate('+(i*72+5)+')">'+arm+'</g>'
  })+circle(0,0,66,'url(#'+id+'-shade)')+repeat(5,i=>path('M0 0L'+(65*Math.cos(i*1.257))+' '+65*Math.sin(i*1.257),'#f7cf8f',6))+'</g>'
 }else if(id==='sincap'){
  ink='95588b';rim='edc3ce'
  art=path('M518 351C697 252 462 99 844 45C779 183 923 257 810 440Z')+
   path('M110 432C188 214 696 285 829 376Q970 440 790 488Q456 568 110 432Z')+
   repeat(21,i=>circle(192+i*31,447+51*Math.sin(.15*i),17,'#dfadc3'))+
   repeat(12,i=>path('M159 423Q103 442 '+(78+i*9)+' '+(466+40*Math.sin(.27*i)),'#ea7258',7))
 }else if(id==='farekuyruk'){
  ink='60574d';rim='c3c2aa'
  art=path('M211 253L315 92 320 231Q610 273 952 319Q514 356 303 434L269 328Z','#6e7a7c')+
   path('M65 320Q132 169 327 235C558 305 726 289 962 317Q647 337 304 401Q147 425 65 320Z')+
   path('M273 328Q348 454 495 449L322 317Z','#525357')+
   path('M80 339L167 355M242 265Q294 316 237 380M135 374Q130 400 148 428','#2d2928',5)+eye(170,290,39)
 }else if(id==='hendekkaridesi'){
  ink='ae4231';rim='ffad77'
  art=path('M269 291Q45 83 23 248M293 311Q36 209 74 480','#ffd599',4)+
   path('M743 302Q869 331 968 480L821 424L943 497Q733 455 712 353Z')+
   repeat(6,i=>'<g transform="rotate('+(i*6-7)+' '+(485+i*54)+' '+(274+i*i*2)+')"><ellipse cx="'+(485+i*54)+'" cy="'+(274+i*i*2)+'" rx="53" ry="'+(68-i*6)+'" fill="url(#'+id+'-shade)" stroke="#853425" stroke-width="4"/></g>')+
   repeat(8,i=>path('M'+(322+i*44)+' 314l-13 40 38 31 -65 '+(79-i*4),'#fba373',7))+
   path('M164 200L306 226Q475 137 495 307Q401 383 266 304Z')+eye(267,244,22)
 }else if(id==='atakama'){
  ink='ae7b6d';rim='f9dbba'
  art=repeat(4,j=>path('M'+(248+146*j)+' 270q37 -132 102 -149l-12 161Z'))+
   path('M83 354Q93 225 285 205Q836 136 911 346Q764 481 283 410Q91 427 83 354Z')+
   repeat(4,j=>path('M'+(202+170*j)+' 317q-31 113 -87 165q127 7 160 -143Z'))+
   repeat(8,j=>path('M156 377q-79 47 '+(-112+j*12)+' 91','#dd9d7d',9))
 }else if(id==='hendekanemonu'){
  ink='9f4c30';rim='f9b580'
  art=path('M423 572Q395 431 440 267L561 270Q589 414 584 572Z')+
   repeat(36,j=>{const a=j*Math.PI/18,x=Math.cos(a),y=Math.sin(a)
    return path('M500 272 Q'+(500+190*x)+' '+(20+64*y)+' '+(500+402*x)+' '+(216+155*y+46*Math.sin(j*4)),j%2?'#eeab77':'#c36c42',12-j%6)})+
   circle(500,263,68,'url(#'+id+'-shade)')+circle(500,261,21,'#692415')
 }else if(id==='ksenofiyofor'){
  ink='836141';rim='dac49c'
  art=repeat(9,j=>'<g transform="translate(491 523) rotate('+(j*16-64)+') scale(1 '+(.73+.22*Math.cos(j*4.3))+')">'+
   path('M-16 16Q-138-69 -75-278Q-130-419-37-451Q39-494 93-365Q127-301 53-249Q122-129 26 13Z')+
   repeat(9,k=>path('M-66 '+(-66-38*k)+'q72 -54 132 -4','#dac399',6)+path('M'+(k*14-51)+' -56q-31 -191 2 -351','#c7ab80',5))+'</g>')
 }else return
 return `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="448" viewBox="0 0 1000 640"><defs><linearGradient id="${id}-shade" x2="0" y2="1"><stop stop-color="#${rim}"/><stop offset=".43" stop-color="#${ink}"/><stop offset=".79" stop-color="#${ink}"/><stop offset="1" stop-color="#${rim}"/></linearGradient></defs>${art}</svg>`
}
