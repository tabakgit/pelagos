import {p,line,oval,seq,grad,paint as c,random,move,motion,mask,n,eye,g} from './paint'

// The three surface animals are also used as zoomable plates in the atlas.
function humpback(){
 const r=random(912)
 const body='M170 111Q135 84 180 76Q187 67 201 71C257 54 326 90 389 135C469 188 493 296 552 376Q607 446 642 538L718 629L438 668C419 584 379 528 304 435C245 364 210 301 193 222Q165 171 170 111Z'
 const throat='M163 89C229 125 245 231 361 275Q429 296 455 365C490 497 509 529 628 690L273 717L108 235Z'
 const fin='M438 323C503 303 569 356 613 377Q657 394 695 390Q715 390 710 402Q747 398 742 409Q778 407 774 419Q820 422 807 434Q841 440 853 459C751 487 643 456 564 436Q481 414 432 368Z'
 const away='M270 312C261 385 204 466 131 506Q114 526 77 529Q145 467 159 395Q176 384 178 357Q187 360 192 328Q204 333 216 288Z'
 const pleats=seq(16,i=>line('M'+(157+i*2)+' '+(96+i*2)+'C'+(161+5*i)+' '+(200+i*2)+' '+(220+i*13)+' '+(382-4*i)+' '+(304+i*10)+' '+(462-3*i)+'Q'+(402+i*8)+' 568 '+(456+i*11)+' 686','#152944',n(1.5+r()*3),.7))
 const scars=seq(66,()=>{
  const x=n(236+r()*332),y=n(80+r()*433)
  return 'M'+x+' '+y+'l'+n(3+r()*26)+' '+n(9+r()*27)
 })
 const barnacles=seq(39,i=>{
  const u=(i%13)/13
  const x=181+u*147+r()*13+(i<13?5:i<26?20:39)
  const y=82+u*u*119+(i<13?0:i<26?12:30)+r()*6
  const k=1+r()*4.3
  return oval(x,y,k*1.3,k,'#08192c')+oval(x-1,y-1,k,k*.64,'#a2a29b',.81)
 })
 return grad('ink','598093 263959 0a213b 071d37 172e45 305971','d')+
  grad('tummy','ffe1bd c7bbc0 638292 1c3e5b 17324c','d')+
  grad('fin','1a324b 0a1c2c 294865 83a0ad e3d6ca','d')+
  grad('arm','14243b 20374f 436780 98b9be ebc0ac')+
  grad('rim','ffbf86 ffc099.4 6bc7dc0 1f57620')+
  motion(p(away,c('fin'))+line('M82 526Q216 480 263 325','#e4bda9',4),'wing',253,313,-2)+
  p(body,c('ink'))+
  mask('body',body,line(scars,'#ada5b1',1.3,.33)+p(throat,c('tummy'))+pleats+
   line('M160 90C213 109 253 240 350 266Q391 280 419 300','#091b2d',12)+
   line('M161 91C214 110 254 239 351 266Q392 280 420 300','#b2acac',2.8)+
   line('M255 74C411 120 447 246 496 340Q542 426 648 524','#71869b',3,.48)+
   line('M281 81C434 141 449 253 503 345Q551 425 649 525','#384864',13,.42)+
   p(body,c('rim'),'opacity=".33"')+barnacles)+
  line('M161 85Q170 77 181 76Q187 67 201 71C257 54 326 90 389 135C469 188 493 296 552 376Q607 446 642 538','#ffd49d',4.8,.92)+
  line('M157 88Q172 189 193 222Q217 311 270 383','#f6cbad',3,.94)+
  line('M344 253q26 -12 43 10M337 242q25 -13 46 3','#738395',2,.82)+
  eye(365,265,6,'d7bba1')+line('M353 267q12 12 36 8','#05192a',3)+
  motion(p(fin,c('arm'))+mask('pectoral',fin,seq(72,i=>oval(460+r()*362,354+r()*102,r()*5+1,r()*2+1,i%3?'#071427':'#ecd9c7',.5)))+
   line('M439 324C503 303 569 356 613 377Q657 394 695 390Q715 390 710 402Q747 398 742 409Q778 407 774 419Q820 422 807 434Q841 440 853 459','#fcc191',4)+
   line('M470 363Q654 455 819 452','#84acc3',3,.68),'wing',454,344)
}

