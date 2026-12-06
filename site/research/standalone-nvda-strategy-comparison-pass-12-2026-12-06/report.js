"use strict";const E=x=>document.getElementById(x),T=120/365,B=300000,K=172.5,P=135;const names=["Cash at 2%", "Cash at 5%", "Hold 2,000 shares", "Covered call blend", "Cash-secured put"],grid=[0, 90, 120, 135, 150, 172.5, 180, 210],base={"x": 180, "n": 20, "m": 22, "cc": 9.7046980995, "pp": 9.108764047278989, "charge": 0, "carry": 0, "fx": 0, "loss": 60000};
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2});
const money=x=>usd.format(Math.abs(x)<0.005?0:x);
const read=k=>{const a=E(k),v=a.valueAsNumber;return Math.max(+a.min,Math.min(+a.max,Number.isFinite(v)?v:base[k]));};
function render(){
 const {x,n:n0,m:m0,cc,pp,charge,carry:cr,fx:f,loss}=Object.fromEntries(Object.keys(base).map(k=>[k,read(k)]));
 const n=100*cc<charge?0:Math.floor(n0),m=Math.min(Math.floor(m0),Math.floor(B/(100*P+Math.max(0,charge-100*pp)))),carry=cr/100,fx=f/100,cn=n*(100*cc-charge),pn=m*(100*pp-charge),lien=m*100*P,bfree=B-lien+pn;
 const calc=x=>{
  const called=x>K?n*100:0,putq=x<P?m*100:0;
  return [[B*(1+.02*T),0],[B*(1+.05*T),0],[0,2000],[called*K+cn*(1+carry*T),2000-called],[B+pn+bfree*carry*T-putq*P,putq]].map(([c,q])=>[c+q*x-B,c,q,(c+q*x)*1.29*(1+fx)-B*1.29]);
 };
 const current=calc(x),table=grid.map(x=>calc(x)),stress=calc(90),diff=current[3][0]-current[2][0];
 const net=cc-charge/100,cb=K+net*(1+carry*T), pb=m?P-(pn+bfree*carry*T)/(m*100):null;
 E('key').innerHTML='<strong>Covered call vs hold:</strong> '+(n===0?'no contracts, so the same exposure.':money(diff)+' difference at '+money(x)+'. '+(net>=0?'Relative crossover '+money(cb)+' above the strike.':'Friction exceeds the premium, so there is no advantageous crossover.'))+' '+(pb===null?'No puts written.':pb<=P?'Cash-secured put absolute P&amp;L break-even in the assignment region: '+money(pb)+'.':'Cash-secured put net cash and carry are negative; no in-range expiry break-even.');
 E('key').dataset.numeric=JSON.stringify({current,table,cb,pb,lien,bfree});
 E('ledger').innerHTML=current.map((r,i)=>'<tr><th scope="row">'+names[i]+'</th><td>'+money(r[0])+'</td><td>'+money(r[1])+'</td><td>'+r[2].toLocaleString('en-US')+'</td><td>'+money(r[3])+'</td></tr>').join('');
 E('grid').innerHTML=table.map((rows,i)=>'<tr><th scope="row">'+money(grid[i])+'</th>'+rows.map(r=>'<td>'+money(r[0])+'</td>').join('')+'</tr>').join('');
 const max=Math.max(1,...current.map(r=>Math.abs(r[0])));
 E('chart').setAttribute('aria-label','Day 120 USD P and L: '+current.map((r,i)=>names[i]+' '+money(r[0])).join('; '));
 E('chart').innerHTML=current.map((r,i)=>{const v=r[0]/max*49;return '<div class="barrow"><span>'+names[i]+'</span><span class="track"><span class="bar'+(v<0?' neg':'')+'" style="width:'+Math.abs(v)+'%;left:'+(50+Math.min(v,0))+'%"></span></span><strong>'+money(r[0])+'</strong></div>';}).join('');
 E('secured').innerHTML='<strong>Put collateral at entry:</strong> '+m+' whole contracts reserve '+money(lien)+'; '+money(bfree)+' free after net premium. Covered calls use '+(n*100).toLocaleString('en-US')+' of the 2,000 shares.'+(n<Math.floor(n0)?' Calls skipped: opening fees exceed the premium and the stock arm has no free cash.':'')+(m<Math.floor(m0)?' Put count reduced to keep collateral fully funded after friction.':'');
 E('ranges').innerHTML=names.map((name,i)=>{const a=table.map(r=>r[i][0]);return '<li><strong>'+name+':</strong> '+money(Math.min(...a))+' to '+money(Math.max(...a))+'</li>';}).join('');
 const below=names.filter((_,i)=>stress[i][0]<-loss);
 E('risk').innerHTML='<strong>At a $90 close and '+money(loss)+' maximum loss:</strong> '+(below.length?below.join(', ')+' over the limit.':'None of the shown strategies exceeds the limit in this one test.');
}
Object.keys(base).forEach(k=>E(k).addEventListener('input',render));
E('reset').addEventListener('click',()=>{for(const [k,v] of Object.entries(base))E(k).value=v;render();});
for(const [k,v] of [['crash',90],['rally',210]])E(k).addEventListener('click',()=>{E('x').value=v;render();});
render();
