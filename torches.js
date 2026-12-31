// Axial stations measured aft from the injector cap, with half widths in metres.
function torchContact(y){
 const [[a,r],[b,q]]=s.torchAccess.casing
 return s.engine.offset-(r+(q-r)*(y-a)/(b-a))
}
// The tank frames follow the full duct. Only the inboard edge of the lip
// steps outboard to leave the freight hatch clear.
function torchOutlet(sign){
 const {offset,exitWidth,exitInset}=s.engine
 return {centre:sign*(offset+exitInset/2),width:exitWidth-exitInset}
}
function torchPlan(sign){
 const {offset,length,nozzle}=s.engine
 const {centre,width}=torchOutlet(sign)
 const x=sign*offset,start=s.engine.throat-length
 const profile=[[0,.52],[.38,.94],[1.6,1.32],[2,1.7],...s.torchAccess.casing.map(([y,r])=>[y-start,r]),[6.35,1.78],[7.1,1.78],[7.5,1.31],[14.8,1.31],[15.1,1.73],[16,1.73],[17.6,.94],[length,.94],[length+.45,1.13],[length+nozzle-1.38,width/2,centre],[length+nozzle,width/2,centre]]
 const edge=profile.map(([y,r,axis=x])=>[axis+r,start+y])
 const vertices=edge.concat(profile.toReversed().map(([y,r,axis=x])=>[axis-r,start+y]))
 const area=profile.slice(1).reduce((sum,[y,r],i)=>sum+(y-profile[i][0])*(r+profile[i][1]),0)
 return {path:'M'+vertices.map(p=>p.join(' ')).join('L')+'Z',area,x,start,vertices}
}
