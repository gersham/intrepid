// Axial stations measured aft from the injector cap, with half widths in metres.
function torchContact(y){
 const [[a,r],[b,q]]=s.torchAccess.casing
 return s.engine.offset-(r+(q-r)*(y-a)/(b-a))
}
function torchPlan(sign){
 const {offset,length,nozzle,exitWidth}=s.engine
 const x=sign*offset,start=s.engine.throat-length
 const profile=[[0,.52],[.38,.94],[1.6,1.32],[2,1.7],...s.torchAccess.casing.map(([y,r])=>[y-start,r]),[6.35,1.78],[7.1,1.78],[7.5,1.31],[14.8,1.31],[15.1,1.73],[16,1.73],[17.6,.94],[length,.94],[length+.45,1.13],[length+nozzle-1.38,exitWidth/2],[length+nozzle,exitWidth/2]]
 const edge=profile.map(([y,r])=>[x+r,start+y])
 const vertices=edge.concat(profile.toReversed().map(([y,r])=>[x-r,start+y]))
 const area=profile.slice(1).reduce((sum,[y,r],i)=>sum+(y-profile[i][0])*(r+profile[i][1]),0)
 return {path:'M'+vertices.map(p=>p.join(' ')).join('L')+'Z',area,x,start,vertices}
}
