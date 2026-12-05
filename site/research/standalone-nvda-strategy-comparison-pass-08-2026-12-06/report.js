'use strict';
const e=id=>document.getElementById(id);
const defaults={k:135,s:120,v:75,d:30,w:1.2,o:.3,f:1,r:4,q:0};
function phi(x){const z=Math.abs(x),t=1/(1+.2316419*z),p=1-Math.exp(-z*z/2)/Math.sqrt(2*Math.PI)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x<0?1-p:p}
function put(s,k,d,iv,r,q){if(!d)return Math.max(0,k-s);const t=d/365,v=iv/100,a=(Math.log(s/k)+((r-q)/100+v*v/2)*t)/(v*Math.sqrt(t)),b=a-v*Math.sqrt(t);return Math.max(0,k*Math.exp(-r*t/100)*phi(-b)-s*Math.exp(-q*t/100)*phi(-a))}
function calc(x){const {k,s,v,d,w,o,f,r,q}=x,a=put(150,k,90,50,r,q),b=put(150,k,90-d,50,r,q),c=put(s,k,90-d,50,r,q),h=put(s,k,90-d,v,r,q),gross=(a-h)*100,credit=Math.max(0,a-o/2)*100-f,debit=(h+w/2)*100+f,net=credit-debit;return [a,h,credit,debit,gross,net,k*100,25000-k*100,k*100-credit,25000+net,(a-b)*100,(b-c)*100,(c-h)*100,net-gross]}
const usd=n=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
function render(){const x={};for(const [k,d] of Object.entries(defaults)){const a=e(k);x[k]=Math.max(Number(a.min),Math.min(Number(a.max),Number.isFinite(a.valueAsNumber)?a.valueAsNumber:d))} x.d=Math.round(x.d);
const y=calc(x);e('lab-value').textContent='Modelled net P&L '+usd(y[5])+' · Mid-to-mid '+usd(y[4])+' · '+(90-x.d)+' days remaining';e('lab-value').dataset.numeric=JSON.stringify(y);
e('lab-fill').textContent='Cash ledger: Net opening credit '+usd(y[2])+' · Close debit '+usd(y[3])+' · Reserve '+usd(y[6])+' · Sleeve free before credit '+usd(y[7])+' · After confirmed close/release '+usd(y[9])+'.';
e('lab-parts').textContent='Attribution: Time '+usd(y[10])+' · Stock '+usd(y[11])+' · IV '+usd(y[12])+' · Spread/fees '+usd(y[13])+'.';}
function preset(flat){for(const [i,v] of Object.entries({...defaults,...(flat?{s:150,v:50,w:.3}:{})}))e(i).value=v;render()}
for(const k of Object.keys(defaults))e(k).addEventListener('input',render);
e('flat').addEventListener('click',()=>preset(true));e('shock').addEventListener('click',()=>preset(false));render();
