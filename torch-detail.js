function torchDetails(){
 let out=''
 const copper='#ffc080',steel='#92adc7',ice='#8ee4ff'
 const plate=(d,fill,c=steel,w=.044)=>`<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}"/>`
 const band=(y,r,h,c=steel)=>plate(box(-r,y,2*r,h),'#26384e',c)
 for(const sign of [-1,1]){
  const {x,start}=torchPlan(sign)
  let unit=plate('M-.41 .1H.41L.8 1.9H-.8Z','#49647d')
  unit+=line('M0 .12V1.9M-.37 .62H.37M-.54 1.15H.54',ice,.071)
  unit+=band(2.03,1.65,.39,copper)
  unit+=plate(box(-1.18,2.69,2.36,3.31),'#162338')
  for(let j=-3;j<=3;j++)unit+=line(`M${j*.31} 2.83v3.05`,j===0?ice:steel,.08)
  unit+=band(6.4,1.74,.64,copper)
  unit+=plate(box(-1.17,7.38,2.34,7.54),'#102436')
  for(const side of [-1,1]){
   unit+=plate(box(side*.99-.1,7.47,.2,7.35),'#57718b')
   unit+=line(`M${side*1.62} 7.03v1.46l${-side*.29} .32v4.65l${side*.29} .32v1.39`,steel,.095)
  }
  unit+=plate(box(-.33,7.4,.66,7.47),'#29748e',ice)
  for(let j=0;j<6;j++)unit+=band(7.76+1.22*j,1.39,.42,j===0||j===5?copper:steel)
  unit+=band(15.17,1.69,.72,copper)
  unit+=line('M-1.28 16.2L-.61 17.6V19M1.28 16.2L.61 17.6V19M0 16.2V19',ice,.075)
  unit+=band(17.76,.93,.25)+band(18.45,.93,.25)
  const {louvres,nozzle,length}=s.engine
  const {width,centre}=torchOutlet(sign)
  const r=width/2-.11,end=length+nozzle,shift=centre-x
  unit+=plate(`M-.84 19H.84L${shift+r} ${end-1.35}H${shift-r}Z`,'#142639',ice)
  for(let j=-3;j<=3;j++)unit+=line(`M${j*.22} 19.2L${shift+j*r*.29} ${end-1.38}`,steel,.064)
  unit+=band(19.46,1.12,.22,copper)
  unit+=`<g transform="translate(${shift} 0)">`+band(end-1.3,r,1.2,copper)
  for(let j=0;j<louvres;j++)unit+=line(`M${.13-r} ${end-1.18+(j+.18)*1.03/louvres}h${2*r-.26}`,ice,.09)
  unit+='</g>'
  out+=`<g transform="translate(${x} ${start})">${unit}</g>`
 }
 return out
}
