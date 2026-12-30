// Original vector instrument for the command bulkhead. Rasterise with librsvg at 3072 x 768.
import {writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const file=fileURLToPath(new URL('assets/lcd.track',import.meta.url));
let seed=19871;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const {sin,cos,PI,hypot}=Math, tau=PI*2;
const a='#4b7b91',b='#b9dde2',c='#68c1d4',p='#e9a764',q='#203e4f',w='#d9e9ef',g='#77cfbe';
let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3072 768" width="3072" height="768">
<defs><radialGradient id="air" cx=".57" cy=".55" r=".542"><stop offset="0" stop-color="#04101c"/><stop offset=".86" stop-color="#10364c"/><stop offset=".972" stop-color="#216688"/><stop offset="1" stop-color="#56a0bf"/></radialGradient>
<linearGradient id="shade" x1=".45" x2="1"><stop offset="0" stop-color="#061624" stop-opacity="0"/><stop offset=".9" stop-color="#030d17" stop-opacity=".89"/></linearGradient>
<radialGradient id="sky"><stop stop-color="#0c2234"/><stop offset="1" stop-color="#030d16"/></radialGradient></defs>
<rect width="3072" height="768" fill="url(#sky)"/>`;
const line=(x,y,u,v,f=c,d=2)=>s+=`<path d="M${x} ${y} L${u} ${v}" fill="none" stroke="${f}" stroke-width="${d}"/>`;
const path=(pts,col=a,d=1.7,dash='')=>s+=`<path d="M${pts.map(v=>v.map(x=>x.toFixed(2)).join(' ')).join('L')}" fill="none" stroke="${col}" stroke-width="${d}" stroke-dasharray="${dash||'none'}"/>`;
const box=(x,y,u,v,f,stroke='none',t=2)=>s+=`<rect x="${x}" y="${y}" width="${u}" height="${v}" fill="${f}" stroke="${stroke}" stroke-width="${t}"/>`;
const dot=(x,y,r,col,fill='none',t=1.6)=>s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${col}" stroke-width="${t}" fill="${fill}"/>`;
const text=(x,y,str,col=c,size=20,spacing=2,weight=600)=>s+=`<text x="${x}" y="${y}" font-family="Liberation Sans,sans-serif" fill="${col}" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}">${str}</text>`;
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/n,i));
const plus=(x,y,l,col=c,d=2)=>{line(x-l,y,x+l,y,col,d);line(x,y-l,x,y+l,col,d)};
for(let i=0;i<1024;i++){
 let x=425+2222*rand(),y=66+rand()*617;
 dot(x,y,rand()*1.52,[a,q,'#407b93'][i%3],a,.3);
}
for(let i=0;i<27;i++)for(let j=0;j<9;j++)plus(494+i*80,76+j*78,3.6,'#38617a',1.4);
const x=969,y=375,r=226;
for(let k=1;k<6;k++)dot(x,y,r+43*k,k==2?a:q);
for(let i=0;i<144;i++){let v=i*tau/144,dx=cos(v),dy=sin(v);line(x+dx*312,y+dy*312,x+dx*(i%6?319:330),y+dy*(i%6?319:330),i%6?a:c,2)}
dot(x,y,r+4,c,'none',3); dot(x,y,r,'#449abc','url(#air)');
function proj(t,l){
 const u=cos(l)*sin(t),v=sin(l),j=cos(l)*cos(t);
 const f=v*.96+j*.28;
 return [x+r*(u*.9511-f*.309),y+r*(u*.309+f*.9511),j*.96-v*.28]
}
for(let il=0;il<23;il++){
 const l=il*PI/24-PI*.46;
 let points=seq(221,t=>proj(t*2*PI-PI,l)).filter(v=>v[2]>0).map(p=>p.slice(0,2));
 if(points.length)path(points,il%3?'#205373':'#4780a1',il%3?1.46:1.96)
}
for(let it=-12;it<=12;it++){
 const t=it*PI/18;
 let points=seq(181,l=>proj(t,l*PI-PI*.5)).filter(v=>v[2]>0).map(p=>p.slice(0,2));
 if(points.length)path(points,it%3?'#22516c':'#417d9c')
}
for(let i=0;i<6500;i++){
 let t=(rand()-.5)*PI,l=(rand()-.5)*PI*.92;
 let h=sin(t*6.78+sin(10*l))+cos(12*l-3*t)+sin(14*t+6*l)+.43*sin(23*l+16*t)+.5*rand();
 let [u,v,j]=proj(t,l);
 if(j>0&&h>.85)box(u,v,rand()*3+1.4,1.7+rand()*2.7,h>1.68?'#68a4b7':'#327293')
}
dot(x,y,r,'#486885','url(#shade)');
for(let i=0;i<3;i++){
 const offset=[0.89,-.293,-.362][i],sw=[306,478,607][i],sh=[117,127,249][i];
 function route(t){let u=sw*cos(t*tau),v=sh*sin(t*tau);return [x+u*cos(offset)-v*sin(offset),y+u*sin(offset)+v*cos(offset)]}
 path(seq(350,t=>route(t)),[a,p,b][i],i==1?3:1.8,i==1?'':'11 8');
 let [u,v]=route([.118,.003,.628][i]);
 dot(u,v,13,i==1?p:w,'#102735',3);
 plus(u,v,17,i==1?p:c);
 path([[u+12,v-12],[u+76,v-76],[u+194,v-76]],i==1?p:a,2.5);
 text(u+91,v-88,['SURVEY  B','ISV  07','PERIAPSIS'][i],i==1?p:b,19);
}
const transfer=seq(151,t=>[1427+t*1218,239-224*t+365*t*t+49*sin(9*t)]);
path(transfer,p,3.8);
for(let k=0;k<5;k++){
 const [u,v]=transfer[17+27*k];
 dot(u,v,6,p,p);dot(u,v,13,p);
 let z=v+[75,104,69,86,-45][k];
 line(u,v+6,u,z,a);line(u,z,u+84,z,a);
 text(u+9,z+(k%2?23:-11),'WP  0'+(k+1),w,17);
}
for(let k=0;k<5;k++){
 const t=k*tau*.2;
 const arr=seq(220,a=>[2130+cos(a*tau)*(188+k*121),443+sin(a*tau)*(59+32*k)-cos(a*tau)*77]);
 path(arr,k==2?'#548fa6':a,k==2?2:1.5,k==2?'':'9 7');
 const [u,v]=arr[17+k*33];
 dot(u,v,k==1?13:8,c,k==1?c:q);
 if(k!==4)text(u+19,v+27,['MIRRIN','04  •  ICE','P4','VESSA','P2'][k],a,17)
}
dot(2130,443,31,b,'#296c88',4);plus(2130,443,48,b);dot(2130,443,56,a);
text(2190,472,'V E L A',w,24);text(2190,498,'K2   /   PRIMARY',a,16);
for(const o of [0,2650]){
 box(o,0,422,768,'#061321');line(o==0?422:o,63,o==0?422:o,696,a);
 const left=o===0,x=o+39;
 const data=left?[['ALTITUDE','368.20','KM'],['ORBITAL RATE','7.65','KM/S'],['INCLINATION','42.1','DEG']]:[['JUMP RATING','1000','C'],['REACTOR  1  /  2','87  84','%'],['TORCH RESERVE','91.4','%']];
 for(const [i,[name,val,unit]] of data.entries()){
  const y=123+141*i;
  text(x,y,name,a,21);text(x,y+59,val,b,53,3,500);text(x+247,y+52,unit,c,23);
  for(let j=0;j<38;j++)box(x+j*8.82,y+83,6,j%5?6:14,j<i*7+19?(i==0?p:c):q)
 }
 text(x,562,left?'LONG RANGE  /  RF':'GRAVITY WELL',a,18);
 if(left){
  for(let i=0;i<84;i++){let h=rand()**3*47+4;line(x+i*4,645,x+i*4,645-h,i===33?p:a,2.4)}
 }else{
  box(x,587,339,58,'#261f1a',p);
  text(x+43,625,'JUMP  INHIBITED',p,24,3,600)
 }
}
for(const y of [0,697]){
 box(0,y,3072,71,'#071829');line(0,y?y:69,3072,y?y:69,a,2);
 for(let i=0;i<7;i++)box(37+i*13,y+23,7,23,i<4?c:a);
}
text(152,44,'INTREPID      /      ORBITAL  SURVEY',b,24,3);
text(912,43,'LOCAL  TRACK     +     NADIR',c,20);text(1780,44,'INTERPLANETARY   /   LEG  02',b,20);
text(2666,44,'PASSIVE     OPTICS',g,19);dot(3010,36,8,g,g);
text(153,742,'P3    /    LOW ORBIT',c,22);text(513,742,'PORT  31.47°       HK  181°       SOL  011.4',a,18);
text(1836,742,'NEXT  BURN   T + 00  17  48',p,20);text(2660,742,'FLIGHT     /     SURVEY  07',b,19);
s+='</svg>';writeFileSync(file+'.svg',s);execFileSync('rsvg-convert',[file+'.svg','-o',file+'.png']);

