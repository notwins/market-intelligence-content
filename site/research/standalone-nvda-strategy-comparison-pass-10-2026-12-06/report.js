'use strict';const e=id=>document.getElementById(id);function phi(x){const z=Math.abs(x);if(z>=9)return x<0?0:1;const n=512,h=z/n,g=t=>Math.exp(-.5*t*t);let sum=1+g(z);for(let i=1;i<n;i++)sum+=(i%2?4:2)*g(i*h);return .5+(x<0?-1:1)*sum*h/(3*Math.sqrt(2*Math.PI));}const usd=n=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});

const paths=[[165, 181.5, 199.65, 219.615], [135, 121.5, 109.35, 98.415], [135, 148.5, 133.65, 147.015], [120, 144, 115.2, 138.24], [150, 150, 150, 150], [185, 175, 165, 180], [135, 150, 165, 180]];
const defaults={path:5,k:172.5,n:20,q:500,ko:135,w:.3,f:1,df:5,r:0,iv:50};
function mid(s,k,d,v){if(!d)return Math.max(0,s-k);const t=d/365,vv=v/100,a=(Math.log(s/k)+(.04+vv*vv/2)*t)/(vv*Math.sqrt(t));return Math.max(0,s*phi(a)-k*Math.exp(-.04*t)*phi(a-vv*Math.sqrt(t)))}
function model({path,k,n,q,ko,w,f,df,r,iv}){
 const premium=n*(Math.max(0,mid(150,k,120,iv)-w/2)*100-f), p=[150,...paths[path]], rows=[];
 let c=2000,d=2000,stop=0,net=0,flows=[];
 const carry=(x,t)=>x*(1+r/100*t/365);
 for(let i=0;i<5;i++){
  const s=p[i],sold=i===4&&s>k?100*n:0; c-=sold;
  if(i&&!stop&&s<=ko)stop=i;
  const sold2=i&&!stop?Math.min(d,q):0, proceeds=sold2?sold2*k-df:0;
  d-=sold2; flows.push(proceeds);net+=proceeds;
  const cc=carry(premium,i*30)+sold*k, dc=flows.reduce((a,x,j)=>a+carry(x,(i-j)*30),0), liability=i<4?100*n*mid(s,k,120-30*i,iv):0;
  rows.push([i,s,2000*s,sold,c,cc,liability,c*s+cc-liability,sold2,d,dc,d*s+dc,stop,net,premium]);
 }
 return rows;
}
function render(){
 const x={};for(const [id,d] of Object.entries(defaults)){const a=e(id);let v=a.value===''?d:Number(a.value);x[id]=a.tagName==='INPUT'?Math.max(+a.min,Math.min(+a.max,v)):v;}
 x.n=Math.floor(x.n);x.q=Math.floor(x.q);
 const rows=model(x),m=rows[4],p=[m[2]-300000,m[7]-300000,m[11]-300000], names=['Hold','Covered call','Decumulator'],root=e('bars'), body=e('ledger');root.replaceChildren();body.replaceChildren();
 const result=e('lab-value');result.textContent='Day-120 P&L: '+p.map((v,i)=>names[i]+' '+usd(v)).join(' · ');result.dataset.numeric=JSON.stringify(rows);
 e('inventory').textContent='Shares remaining: call '+m[4].toLocaleString()+'; decumulator '+m[9].toLocaleString()+'. Decumulator: '+(m[12]?'stopped at month '+m[12]:'no stop')+'. Net opening call premium '+usd(m[14])+'. Decumulator receipts before carry '+usd(m[13])+'.';
 for(let i=0;i<3;i++){const a=document.createElement('div'),b=document.createElement('span'),c=document.createElement('meter');a.className='barrow';b.textContent=(p[i]>=0?'+ ':'− ')+names[i];c.min=0;c.max=Math.max(1,...p.map(Math.abs));c.value=Math.abs(p[i]);a.append(b,c);root.append(a)}
 for(const row of rows){const tr=document.createElement('tr');[row[0]*30,usd(row[1]),row[3],row[4],usd(row[5]),usd(row[6]),usd(row[7]),row[8],row[9],usd(row[10]),usd(row[11])].forEach((v,i)=>{const td=document.createElement(i?'td':'th');if(!i)td.scope='row';td.textContent=Number.isFinite(v)?v.toLocaleString():v;tr.append(td)});body.append(tr)}
}
for(const id of Object.keys(defaults))e(id).addEventListener('input',render);
e('early').addEventListener('click',()=>{e('path').value=5;render()});e('late').addEventListener('click',()=>{e('path').value=6;render()});e('carry').addEventListener('click',()=>{e('r').value=4;render()});render();
