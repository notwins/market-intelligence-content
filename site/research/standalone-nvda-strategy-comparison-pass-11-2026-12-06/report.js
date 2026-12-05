'use strict';const e=id=>document.getElementById(id);function phi(x){const z=Math.abs(x);if(z>=9)return x<0?0:1;const n=512,h=z/n,g=t=>Math.exp(-.5*t*t);let sum=1+g(z);for(let i=1;i<n;i++)sum+=(i%2?4:2)*g(i*h);return .5+(x<0?-1:1)*sum*h/(3*Math.sqrt(2*Math.PI));}const usd=n=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});

const vol=20.94774168305215;
const times=[21,63,126,252];
function model(s,v,h,n){
 const sig=v/100;
 const row=d=>{const x=sig*Math.sqrt(d/252);return [d,s*Math.exp(-2*x),s*Math.exp(-x),s,s*Math.exp(x),s*Math.exp(2*x)]};
 const p=1-phi(Math.log(h/s)/(sig*Math.sqrt(n/252)));
 return [...times.map(row),[p,h<=s?1:Math.min(1,2*p)]];
}
function get(id,d){const a=e(id);return Math.max(+a.min,Math.min(+a.max,Number.isFinite(a.valueAsNumber)?a.valueAsNumber:d))}
function render(){
 const s=get('s',121.79),v=get('v',vol),h=get('h',140),n=+e('n').value,t=e('one').checked,w=e('two').checked;
 const rows=model(s,v,h,n),m=rows[3],p=rows[4], root=e('lab-value');
 root.textContent='12-month model: '+(t?'±1σ '+usd(m[2])+' to '+usd(m[4])+'. ':'')+(w?'±2σ '+usd(m[1])+' to '+usd(m[5])+'. ':'')+(t||w?'':'Bands hidden. ')+'Median '+usd(s)+'.'; root.dataset.numeric=JSON.stringify(rows);
 e('touch').textContent='At '+n+' trading days: '+usd(h)+' barrier. End at/above '+(p[0]*100).toFixed(1)+'%; touch by then '+(p[1]*100).toFixed(1)+'% in the continuous model.';
 const vals=[[0,s,s,s,s,s],...rows.slice(0,4)],ylo=(w?m[1]:t?m[2]:s*.85)*.9,yhi=(w?m[5]:t?m[4]:s*1.15)*1.10;
 const x=d=>78+(d/252)*435,y=a=>235-(a-ylo)/(yhi-ylo)*206,pts=(j,data=vals)=>data.map(r=>x(r[0]).toFixed(1)+','+y(r[j]).toFixed(1)).join(' ');
 const band=(j,k,cl)=>'<polygon class="'+cl+'" data-band="'+cl+'" points="'+pts(j)+' '+pts(k,[...vals].reverse())+'"/>';
 e('cone-body').innerHTML='<path class="axis" d="M78 18V235H513"/>'+(w?band(1,5,'outer'):'')+(t?band(2,4,'inner'):'')+'<polyline class="midline" points="'+pts(3)+'" fill="none"/>'+[0,.25,.5,.75,1].map(q=>{const a=ylo+(yhi-ylo)*q;return '<text x="4" y="'+(y(a)+5).toFixed(1)+'">'+usd(a).split('.')[0]+'</text>'}).join('')+[0,3,6,12].map(d=>'<text x="'+(x(d*21)-(d===12?38:0)).toFixed(1)+'" y="262">'+d+'m</text>').join('');
 const tb=e('cone-table');tb.replaceChildren();
 for(const r of rows.slice(0,4)){const tr=document.createElement('tr');r.forEach((v,j)=>{const td=document.createElement(j?'td':'th');if(!j)td.scope='row';let hide=(j===1||j===5)&&!w||(j===2||j===4)&&!t;td.textContent=j?(hide?'Hidden':usd(v)):v;if(hide)td.className='dim';tr.append(td)});tb.append(tr)}
}
for(const id of ['s','v','h','n','one','two'])e(id).addEventListener('input',render);
e('reset').addEventListener('click',()=>{for(const [id,v] of Object.entries({s:121.79,v:vol,h:140,n:252}))e(id).value=v;e('one').checked=true;e('two').checked=true;render()});render();
