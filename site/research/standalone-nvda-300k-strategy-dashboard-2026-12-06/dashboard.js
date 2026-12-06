"use strict";
const D=21, Y=252, EPS=1e-9;
const scenarios=['Four rises','Four falls','10% reversals','20% reversals','Flat'];
const baseMoves=[[10,10,10,10],[-10,-10,-10,-10],[-10,10,-10,10],[-20,20,-20,20],[0,0,0,0]];
const specs=[
 {id:'c2',type:'cash',name:'Cash · 2% p.a.',rate:.02},
 {id:'c5',type:'cash',name:'Cash · 5% p.a.',rate:.05},
 {id:'hold',type:'stock',name:'Buy & hold NVDA'},
 ...[110,115,120].map(n=>({id:'call'+n,type:'call',n,name:'Covered call · '+n+'%'})),
 ...[90,95].map(n=>({id:'put'+n,type:'put',n,name:'Put ladder · '+n+'%'})),
 ...[120,110].map(n=>({id:'acc'+n,type:'acc',n,name:'Accumulator · '+n+'% KO'})),
 ...[110,115,120].map(n=>({id:'dec'+n,type:'dec',n,name:'Decumulator · '+n+'% sale'}))
];
const defaults=()=>({capital:300000,spot:150,iv:50,markIV:50,rate:4,cashRate:0,collRate:0,callTerm:4,lots:'economic',lag:0,minTicket:0,acc120:90,acc110:90,accGM:3,accTerm:12,accKO120:120,accKO110:110,dec110:110,dec115:115,dec120:120,ko110:90,ko115:90,ko120:90,gm110:1,gm115:1,gm120:1,ten110:12,ten115:12,ten120:12,call110:110,call115:115,call120:120,put90:90,put95:95,moves:baseMoves.map(x=>[...x]),mid:baseMoves.map(x=>x.map(()=>null)),bids:{},overrides:{}});
function pathFor(p,index){
 const path=[p.spot];
 for(let m=0;m<4;m++){
  const start=path.at(-1),end=start*(1+p.moves[index][m]/100),shock=p.mid[index][m];
  for(let d=1;d<=D;d++){
   if(shock===null) path.push(start*Math.pow(end/start,d/D));
   else {const mid=start*(1+shock/100);path.push(d<=10?start*Math.pow(mid/start,d/10):mid*Math.pow(end/mid,(d-10)/(D-10)));}
  }
 }
 return path;
}
function cdf(x){
 const t=1/(1+.2316419*Math.abs(x)),pdf=.3989422804014327*Math.exp(-x*x/2);
 const tail=pdf*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
 return x>=0?1-tail:tail;
}
const putCache=new Map();
function americanPut(s,k,T,vol,r){
 const key=[s,k,T,vol,r].join('|');
 if(putCache.has(key))return putCache.get(key);
 function tree(steps){
  const dt=T/steps,u=Math.exp(vol*Math.sqrt(dt)),dn=1/u,ratio=u*u;
  const prob=(Math.exp(r*dt)-dn)/(u-dn),df=Math.exp(-r*dt);
  if(prob<0||prob>1)return Math.max(0,k-s,k*Math.exp(-r*T)-s);
  const val=new Float64Array(steps+1);let left=s*Math.pow(dn,steps),spot=left;
  for(let i=0;i<=steps;i++,spot*=ratio)val[i]=Math.max(k-spot,0);
  for(let j=steps-1;j>=0;j--){
   left*=u;spot=left;
   for(let i=0;i<=j;i++,spot*=ratio)val[i]=Math.max(k-spot,df*((1-prob)*val[i]+prob*val[i+1]));
  }
  return val[0];
 }
 const answer=(tree(160)+tree(161))/2;
 if(putCache.size>6000)putCache.clear();
 putCache.set(key,answer);return answer;
}
function option(type,s,k,T,vol,r){
 if(T<=0)return Math.max(0,type==='put'?k-s:s-k);
 if(type==='put'&&vol>0)return americanPut(s,k,T,vol,r);
 const v=vol*Math.sqrt(T),df=Math.exp(-r*T);
 if(v<1e-10)return Math.max(0,type==='put'?k*df-s:s-k*df);
 const d1=(Math.log(s/k)+(r+vol*vol/2)*T)/v,d2=d1-v;
 return Math.max(0,type==='put'?k*df*cdf(-d2)-s*cdf(-d1):s*cdf(d1)-k*df*cdf(d2));
}
function barrier(t,s){return t.acc?s>=t.bar*(1-1e-12):s<=t.bar*(1+1e-12);}
function entitled(t,age,hit){
 if(hit)return Math.min(t.q*t.term,Math.max(t.gm*t.q,Math.floor(age*t.q/D+EPS)));
 return Math.floor(age/D)*t.q;
}
// One live contract only. Forward risk-neutral probabilities stop at first daily barrier touch.
// The funded note pays shares and, on KO, refunds unused principal. A covered sale overlay is a net forward.
function structureMark(t,s,day,p){
 if(!t)return 0;
 const age=day-t.start, steps=t.term*D-age;
 if(steps<=0||t.q===0)return 0;
 const dt=1/Y,r=p.rate/100,sigma=p.markIV/100;
 const u=Math.exp(sigma*Math.sqrt(dt)),dn=1/u,up=(Math.exp(r*dt)-dn)/(u-dn);
 const reserve=t.acc?(t.q*t.term-t.paid)*t.k:0;
 let alive=new Float64Array(steps+1),next=new Float64Array(steps+1);
 alive[0]=1;let pv=0,df=1;const discount=Math.exp(-r*dt);
 for(let j=1;j<=steps;j++){
  next.fill(0,0,j+1);
  for(let i=0;i<j;i++){next[i]+=alive[i]*(1-up);next[i+1]+=alive[i]*up;}
  const a=age+j,prev=Math.floor((a-1)/D)*t.q,scheduled=a%D===0;
  df*=discount;let price=s*Math.pow(dn,j);
  for(let i=0;i<=j;i++,price*=u*u){
   const mass=next[i];if(mass===0)continue;
   const hit=barrier(t,price);
   if(hit||scheduled){
    const target=entitled(t,a,hit),units=target-prev;
    let payoff=t.acc?units*price:units*(t.k-price);
    if(hit&&t.acc)payoff+=(t.term*t.q-target)*t.k;
    pv+=df*mass*payoff;
   }
   if(hit)next[i]=0;
  }
  [alive,next]=[next,alive];
 }
 return pv-reserve;
}
function run(spec,path,p,scenarioIndex){
 const C=p.capital, S0=p.spot,kind=spec.type, n=spec.n;
 let free=C,shares=0,basis=0,reserve=0,real=0,interest=0,received=0,usedPremium=0;
 let ticket=null,pending=null,oc=[],assignments=0,rolls=0;
 const events=[],snapshots=[],legs=[];
 const say=(d,x)=>events.push({d,s:path[d],x});
 const amt=x=>'$'+x.toLocaleString('en-US',{maximumFractionDigits:2});
 const units=x=>x.toLocaleString('en-US',{maximumFractionDigits:3});
 function buy(q,k){shares+=q;basis+=q*k;}
 function sell(q,k){
  const cost=shares?basis*q/shares:0;real+=q*k-cost;basis-=cost;shares-=q;free+=q*k;
  if(Math.abs(shares)<1e-8){shares=0;basis=0;}
 }
 function startAcc(d,budget,again){
  if(budget<=0)return;
  if(budget+EPS<p.minTicket){say(d,'Re-entry blocked by minimum ticket. Cash held. Funding gap '+amt(p.minTicket-budget)+'.');return;}
  const term=p.accTerm,k=path[d]*p[spec.id]/100,q=Math.floor((budget+EPS)/(term*k));
  if(!q){say(d,'Budget buys fewer than one share per monthly fixing. Cash held.');return;}
  const locked=q*term*k;free-=locked;reserve=locked;
  ticket={acc:true,q,term,k,gm:p.accGM,bar:path[d]*p['accKO'+n]/100,start:d,paid:0,budget};
  if(again)rolls++;
  say(d,(again?'Roll':'Open')+' '+amt(budget)+' budget at '+amt(path[d])+'. Buy '+units(q)+' shares/month at '+amt(k)+'; KO '+amt(ticket.bar)+'. Funded '+amt(locked)+'.');
 }
 function openOption(d,typ,k,T,q,key){
  if(q<=0)return;
  const quote=p.bids[key],has=quote!==undefined&&quote!==null&&d===0;
  const v=has?quote:option(typ,path[d],k,T/12,p.iv/100,p.rate/100);
  const leg={typ,k,q,exp:d+T*D,v,opened:d};oc.push(leg);received+=v*q;free+=v*q;
  if(typ==='put'){free-=q*k;reserve+=q*k;}
  if(d===0)legs.push({...leg,custom:has,tenor:T});
  say(d,'Sell '+typ+' on '+units(q)+' shares at '+amt(k)+', '+T+'M; premium '+amt(q*v)+'.');
 }
 function callWrite(d){
  const q=p.lots==='listed'?Math.floor((shares+EPS)/100)*100:shares;
  openOption(d,'call',path[d]*p[spec.id]/100,p.callTerm,q,spec.id);
 }
 if(['stock','call','dec'].includes(kind)){
  const q=Math.floor(C/S0+EPS);buy(q,S0);free-=q*S0;say(0,'Buy '+units(q)+' shares at '+amt(S0)+'.');
 }
 if(kind==='call')callWrite(0);
 if(kind==='put'){
  const k=S0*p[spec.id]/100;
  const q=p.lots==='listed'?Math.floor(C/12/k/100+EPS)*100:C/12/k;
  for(let m=1;m<=12;m++)openOption(0,'put',k,m,q,spec.id+'_'+m);
  if(!q)say(0,'Each sleeve is smaller than one standard contract. All cash held.');
 }
 if(kind==='acc')startAcc(0,C,false);
 if(kind==='dec'){
  const term=p['ten'+n],q=Math.floor(shares/term),k=S0*p[spec.id]/100;
  if(q>0)ticket={acc:false,q,k,term,bar:S0*p['ko'+n]/100,gm:p['gm'+n],start:0,paid:0};
  say(0,'Cover '+units(q*term)+' shares for '+term+' months, '+units(q)+' shares/month at '+amt(k)+'.');
 }
 function record(d){
  const s=path[d],m=d/D;
  if(kind==='cash'){
   const income=C*spec.rate*m/12;
   snapshots.push({nav:C+income,pnl:income,free:C+income,shares:0,equity:0,reserve:0,mark:0,rawMark:0,core:C+income,real:0,unreal:0,interest:income,premium:0,realOpt:0,open:0,committedShares:0,rolls:0,modelled:false,assigned:0,override:false});return;
  }
  let mark=structureMark(ticket,s,d,p);
  for(const o of oc)mark-=o.q*option(o.typ,s,o.k,(o.exp-d)/Y,p.markIV/100,p.rate/100);
  const rawMark=mark,manual=p.overrides[scenarioIndex+'_'+spec.id];
  const has=d===4*D&&ticket&&manual!==null&&manual!==undefined;
  if(has)mark=manual;
  const core=free+reserve+shares*s, nav=core+mark;
  snapshots.push({nav,pnl:nav-C,free,shares,equity:shares*s,reserve,mark,rawMark,core,real,unreal:shares*s-basis,interest,premium:received,realOpt:usedPremium,open:oc.length,committedShares:ticket&&!ticket.acc?ticket.q*ticket.term-ticket.paid:0,rolls,modelled:!!ticket,override:!!has,assigned:assignments});
 }
 record(0);
 for(let d=1;d<=4*D;d++){
  if(kind==='cash'){if(d%D===0)record(d);continue;}
  const inc=free*Math.expm1(Math.log1p(p.cashRate/100)/Y)+(kind==='put'?reserve*Math.expm1(Math.log1p(p.collRate/100)/Y):0);free+=inc;interest+=inc;
  if(pending&&pending.d===d){const b=pending.b;pending=null;startAcc(d,Math.min(b,free),true);}
  if(ticket&&d>ticket.start){
   const t=ticket,age=d-t.start,hit=barrier(t,path[d]);
   if(hit||age%D===0){
    const total=entitled(t,age,hit),q=total-t.paid;
    if(t.acc){reserve-=q*t.k;buy(q,t.k);}else sell(q,t.k);
    t.paid=total;
    if(q||hit)say(d,(hit?'KO · ':'')+(t.acc?'Buy ':'Sell ')+units(q)+' shares at '+amt(t.k)+'. Cumulative on this ticket '+units(total)+'.');
    if(hit||age===t.term*D){
     ticket=null;
     if(t.acc){
      const refund=Math.max(0,reserve);free+=refund;reserve=0;
      if(hit&&total<t.q*t.term){
       const b=t.budget*(1-total/(t.q*t.term));say(d,'Funded principal released '+amt(refund)+'. Roll budget '+amt(b)+' including the proportional sizing residual. Prior shares retained.');
       if(p.lag===0)startAcc(d,Math.min(b,free),true);else pending={d:d+p.lag,b:Math.min(b,free)};
      }
     }
    }
   }
  }
  const expired=oc.filter(o=>o.exp===d);oc=oc.filter(o=>o.exp!==d);
  for(const o of expired){
   const exercised=o.typ==='put'?path[d]<o.k*(1-1e-12):path[d]>o.k*(1+1e-12);
   usedPremium+=o.v*o.q;
   if(o.typ==='put'){reserve-=o.q*o.k;if(exercised){buy(o.q,o.k);assignments++;}else free+=o.q*o.k;}
   else if(exercised){sell(o.q,o.k);assignments++;}
   say(d,o.typ+' expiry · '+(exercised?'assigned '+units(o.q)+' shares at '+amt(o.k):'expired without assignment')+'.');
  }
  if(kind==='call'&&p.callTerm===1&&d%D===0&&d<4*D&&shares>=1&&expired.length)callWrite(d);
  if(d%D===0)record(d);
 }
 return {snapshots,events,legs,pending};
}

