'use strict';const e=id=>document.getElementById(id);function phi(x){const z=Math.abs(x),t=1/(1+.2316419*z),p=1-Math.exp(-z*z/2)/Math.sqrt(2*Math.PI)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x<0?1-p:p}
function put(s,k,d,iv,r,q){if(!d)return Math.max(0,k-s);const t=d/365,v=iv/100,a=(Math.log(s/k)+((r-q)/100+v*v/2)*t)/(v*Math.sqrt(t)),b=a-v*Math.sqrt(t);return Math.max(0,k*Math.exp(-r*t/100)*phi(-b)-s*Math.exp(-q*t/100)*phi(-a))}
const usd=n=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});

const defaults={s:120,v:75,x:120,y:50,w:1.2,f:1,k:120};
function model({s,v,x,y,w,f,k}){
 const p=(s,k,d,v)=>put(s,k,d,v,4,0);
 const old=Math.max(0,p(150,135,90,50)-.15)*100-f;
 const debit=(p(s,135,60,v)+w/2)*100+f,gain=Math.max(0,p(s,k,90,v)-w/2)*100-f;
 const close=old-debit,cash=25000+close+gain,res=k*100,shares=x<135?100:0;
 const hold=old-Math.max(0,135-x)*100,liab=p(x,k,30,y)*100;
 return [old,debit,gain,close,gain-debit,cash,res,cash-res,shares,hold,liab,close+gain-liab,close+gain-Math.max(0,k-x)*100,k-gain/100,close+gain];
}
function render(){
 const x={};for(const [key,d] of Object.entries(defaults)){const a=e(key);x[key]=Math.min(+a.max,Math.max(+a.min,Number.isFinite(a.valueAsNumber)?a.valueAsNumber:d))}
 const m=model(x), n=e('lab-value');n.textContent='Day-90 P&L: Hold '+usd(m[9])+' · Close '+usd(m[3])+' · Roll '+usd(m[11]);n.dataset.numeric=JSON.stringify(m);
 const root=e('bars');root.replaceChildren();
 const shortfall=m[6]-(25000+m[3]);
 if(shortfall>0){n.textContent='Day-90 P&L: Hold '+usd(m[9])+' · Close '+usd(m[3])+' · Roll unavailable';e('lab-net').textContent='Reserve shortfall '+usd(shortfall)+' after closing the old put. No use of new premium or borrowing.';e('lab-extra').textContent='No day-120 roll outcome: the fresh contract does not fit.';return;}
 const scale=Math.max(1,...[9,3,11].map(i=>Math.abs(m[i])));
 for(const [lbl,num] of [['Hold',m[9]],['Close',m[3]],['Roll',m[11]]]){const a=document.createElement('div'),b=document.createElement('span'),c=document.createElement('meter');a.className='barrow';b.textContent=(num<0?'− ':'+ ')+lbl;c.min=0;c.max=scale;c.value=Math.abs(num);a.append(b,c);root.append(a);}
 e('lab-net').textContent='Cash and reserve: Old close debit '+usd(m[1])+' · New net credit '+usd(m[2])+' · Reserve '+usd(m[6])+' · Free after new sale '+usd(m[7])+' · Day-90 open liability '+usd(m[10])+'.';
 e('lab-extra').textContent='Separate day-120 if price persists: '+usd(m[12])+' cumulative. '+(m[2]<0?'The fresh put cannot beat cash at expiry in this scenario.':'Spot to tie cash '+usd(m[13])+'.')+' Maximum cumulative roll P&L '+usd(m[14])+'.';
}
function preset(flat){for(const [k,v] of Object.entries({...defaults,...(flat?{s:150,v:50,x:150,w:.3}:{})}))e(k).value=v;render()}
for(const k of Object.keys(defaults))e(k).addEventListener('input',render);
e('flat').addEventListener('click',()=>preset(true));e('shock').addEventListener('click',()=>preset(false));render();
