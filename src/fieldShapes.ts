import {bathyalPlate} from './bathyalPlates'
import {twilightShape,colonyPlate} from './twilightShapes'
// Coordinates are shared between the field-guide plates and the mesh lofts.
// Each station contains longitudinal position, centre, vertical and lateral radii.
export type Ring=[number,number,number,number]
export type Fin={rows:Ring[],color:string}
export function anatomy(id:string){
 if(['tomopteris','isik','balta','ejder','cilek','disli','kil'].includes(id))return twilightShape(id)
 const shark=id==='mavi', tuna=id==='orkinos',clown=id==='palya',idol=id==='flama'
 const tang=id==='cerrah',butter=id==='kelebek',flat=idol||tang||butter
 const long=id==='barakuda'||id==='vantuz'||shark
 const krill=id==='kril',squid=id==='humboldt'
 const h=flat?(idol?190:164):long?58:clown?132:tuna?114:90
 const tip=flat?735:long?804:785
 const eyeX=krill?247:squid?339:flat?253:long?139:185
 const eyeY=krill?291:squid?342:flat?262:clown?286:301
 const colors:Record<string,string[]>={
  kril:['9a505b','f4ac95','ffdfbf','e69a94'],istavrit:['1a556c','8fbdc8','efffff','77988d'],
  vantuz:['61717c','879796','d7e8e4','46525d'],fusilier:['007cd6','48b7fa','d7efef','ffe231'],
  palya:['c0390a','ff7817','ec5816','ff7323'],flama:['fffbbd','f2f2d7','eee9c4','24202a'],
  cerrah:['082381','0858ff','357bff','ffd419'],kelebek:['e4e5c7','fffbe3','ddddc6','ffcd00'],
  barakuda:['264656','87aaad','e8f5ee','1d3345'],kilavuz:['386886','97c4e4','d8ebf4','375b7a'],
  orkinos:['0a314f','7295ab','daeee9','ffc833'],mavi:['08326c','226db0','e1edf1','164b86'],
  humboldt:['803037','ec876c','ffceaa','b44945']
 }
 const [back,side,belly,fin]=colors[id]
 const fins:Fin[]=[]
 const fan=(rows:Ring[],color=fin)=>fins.push({rows,color})
 let body:Ring[]=[]
 let pattern=''
 const line=(path:string,col:string,w:number,alpha=1)=>'<path fill="none" stroke="#'+col+'" stroke-width="'+w+'" opacity="'+alpha+'" d="'+path+'"/>'
 const dot=(x:number,y:number,r:number,c:string)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#'+c+'"/>'
 if(krill){
  body=[[192,281,3,2],[247,297,29,23],[297,306,49,39],[399,297,59,45],[495,283,47,40],[560,290,43,37],[693,322,32,26],[796,371,18,17],[826,387,5,6]]
  for(let j=0;j<3;j++)fan([[805,379,9,0],[872,401+j*28,19,14*j],[932,392+j*47,2,22*j]])
  for(let j=0;j<10;j++){
   const x=281+j*38,y=337+Math.max(0,j-5)*5
   fan([[x,y-10,6,8],[x+9,y+35,8,22],[x+(j<5?-27:65),y+95-j*4,1,39]])
   if(j>4)pattern+=line('M'+x+' 218l-14 163','9b3941',7,.74)
  }
  for(let j=0;j<2;j++)fan([[231,288,4,1],[158,234-32*j,3,18],[73,209-52*j,2,25],[15,228-100*j,1,34]])
 }else if(squid){
  body=[[246,335,9,9],[285,331,62,57],[350,330,80,71],[417,330,60,55],[435,323,101,92],[551,315,109,98],[701,307,90,84],[825,302,58,49],[933,295,3,3]]
  for(const d of [-1,1])fan([[615,310,16,0],[756,306+84*d,83,0],[833,300+91*d,91,0],[932,296,3,0]])
  for(let j=0;j<10;j++){
   const dy=(j-4.5)*19
   fan([[311,330+dy*.63,17,29*Math.sin(j*3)],[213,338+dy,13,52*Math.sin(j*2)],[125,319+dy*1.3,8,60*Math.sin(j)],[j%3?85:25,340+dy*1.61,2,82*Math.sin(j)]])
  }
  pattern=line('M438 203q46 130 2 242','70232a',8,.56)
 }else{
  const nose=flat?108:long?44:76
  const lip=flat?346:shark?323:334
  const w=flat?64:long?49:88
  body=[[nose,lip,5,5],[nose+29,lip-6,h*.23,w*.24],[eyeX-32,322,h*.54,w*.59],[eyeX,318,h*.71,w*.73],[eyeX+64,313,h*.9,w*.91],[382,312,h,w],[490,313,h*.94,w*.93],[592,316,h*.74,w*.69],[tip-55,320,h*.278,w*.28],[tip,320,h*.144,w*.18],[tip+21,320,4,3]]
  if(shark)body=[
   [44,318,1,2],[59,315,8,13],[86,314,15,25],[112,316,25,33],[139,317,33,37],
   [178,317,39,42],[218,315,48,47],[279,313,56,51],[358,312,59,53],[438,313,55,50],
   [536,314,46,41],[635,316,33,30],[719,318,20,18],[782,319,11,12],[813,319,9,8],[828,321,2,3]
  ]
  const tail=flat?159:shark?174:clown?104:128
  for(const d of [-1,1]){
   const l=tail
   if(shark){
    fan(d<0?[[792,319,6,0],[832,298,24,0],[876,250,36,0],[907,205,23,0],[937,162,16,0],[957,129,1,0]]:
     [[795,319,5,0],[830,341,24,0],[865,371,20,0],[892,399,9,0],[906,418,1,0]])
    continue
   }
   fan([[tip-16,320+5*d,h*.112,0],[tip+43,320+l*.28*d,l*.263,0],[tip+102,320+l*.58*d,l*.318,0],[952,320+l*d,3,0]])
  }
  if(clown||tang||butter)fan([[tip,320,13,0],[852,320,69,0],[930,320,80,0],[947,320,41,0]])
  if(shark)fan([[386,265,8,0],[427,239,37,0],[463,216,49,0],[481,202,44,0],[493,177,24,0],[507,153,2,0]])
  else fan([[flat?291:320,308-h*.74,9,0],[393,310-h-(flat?18:26),flat?29:34,0],[flat?585:511,315-h*(flat?.94:.66),flat?56:23,0],[flat?682:558,315-h*.48,flat?40:4,0]])
  if(idol)fan([[364,138,28,0],[440,79,27,0],[579,45,14,0],[754,51,6,0],[922,115,1,0]],'ffffe7')
  if(butter)fan([[558,155,22,0],[698,88,8,0],[823,84,1,0]])
  if(flat||clown)fan([[356,316+h*.8,22,0],[508,328+h*.92,35,0],[626,324+h*.64,42,0],[706,338,7,0]])
  for(const sign of [-1,1]){
   if(tuna){
    fan([[472,320+sign*82,12,0],[551,320+sign*126,34,0],[717,320+sign*193,1,0]])
    for(let j=0;j<7;j++)fan([[585+26*j,320+sign*(79-j*10),5,0],[610+26*j,320+sign*(98-j*11),4,0]])
   }
   const root=flat?354:long?249:310
   if(shark){
    fan([[225,338,6,32*sign],[264,344,15,61*sign],[308,354,15,109*sign],[363,367,12,172*sign],[441,394,7,236*sign],[488,413,1,251*sign]],'285881')
    fan([[538,344,7,16*sign],[573,354,12,34*sign],[615,369,4,54*sign],[631,377,1,58*sign]])
    continue
   }
   fan([[root,334,15,w*.71*sign],[root+58,358,27,w*1.28*sign],[root+163,404,2,107*sign]],back)
  }
  if(shark){
   fan([[672,297,8,0],[705,284,17,0],[721,267,3,0]])
   fan([[695,334,7,0],[731,350,15,0],[758,356,2,0]])
  }
  if(clown)for(const x of [249,477,698]){
   const path='M'+x+' 116q61 116 3 180t14 238'
   pattern+=line(path,'351d1a',70)+line(path,'fff6df',52)
  }
  if(idol)pattern+=line('M227 83Q276 324 335 536M485 60Q498 360 579 558','151523',102)+line('M405 85Q370 323 472 564','ffcf06',67)
  if(tang)pattern+='<path fill="#091344" d="M175 275Q387 62 736 265L742 360Q671 376 614 340C597 278 493 336 669 465L568 483Q464 389 507 314Q278 290 175 275M343 245Q460 296 505 236Q413 166 343 245" fill-rule="evenodd"/>'
  if(butter){
   for(let j=0;j<13;j++)pattern+=line('M'+(155+26*j)+' 122l115 187 -126 195','4d4534',6,.67)
   pattern+=line('M232 115l56 423','1b1c28',67)+line('M663 83l-48 485','ffc803',153)+dot(584,223,33,'152035')
  }
  if(id==='kilavuz'||id==='barakuda'){
   const pilot=id==='kilavuz'
   for(let j=0;j<(pilot?6:18);j++)pattern+=line('M'+(143+j*(pilot?111:36))+' 172l36 140 -3 167','0b2339',pilot?59:11,pilot?.95:.68)
  }
  if(id==='vantuz')pattern+=line('M41 321Q360 303 837 323','111927',34)
  if(id==='fusilier')pattern+=line('M348 165Q652 256 835 315','ffe02a',72)
  if(tuna||id==='istavrit')pattern+=line('M253 307Q544 298 785 320','efe399',6,.82)
  if(shark)for(let j=0;j<5;j++)pattern+=line('M'+(198+j*12)+' 296q-9 24 -1 47','0c273b',3,.77)
  else pattern+=line('M'+(eyeX+47)+' '+(eyeY-42)+'q72 33 16 '+h*1.11,'0f2234',5,.43)
  if(shark)pattern+=line('M90 329Q107 335 147 336L158 333','0a2133',3,.83)
  else pattern+=line('M'+nose+' '+lip+'q47 -9 86 2','172538',4,.85)
 }
 return {body,fins,back,side,belly,pattern,eyeX,eyeY}
}
export function illustration(id:string,texture=false){
 const special=colonyPlate(id)??bathyalPlate(id)
 if(special)return special
 const model=anatomy(id)
 const {body,fins,back,side,belly,pattern,eyeX,eyeY}=model
 const outline=(rows:Ring[])=>'M'+rows.map(([x,y,h])=>x+','+(y-h)).join('L')+'L'+rows.slice().reverse().map(([x,y,h])=>x+','+(y+h)).join('L')+'Z'
 const eye='eye' in model?Number(model.eye):id==='istavrit'||id==='humboldt'?25:id==='mavi'||id==='barakuda'?10:16
 const grad=id+'-tone',clip=id+'-skin'
 return `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="448" viewBox="0 0 1000 640" aria-hidden="true">
 <defs><linearGradient id="${grad}" x2="0" y2="1"><stop stop-color="#${back}"/><stop offset=".44" stop-color="#${side}"/><stop offset=".93" stop-color="#${belly}"/></linearGradient>
 <clipPath id="${clip}"><path d="${outline(body)}"/></clipPath></defs>
 ${texture?'<rect width="100%" height="100%" fill="#'+side+'"/>':''}
 ${fins.map(f=>'<path fill="#'+f.color+'" opacity=".91" d="'+outline(f.rows)+'"/>').join('')}
 <path d="${outline(body)}" fill="url(#${grad})"/>
 <g clip-path="url(#${clip})">${pattern}</g>
 <g transform="translate(${eyeX} ${eyeY})"><circle r="${eye}" fill="#122331" stroke="#c9b478" stroke-width="4"/><circle r="${eye*.72}" fill="#020b16"/><circle cx="${-eye*.32}" cy="${-eye*.35}" r="${eye*.24}" fill="white"/></g></svg>`
}
