'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const NS='http://www.w3.org/2000/svg';
 function exact(n,d=1n){let sign=n<0n?'−':'';n=n<0n?-n:n;let q=n/d,r=n%d,t='';while(r){r*=10n;t+=String(r/d);r%=d;}return sign+q+(t?'.'+t:'');}
 function node(tag,attrs,text){const n=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;return n;}
 function render(){
 const g=BigInt($('growth').value), exit=BigInt($('multiple').value);
 const rows=Array.from({length:5},(_,y)=>{const n=2n*(100n+g)**BigInt(y),d=100n**BigInt(y),m=200n+(exit-50n)*BigInt(y);return{y,n,d,m,priceN:n*m,priceD:d*4n};});
 const last=rows[4],change=last.priceN-100n*last.priceD;
 $('result-price').textContent='US$'+exact(last.priceN,last.priceD);
 $('result-return').textContent=(change>0n?'+':'')+exact(change,last.priceD)+'% price return';
 $('result-return').style.color=change<0n?'#B91C1C':'#166534';
 $('working').textContent=`EPS: US$2 × ${exact(100n+g,100n)}⁴ = US$${exact(last.n,last.d)}\nShare price: US$${exact(last.n,last.d)} × ${exit} = US$${exact(last.priceN,last.priceD)}`;
 $('ledger').innerHTML=rows.map(r=>`<tr><th scope="row">${r.y}</th><td>${exact(r.n,r.d)}</td><td>${exact(r.m,4n)}×</td><td>${exact(r.priceN,r.priceD)}</td></tr>`).join('');
 const svg=$('growth-chart');svg.replaceChildren();
 svg.append(node('title',{},'Hypothetical earnings and share-price indices'));
 svg.append(node('desc',{},`Annual EPS growth ${g}%. P/E declines evenly from 50 to ${exit}. Four-year share price is US$${exact(last.priceN,last.priceD)}. Exact values are in the table.`));
 const narrow=window.matchMedia('(max-width:600px)').matches;
 svg.setAttribute('viewBox',narrow?'0 0 320 340':'0 0 620 340');
 const left=narrow?36:58,right=narrow?260:518,labelX=narrow?270:535;
 const X=y=>left+(right-left)/4*y,Y=v=>278-v*.72;
 for(const v of[0,100,200,300]){svg.append(node('line',{x1:left,x2:right,y1:Y(v),y2:Y(v),stroke:'#D8E9EE','stroke-width':1}));svg.append(node('text',{x:left-10,y:Y(v)+6,'text-anchor':'end'},v));}
 for(let y=0;y<=4;y++)svg.append(node('text',{x:X(y),y:306,'text-anchor':'middle'},'Y'+y));
 svg.append(node('text',{x:left,y:32},'Index · year 0 = 100'));
 const series=[{values:rows.map(r=>Number(r.n*50n)/Number(r.d)),color:'#007190',dash:'',label:'EPS'},{values:rows.map(r=>Number(r.priceN)/Number(r.priceD)),color:'#222D31',dash:'8 6',label:'Price'}];
 for(const s of series){svg.append(node('polyline',{points:s.values.map((v,i)=>`${X(i)},${Y(v)}`).join(' '),fill:'none',stroke:s.color,'stroke-width':3,'stroke-dasharray':s.dash}));s.values.forEach((v,i)=>{const c=node('circle',{cx:X(i),cy:Y(v),r:4.5,fill:s.color});c.append(node('title',{},`${s.label} index, year ${i}: ${s.label==='EPS'?exact(rows[i].n*50n,rows[i].d):exact(rows[i].priceN,rows[i].priceD)}`));svg.append(c);});}
 const epsY=Y(series[0].values[4]),priceY=Y(series[1].values[4]);
 svg.append(node('text',{x:labelX,y:epsY-8},'EPS'));
 svg.append(node('text',{x:labelX,y:Math.abs(priceY-epsY)<30?priceY+22:priceY+6},'Price'));
 }
 $('growth').addEventListener('change',render);$('multiple').addEventListener('change',render);window.matchMedia('(max-width:600px)').addEventListener('change',render);render();
 $('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('client-text').textContent);$('copy-status').textContent='Copied';}catch{$('copy-status').textContent='Select the note above to copy it.';}});
})();