function albatross(){
 const far='M393 362C449 297 615 177 739 167Q801 168 881 216L839 213L866 222L803 216L832 226L749 214C626 235 575 345 472 394Z'
 const near='M465 368Q357 249 163 224Q94 223 20 273L68 264L29 284L89 265L51 284L120 262C207 228 302 361 381 406Z'
 return grad('feather','ffefd2 e9dcce 84a1ab 283d59')+grad('bill','ffe198 eb945f b65046')+
  motion(p(far,'#172a43')+p('M417 365Q599 181 737 178Q593 235 518 349L447 385Z',c('feather')),'wing',416,359)+
  p('M251 376Q281 329 347 348Q421 356 558 352L698 312L658 366Q536 399 421 401Q308 397 289 378Z',c('feather'))+
  p('M173 370Q191 366 257 362L264 379Q182 377 165 383L166 393Q150 381 173 370Z',c('bill'))+eye(285,358,6)+
  motion(p(near,'#11233c')+p('M439 368Q309 255 165 235Q250 246 377 388Z',c('feather'))+
  seq(10,i=>line('M'+(166+i*16)+' '+n(230+i*i*.73)+'l-28 -2','#182637',2,.76)),'wing',420,368,-.6)
}
function dolphin(){
 const d='M99 314Q98 286 136 286L198 273C234 163 375 163 418 174Q495 113 578 139Q528 155 526 206C642 250 668 341 742 429Q831 438 855 533Q805 487 740 483Q669 493 589 496Q621 456 694 438C604 351 493 322 354 329Q266 343 203 314Q122 332 99 314Z'
 return grad('dolphin','ffc299 7396aa 344f6b 152f4b 0a243c')+grad('pearl','a5ccda f6dbc6 769ba8 244565')+
  p('M306 304Q335 388 398 407Q368 358 389 311Z','#233950')+
  p(d,c('dolphin'))+
  mask('gloss',d,p('M82 310Q177 297 245 282C356 246 493 256 618 347L742 448Q595 359 448 362L125 355Z',c('pearl'))+
  p('M173 272Q310 185 492 272Q505 280 565 259L666 355Q562 301 490 281Q370 293 173 272','#f4ffff')+
  line('M103 304Q201 306 240 282','#152337',4)+
  line('M217 241Q292 161 420 191Q576 231 681 361','#bcdae0',6,.38))+
  line('M198 273C234 163 375 163 418 174Q495 113 578 139Q528 155 526 206C642 250 668 341 742 429','#fce5b1',4)+
  eye(253,266,8,'95bbbf')+
  motion(p('M340 280C430 242 444 333 537 374Q401 391 340 280',c('dolphin')),'wing',354,290)
}
function seal(){
 return grad('pelt','e6e2d8 b1b5b5 687784 4b5360')+
 p('M226 325Q436 206 686 346L825 292Q830 325 751 371Q821 392 827 440Q743 441 670 406C406 492 193 433 135 342L88 274Q48 268 42 218Q56 188 96 192Q180 124 226 325Z',c('pelt'))+
 p('M303 321C356 370 411 430 413 494Q305 468 259 395Z','#596774')+
 p('M42 218Q49 202 72 203L65 223Z','#242632')+eye(125,207,9,'674936')+
 line('M47 241Q81 248 97 237','#252636',4)+seq(7,i=>line('M75 '+(221+i*3)+'Q44 '+(215+i*4)+' 19 '+(236+i*6),'#d4d4d3',1.7))
}
export function surfaceDrawing(name:string,key:string){
 const art=name==='kambur'?humpback():name==='albatros'?albatross():name==='fok'?seal():dolphin()
 return '<svg aria-hidden="true" viewBox="0 0 900 660" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">'+art.replaceAll('"_','"'+key+'-').replaceAll('#_', '#'+key+'-')+'</svg>'
}

export function panorama(){
 const flock=seq(9,i=>move(p('M-31 -10Q-12 -9 0 0Q12 -13 31 -12Q18 -10 0 4Q-14 -7 -31 -10','#123955'),'translate('+(31+i*94)+' '+n(84+35*Math.sin(i*1.9))+') scale('+n(.27+.12*Math.sin(i*3.77))+') rotate('+n(18*Math.sin(i*38))+')'))
 return '<div class="panorama" aria-hidden="true"><div class="migration"><svg viewBox="0 0 900 150">'+flock+'</svg></div></div>'
}