const $=id=>document.getElementById(id);
const F=(n,d=0)=>Math.abs(n)<.5/(10**d)?'0':Math.abs(n).toLocaleString('en-US',{maximumFractionDigits:d});
const cash=(v,d=0)=>(v<-.5/10**d?'−':'')+'$'+F(v,d);
const pnl=v=>(v>.499?'+':'')+cash(v);
const pct=(v,d=2)=>(v<0?'−':'')+F(v,d)+'%';
const sign=v=>v<-.499?'down':v>.499?'up':'';
const modeNames={cash:'Cash control',stock:'Shares',call:'Covered call',put:'Put ladder',acc:'Accumulator',dec:'Decumulator'};
const colours=['#16765a','#ac4235','#446fa4','#895d17','#655480'];
let P=defaults(),sc=0,sid='acc120',metric='pnl',book=[],paths=[],names=[];
const storageKey='nvda-300k-public-v1';
try{const s=JSON.parse(localStorage.getItem(storageKey)||'null');if(s&&s.capital>0&&s.mid?.length===5)P=Object.assign(defaults(),s);}catch(e){}
const table=(heads,rows)=>'<table><thead><tr>'+heads.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
function shortName(x){if(x.type==='acc')return 'Accumulator · '+P['accKO'+x.n]+'% KO';if(x.type==='dec')return 'Decumulator · '+P[x.id]+'% sale';if(x.type==='call')return 'Covered call · '+P[x.id]+'%';if(x.type==='put')return 'Put ladder · '+P[x.id]+'%';return x.name;}
function tag(x){return '<span class="tag '+x.type+'">'+shortName(x)+'</span>';}
function namePath(i){return (P.moves[i].some((v,j)=>v!==baseMoves[i][j])||P.mid[i].some(v=>v!==null))?'Edited path '+(i+1):scenarios[i];}
function input(key,min,max,value,opt={}){return '<input type="number" data-key="'+key+'" min="'+min+'" max="'+max+'" step="'+(opt.step||'any')+'" value="'+(value??'')+'" '+(opt.optional?'':'required')+' aria-label="'+(opt.label||key)+'" '+(opt.placeholder?'placeholder="'+opt.placeholder+'"':'')+'>';}
const rowField=(name,html)=>'<label>'+name+html+'</label>';
const select=(key,list)=>'<select data-key="'+key+'">'+list.map(([v,l])=>'<option value="'+v+'" '+(String(P[key])===String(v)?'selected':'')+'>'+l+'</option>').join('')+'</select>';
function inputs(){
 $('globalinputs').innerHTML=[
 ['Capital · USD','capital',100,100000000],['Entry spot · USD','spot',1,10000],['Entry option IV · %','iv',1,250],['Valuation IV · %','markIV',1,250],['Risk-free rate · %','rate',0,12],['Free cash yield · %','cashRate',0,30],['Put collateral yield · %','collRate',0,30],['Rollover lag · trading days','lag',0,63,1],['Minimum accumulator ticket · USD','minTicket',0,100000000],['Accumulator guarantee · months','accGM',1,12,1],['Accumulator tenor · months','accTerm',1,24,1]
 ].map(([title,key,lo,hi,step])=>rowField(title,input(key,lo,hi,P[key],{step,label:title}))).join('')+
 rowField('Covered-call tenor',select('callTerm',[[4,'4 months · single call'],[1,'1 month · rewrite'],[12,'12 months · single call']]))+
 rowField('Option sizing',select('lots',[['listed','Listed · 100-share lots'],['economic','Economic · full sleeves']]));
 $('structures').innerHTML=table(['Strategy','Buy / sell strike · %','KO · % of entry','Guarantee · months','Tenor · months'],specs.filter(x=>['acc','dec'].includes(x.type)).map(x=>{const acc=x.type==='acc',n=x.n;return [tag(x),input(x.id,1,300,P[x.id],{label:x.name+' strike'}),input((acc?'accKO':'ko')+n,acc?100.01:1,acc?300:99.99,P[(acc?'accKO':'ko')+n],{label:x.name+' KO'}),acc?P.accGM:input('gm'+n,1,12,P['gm'+n],{step:1,label:x.name+' guarantee'}),acc?P.accTerm:input('ten'+n,1,24,P['ten'+n],{step:1,label:x.name+' tenor'})]}));
 $('pathinputs').innerHTML=table(['Path','Month 1 · %','Month 2 · %','Month 3 · %','Month 4 · %'],P.moves.map((m,i)=>[namePath(i),...m.map((v,j)=>input('move_'+i+'_'+j,-90,150,v,{label:'Path '+(i+1)+' month '+(j+1)+' return'}))]));
 $('midinputs').innerHTML=P.mid[sc].map((v,j)=>rowField(namePath(sc)+' · M'+(j+1)+' day 10 (%)',input('mid_'+sc+'_'+j,-90,150,v,{optional:true,placeholder:'Smooth path'}))).join('');
 let opts=specs.filter(x=>['call','put'].includes(x.type));
 $('optinputs').innerHTML=table(['Instrument','Strike %','Expiry','Entry bid / share','Model / share'],opts.flatMap(x=>{const ts=x.type==='call'?[P.callTerm]:Array.from({length:12},(_,j)=>j+1);return ts.map((m,j)=>{const key=x.type==='call'?x.id:x.id+'_'+m;const k=P.spot*P[x.id]/100;return [j?'':tag(x),j?'':input(x.id,1,300,P[x.id],{label:x.name+' strike'}),m+'M',input('bid_'+key,0,100000,P.bids[key],{optional:true,placeholder:'Model',label:x.name+' '+m+' month premium'}),cash(option(x.type,P.spot,k,m/12,P.iv/100,P.rate/100),2)];});}));
 $('markinputs').innerHTML=specs.filter(x=>['acc','dec'].includes(x.type)).map(x=>{const b=book[sc][x.id].snapshots[4];return rowField(shortName(x)+(b.modelled?' · '+namePath(sc):' · closed'),b.modelled?input('mark_'+sc+'_'+x.id,-1e10,1e10,P.overrides[sc+'_'+x.id],{optional:true,placeholder:'Model '+cash(b.rawMark)}):'<span class="small"> &nbsp;No open contract</span>');}).join('');
}
function results(){
 document.querySelector('h1').textContent='Is the NVDA accumulator the best use of US'+cash(P.capital)+'?';
 const selected=specs.find(x=>x.id===sid);
 names=paths.map((_,i)=>namePath(i));
 $('sc').innerHTML=names.map((n,i)=>'<option value="'+i+'" '+(i===sc?'selected':'')+'>'+n+'</option>').join('');
 $('strategy').innerHTML=specs.map(x=>'<option value="'+x.id+'" '+(x.id===sid?'selected':'')+'>'+shortName(x)+'</option>').join('');
 const data=specs.map(x=>book[sc][x.id].snapshots[4]);const all=paths.map((p,i)=>specs.map(x=>book[i][x.id].snapshots[4]));
 const peaks=all.map(a=>Math.max(...a.map(x=>x.nav)));const best=all.map((a,i)=>specs.filter((x,j)=>Math.abs(a[j].nav-peaks[i])<.01));
 const awins=best.filter(set=>set.some(s=>s.type==='acc')).length;
 $('intro').innerHTML='<b>The accumulator leads in '+awins+' of '+paths.length+' paths under these inputs.</b> Compare the cost of buying at a discount with the rallies you may miss and the purchases you still owe after a fall.';
 $('hero').innerHTML=[[cash(P.capital),'Starting capital per strategy'],[cash(P.capital/12),'Budget per put expiry'],[pnl(P.capital*.05*4/12),'Four-month hurdle at 5% p.a.']].map(([v,l])=>'<div><b>'+v+'</b><small>'+l+'</small></div>').join('');
 $('basis').innerHTML='<b>Model basis.</b> '+cash(P.spot,2)+' entry spot · '+pct(P.iv)+' entry IV / '+pct(P.markIV)+' valuation IV · '+pct(P.rate)+' risk-free rate · '+P.callTerm+'M calls · '+(P.lots==='listed'?'listed contract lots':'fully allocated economic sleeves')+' · '+P.lag+'-day re-entry lag · '+cash(P.minTicket)+' minimum ticket. Premiums are hypothetical unless entered below.';
 const value=b=>metric==='pnl'?pnl(b.pnl):metric==='nav'?cash(b.nav):pct(b.pnl/P.capital*100);
 $('matrix').innerHTML='<table><thead><tr><th>Strategy</th>'+names.map((n,i)=>'<th>'+n+'<br><span class="lower">NVDA '+pct(100*(paths[i].at(-1)/P.spot-1))+'</span></th>').join('')+'<th>Best / worst P&amp;L</th></tr></thead><tbody>'+specs.map(x=>{
  const b=all.map(a=>a[specs.indexOf(x)]);return '<tr class="'+(x.id===sid?'focusrow':'')+'"><td><button type="button" data-sel="'+x.id+'" data-sc="'+sc+'">'+tag(x)+'</button></td>'+b.map((s,i)=>'<td class="'+(Math.abs(s.nav-peaks[i])<.01?'winner ':'')+sign(s.pnl)+'"><button type="button" data-sel="'+x.id+'" data-sc="'+i+'" aria-label="'+shortName(x)+', '+names[i]+', '+value(s)+'">'+value(s)+'</button></td>').join('')+'<td>'+pnl(Math.max(...b.map(q=>q.pnl)))+' / '+pnl(Math.min(...b.map(q=>q.pnl)))+'</td></tr>';}).join('')+'</tbody></table>';
 const leaders=best[sc].map(x=>shortName(x)).join(' and '),selData=book[sc];
 const b120=selData.acc120.snapshots[4],b110=selData.acc110.snapshots[4],strong=b120.nav>=b110.nav?specs[8]:specs[9],other=strong.id==='acc120'?b110:b120;
 const nonacc=specs.filter(x=>x.type!=='acc').sort((a,b)=>selData[b.id].snapshots[4].nav-selData[a.id].snapshots[4].nav)[0],alt=selData[nonacc.id].snapshots[4];
 $('takeaway').innerHTML='<b>'+names[sc]+' · '+leaders+' finishes first.</b> '+shortName(strong)+' finishes '+cash(Math.abs(b120.nav-b110.nav))+' ahead of the other accumulator. Its month-four P&amp;L is '+pnl(Math.max(b120.pnl,b110.pnl))+'.';
 $('decision').innerHTML='<div class="scroll">'+table(['Structure','Ending P&L','vs 5% cash','vs strongest alternative¹','Open mark used','Mark to tie 5% cash','Mark to tie alternative¹'],[specs[8],specs[9]].map(x=>{const b=selData[x.id].snapshots[4];return [tag(x),pnl(b.pnl),pnl(b.nav-selData.c5.snapshots[4].nav),pnl(b.nav-alt.nav),pnl(b.mark),b.modelled?pnl(selData.c5.snapshots[4].nav-b.core):'Closed',b.modelled?pnl(alt.nav-b.core):'Closed'];}))+'</div><p class="small"><b>¹ '+shortName(nonacc)+'.</b> The accumulator wins when its signed open adjustment exceeds the threshold. A negative threshold is the maximum loss the open note can absorb before giving up the lead.</p>';
 $('rank').innerHTML=specs.slice().sort((a,b)=>selData[b.id].snapshots[4].nav-selData[a.id].snapshots[4].nav).map(x=>{const v=selData[x.id].snapshots[4].pnl;return '<div class="rank '+x.type+'">'+tag(x)+'<span class="track"><i style="width:'+100*Math.abs(v)/Math.max(1,...data.map(s=>Math.abs(s.pnl)))+'%"></i></span><span class="v '+sign(v)+'">'+pnl(v)+'</span></div>';}).join('');
 const lotRows=specs.filter(x=>x.type==='put').map(x=>{
  const ordered=['economic','listed'].map(lots=>run(x,paths[sc],{...P,lots},sc));
  return [tag(x),...ordered.flatMap(v=>[cash(v.snapshots[0].reserve),pnl(v.snapshots[4].pnl)])];
 });
 $('lotcheck').innerHTML=table(['Ladder','Full-sleeve collateral','Full-sleeve P&L','Listed collateral','Listed P&L'],lotRows);
 drawChart();const visible=selData[sid],b=visible.snapshots[4];$('posintro').innerHTML='<strong>'+shortName(selected)+' · '+names[sc]+'.</strong> Month-four NVDA '+cash(paths[sc].at(-1),2)+'. The event log uses model trading days from entry.';
 $('positionmetrics').innerHTML=[['Ending wealth',cash(b.nav)],['P&L / capital',pnl(b.pnl)+' / '+pct(b.pnl/P.capital*100)],['NVDA shares',F(b.shares,P.lots==='economic'?3:0)],['Open adjustment',pnl(b.mark)]].map(([label,val])=>'<div class="metric"><span>'+label+'</span><b>'+val+'</b></div>').join('');
 const rows=[['NVDA · USD/share',(z,j)=>cash(paths[sc][j*D],2)],['Available cash',z=>cash(z.free)],['Put collateral / note principal',z=>cash(z.reserve)],['Shares held',z=>F(z.shares,P.lots==='economic'?3:0)],['Shares at scenario spot',z=>cash(z.equity)],['Cash + principal + shares',z=>cash(z.core)],['Open derivative adjustment',z=>pnl(z.mark)],['Total economic wealth',z=>cash(z.nav)],['P&L vs original budget',z=>pnl(z.pnl)],['Realised share-sale P&L',z=>pnl(z.real)],['Unrealised share P&L',z=>pnl(z.unreal)],['Premium received to date',z=>cash(z.premium)],['Premium on expired options',z=>cash(z.realOpt)],['Cash interest earned',z=>cash(z.interest)],['Open option expiries',z=>z.open],['Remaining covered decumulator shares',z=>F(z.committedShares)],['Accumulator rollovers',z=>z.rolls]];
 $('trace').innerHTML=table(['Component · USD unless specified','M0 · model','M1','M2','M3','M4'],rows.map(([l,fn])=>[l,...visible.snapshots.map(fn)]));
 let note='<strong>Entry and exit marks.</strong> The inception adjustment is '+pnl(visible.snapshots[0].mark)+'. '+(b.override?'A dealer adjustment replaces the calculated '+pnl(b.rawMark)+' at month four.':'The month-four adjustment is '+pnl(b.mark)+'.');
 if(selected.type==='put'||selected.type==='call'){const g=visible.legs;note+='<div class="scroll">'+table(['Entry leg','Strike','Share equivalent','Contract equivalent','Premium/share','Gross premium','Collateral reserved'],g.map(o=>[o.tenor+'M',cash(o.k,2),F(o.q,3),F(o.q/100,3),cash(o.v,2)+(o.custom?' · entered':' · model'),cash(o.q*o.v),o.typ==='put'?cash(o.q*o.k):'Covered by shares']))+'</div>';}
 if(visible.pending)note+=' A rollover budget of '+cash(visible.pending.b)+' awaits model day '+visible.pending.d+'.';
 $('strikenote').innerHTML='<div class="panel">'+note+'</div>';
 $('events').innerHTML=visible.events.length?table(['Trading day','NVDA','Event'],visible.events.map(e=>[e.d,cash(e.s,2),e.x])):'<p>Simple interest accrues over four months.</p>';
 inputs();
}
function drawChart(){
 const w=620,h=275,L=55,R=54,T=20,B=34;const vals=paths.flat(),vmin=Math.min(...vals),vmax=Math.max(...vals),pad=Math.max(1,(vmax-vmin)*.10);const lo=Math.max(0,vmin-pad),hi=vmax+pad;
 const xx=d=>L+(w-R-L)*d/(4*D),yy=v=>T+(h-T-B)*(hi-v)/(hi-lo);
 let html='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Five daily NVDA price paths"><title>Five NVDA scenario paths</title>';
 for(let j=0;j<=4;j++){const val=lo+(hi-lo)*j/4,y=yy(val);html+='<path d="M'+L+' '+y+'H'+(w-R)+'" stroke="#dce4e8"/><text x="'+(L-7)+'" y="'+(y+4)+'" text-anchor="end" font-size="13" fill="#536777">'+cash(val,0)+'</text>';const x=xx(j*D);html+='<text x="'+x+'" y="'+(h-9)+'" text-anchor="middle" font-size="13" fill="#536777">M'+j+'</text>';}
 const order=[0,1,2,3,4].filter(i=>i!==sc).concat(sc);order.forEach(i=>{const p=paths[i];html+='<polyline points="'+p.map((v,d)=>xx(d).toFixed(2)+','+yy(v).toFixed(2)).join(' ')+'" stroke="'+colours[i]+'" stroke-width="'+(i===sc?3.6:1.8)+'" fill="none"/>';for(let j=0;j<=4;j++)html+='<circle cx="'+xx(j*D)+'" cy="'+yy(p[j*D])+'" r="'+(i===sc?3.5:2)+'" fill="'+colours[i]+'"><title>'+names[i]+' M'+j+' '+cash(p[j*D],2)+'</title></circle>';});
 $('pathchart').innerHTML=html+'</svg>';$('legend').innerHTML=names.map((n,i)=>'<span><i style="--lc:'+colours[i]+'"></i>'+n+'</span>').join('');$('pathrow').innerHTML=table(['Path','M1','M2','M3','M4'],paths.map((p,i)=>[names[i],...[1,2,3,4].map(j=>cash(p[j*D],2))]));
}
function compute(){paths=P.moves.map((_,i)=>pathFor(P,i));book=paths.map((path,i)=>Object.fromEntries(specs.map(x=>[x.id,run(x,path,P,i)])));results();}
$('matrix').addEventListener('click',e=>{const b=e.target.closest('[data-sel]');if(!b)return;sid=b.dataset.sel;sc=Number(b.dataset.sc);results();$('position').scrollIntoView({behavior:'smooth'});});
$('sc').onchange=e=>{sc=+e.target.value;results();};$('strategy').onchange=e=>{sid=e.target.value;results();};$('metric').onchange=e=>{metric=e.target.value;results();};
$('params').addEventListener('change',e=>{
 const el=e.target,key=el.dataset.key;if(!key)return;
 if(!el.checkValidity()){el.reportValidity();$('err').textContent='Correct the highlighted input to update results. The scorecard still shows the last valid inputs.';return;}
 const v=el.value===''?null:key==='lots'?el.value:Number(el.value);const old=JSON.parse(JSON.stringify(P));
 if(key.startsWith('move_')||key.startsWith('mid_')){const [root,i,j]=key.split('_');P[root==='move'?'moves':'mid'][i][j]=v;}
 else if(key.startsWith('bid_'))P.bids[key.slice(4)]=v;
 else if(key.startsWith('mark_'))P.overrides[key.slice(5)]=v;
 else P[key]=v;
 if(P.accGM>P.accTerm||[110,115,120].some(n=>P['gm'+n]>P['ten'+n])){P=old;$('err').textContent='Guarantee cannot exceed tenor. Previous valid terms still apply.';return;}
 if(Math.min(P.markIV,P.iv)/100<=P.rate/100/Math.sqrt(160)){P=old;$('err').textContent='Entry IV and valuation IV must exceed the binomial minimum for the selected rate.';return;}
 $('err').textContent='';try{localStorage.setItem(storageKey,JSON.stringify(P));}catch(e){}compute();
});
$('reset').onclick=()=>{P=defaults();try{localStorage.removeItem(storageKey);}catch(e){}$('err').textContent='';compute();};
compute();
