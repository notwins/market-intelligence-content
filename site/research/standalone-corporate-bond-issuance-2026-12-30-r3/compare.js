'use strict';
const workbookNames=['V','WMT','NVDA','MA','AAPL','MSFT','AMZN','GOOGL','AMD','META'];
const quoted=rows.filter(x=>x.currency==='USD'&&x.structure==='Fixed'&&x.benchmark==='US Treasury'&&x.basis==='Reported'&&x.yieldBasis==='Reported'&&x.spread!=null&&x.issueYield!=null);
const matches=(x,g)=>g==='all'||g==='mi'&&x.miRank||g==='sp'&&x.spRank||g==='top'&&x.spRank&&x.spRank<=50||g==='book'&&workbookNames.includes(x.ticker)||g==='t:'+x.ticker;
const sameDeal=x=>x.benchmarkBasis==='Reported'&&x.baseYield!=null&&Math.abs((x.issueYield-x.baseYield)*100-x.spread)<1e-5;
const median=(a,k)=>{const b=a.map(x=>x[k]).filter(x=>x!=null).sort((x,y)=>x-y),n=b.length;return n?(b[(n-1)>>1]+b[n>>1])/2:null};
const transactionDate=x=>x.pricing||x.settlement;
const shortDate=x=>date(transactionDate(x)).slice(0,6)+(x.pricing?'':'*');
const dealTitle=x=>`${x.company} · ${date(transactionDate(x))}${x.pricing?'':' (issue)'} · ${pc(x.baseYield)} UST + ${bp(x.spread)} bp = ${pc(x.issueYield)} · ${x.cusip||x.isin||''}`;
const heatBand=x=>x==null?'na':x<50?'h0':x<75?'h1':x<100?'h2':x<150?'h3':x<200?'h4':'h5';
const heat=x=>`<span class="heat spreadText ${heatBand(x)}">${bp(x)}</span>`;
const logo=x=>marks[x.ticker]?`<img src="${marks[x.ticker]}" alt="" width="23" height="23">`:'<span class="noMark" aria-hidden="true"></span>';
const inTenor=x=>x.tenor>=Number(val('maturity'))-.5&&x.tenor<Number(val('maturity'))+.5;
const nameOf=id=>$(id).selectedOptions[0].text;
const pref=(k,d)=>$(k).value=d;
const issueNames=[...new Map(quoted.map(x=>[x.ticker,x.company]))].sort((a,b)=>a[0].localeCompare(b[0]));
for(const id of ['population','peers']){
 const og=document.createElement('optgroup');og.label='Single issuer';
 for(let [t,c] of issueNames)og.append(new Option(t+' · '+c,'t:'+t));
 $(id).append(og);
}
let bucket=0, years=[],selectedDeals=[],plotDeals=[], samples=[];
const nice=v=>{const step=v>400?100:v>200?100:v>100?50:20;return Math.max(step,Math.ceil(v/step)*step)};
function activeSet(list,desc){
 $('reset').click(); limitedRows=new Set(list);put('scope',desc);$('subsetNotice').hidden=false;render();$('archive').scrollIntoView({block:'start'});
}
// Fit a whole number of columns in each scroll window, including on phones.
function fitPlot(id,selector,unit,align){
 const root=$(id),chart=root.querySelector(selector);
 if(!chart){root.nextElementSibling.hidden=true;return}
 const n=+chart.style.getPropertyValue('--n'),space=root.clientWidth-root.firstElementChild.offsetWidth;
 if(space<=0)return;
 const count=Math.min(n, Math.max(1,Math.floor(space/unit)));
 chart.style.minWidth=(space*n/count)+'px';
 const active=chart.querySelector('.active');
 if(align)root.scrollLeft=active?Math.max(0,(+active.dataset.ix-Math.floor(count*.6))*space/count):0;
 root.nextElementSibling.hidden=n<=count;
}
function drawYears(reset=false){
 const universe=val('population'),m=+val('maturity'),prev=+val('focusyear')||2026;
 const byTenor=quoted.filter(inTenor);
 const first=Math.min(...byTenor.map(r=>r.year),2026);
 years=yrList.filter(y=>y>=first).map(year=>{
  const a=byTenor.filter(x=>x.year===year&&matches(x,universe));
  return {year,a,n:a.length,spread:median(a,'spread'),yield:median(a,'issueYield'),ust:median(a,'baseYield')};
 });
 const available=years.filter(y=>y.n),ymax=nice(Math.max(0,...available.map(y=>y.spread)));
 const selected=years.find(x=>x.year===prev&&(!reset||x.n))||available.at(-1)||years.at(-1);
 $('focusyear').replaceChildren(...years.slice().reverse().map(y=>new Option(y.year+(y.n?'':' —'),y.year)));
 pref('focusyear',selected.year);samples=selected.a;
 put('annual-date',first+'–2026');put('annual-ins','USD · FIXED RATE · '+(m-.5)+' TO UNDER '+(m+.5)+' YEARS');
 const summary=drawHistory(years,selected);
 function restoreYear(){put('hoverYear',summary(selected))}
 restoreYear();
 for(let b of $('trend').querySelectorAll('button')){
  const v=years[b.dataset.ix];b.onmouseenter=b.onfocus=()=>put('hoverYear',summary(v));
  b.onblur=b.onmouseleave=restoreYear;b.onclick=()=>{pref('focusyear',v.year);bucket=0;drawYears();$('trend').querySelector('.active').focus({preventScroll:true})};
 }
 const s=selected,prior=years.find(q=>q.year===s.year-1&&q.n);
 const change=s.n&&prior?bp(s.spread-prior.spread)+' bp vs '+prior.year:'';
 $('focusCard').innerHTML=`<div class="over">${s.year} · ${m}Y MEDIANS</div><div class="heroSpread spreadText ${heatBand(s.spread)}">${bp(s.spread)}${s.n?' bp':''}</div><small>${change||num(s.n)+' qualifying sales'}</small><div class="mini"><div>Issue yield <b class="yieldText ${level(s.yield)}">${pc(s.yield)}</b></div><div>US Treasury <b class="ustText ${level(s.ust)}">${pc(s.ust)}</b></div></div>
 <button id="showYear" ${s.n?'':'disabled'}>See ${num(s.n)} ${s.n===1?'record':'records'} ↓</button>`;
 $('showYear').onclick=()=>activeSet(samples,`${s.year} · ${m}Y · ${nameOf('population')} · reported spreads and yields`);
 displayYears();
 let high=available.toSorted((a,b)=>b.spread-a.spread)[0],low=available.toSorted((a,b)=>a.spread-b.spread)[0];
 put('annual-find',m===10&&universe==='all'?'The median spread was +90 bp in both 2021 and 2026. The median issue yield rose 300.6 bp, from 2.344% to 5.35%.':available.length>1?`${nameOf('population')} · ${m}Y spreads ranged from ${bp(low.spread)} bp in ${low.year} to ${bp(high.spread)} bp in ${high.year}.`:available.length?'Only one year has qualifying deals. A trend needs more observations.':'No qualifying issues. Try a different maturity or company.');
 if(val('priceView')==='rates'&&available.length>1){
 const b=selected.n?selected:available.at(-1),a=available.filter(v=>v.year<b.year).at(-1)||available.find(v=>v.year!==b.year);
 if(a.year<b.year)put('annual-find',`${a.year} to ${b.year} · Median issue yield moved from ${pc(a.yield)} to ${pc(b.yield)} (${bp((b.yield-a.yield)*100)} bp). The median Treasury yield changed ${bp((b.ust-a.ust)*100)} bp.`);
 else put('annual-find',b.year+' · Median issue yield '+pc(b.yield)+' and Treasury yield '+pc(b.ust)+'. This is the earliest year with matching records.');
 }
 put('annual-limit',`Separate medians for ${num(available.reduce((t,y)=>t+y.n,0))} deals. They need not add up. Implied Treasury benchmarks are included. Issuer mix varies.`);
 drawPeers();
}
function drawPeers(){
 const year=Number(val('focusyear')), m=val('maturity'),grouping=val('peers'),order=val('order');
 let sample=quoted.filter(x=>x.year===year&&inTenor(x)&&matches(x,grouping));
 const orig=sample.filter(sameDeal).sort((a,b)=>transactionDate(b).localeCompare(transactionDate(a))||(b.size||0)-(a.size||0));
 const ids=new Set();selectedDeals=val('mode')==='last'?orig.filter(x=>!ids.has(x.ticker)&&ids.add(x.ticker)):orig.slice();
 const byIssuer=(a,b)=>a.ticker.localeCompare(b.ticker);
 selectedDeals.sort((a,b)=>order==='date'?transactionDate(a).localeCompare(transactionDate(b))||byIssuer(a,b):order==='ticker'?byIssuer(a,b):b[order]-a[order]||byIssuer(a,b));
 const n=selectedDeals.length,pages=Math.ceil(n/10);
 bucket=Math.max(0,Math.min(pages-1,bucket));plotDeals=selectedDeals.slice(bucket*10,bucket*10+10);
 put('setNumber',n?`${1+bucket*10}–${10*bucket+plotDeals.length} of ${n}`:'0 deals');
 $('backSet').disabled=bucket===0;$('nextSet').disabled=bucket+1>=pages;$('viewset').disabled=!n;
 put('selection',`${nameOf('peers')} · ${orig.length} matched ${orig.length===1?'sale':'sales'} · ${new Set(orig.map(x=>x.ticker)).size} ${new Set(orig.map(x=>x.ticker)).size===1?'issuer':'issuers'}`);
 put('peerTitle',`${year} · ${m}-year company comparison`);
 for(let id of ['issuers','stack'])put(id+'-date',year+' · '+m+'Y');
 displayDealTable();
 const omitted=sample.length-orig.length;
 put('matchnote',`Only matching, published UST benchmarks enter these charts. ${omitted} of ${sample.length} deals excluded.${plotDeals.some(x=>!x.pricing)?' * Issue date used.':''}${val('mode')==='last'?' Latest per issuer uses the largest deal on tied dates.':''}`);
 if(!n){
  $('stackChart').nextElementSibling.hidden=true;
  for(let id of ['rank','stackChart'])$(id).innerHTML='<div class="noData">No matching deals. Try another year, maturity or issuer group.</div>';
  put('issuers-find','Missing deals have no spread observation.');put('stack-find','A matching Treasury yield is required.');return;
 }
 const max=nice(Math.max(...selectedDeals.map(x=>x.spread))),ylim=Math.ceil(Math.max(...selectedDeals.map(x=>x.issueYield))+.22);
 const ticks=[0,.25,.5,.75,1];
 $('rank').innerHTML=`<div class="rankrow scale"><span>Issuer</span><div>${ticks.map(t=>`<span>${num(t*max,1)}</span>`).join('')}</div><span>bp</span><span>Date</span></div>`+
 plotDeals.map(x=>`<button class="rankrow" data-idx="${lookups.get(x)}" aria-label="${esc(dealTitle(x))}" title="${esc(dealTitle(x))}"><span>${logo(x)}<b>${esc(x.ticker)}</b></span><span class="spreadRail"><i class="${heatBand(x.spread)}" style="width:${100*x.spread/max}%"></i></span>${heat(x.spread)}<span>${shortDate(x)}</span></button>`).join('');
 const step=ylim<=5?1:2,tic=Array.from({length:Math.floor(ylim/step)+1},(_,i)=>i*step);
 const vper=y=>y*100/ylim;
 const lowBase=plotDeals.some(x=>vper(x.baseYield)<15);
 $('stackChart').innerHTML=`<div class="scaley">${tic.map(t=>`<span style="bottom:${vper(t)}%">${t}%</span>`).join('')}</div>
 <div class="columns" style="min-width:${plotDeals.length*62}px;--n:${plotDeals.length}">
 <div class="gridlines">${tic.map(t=>`<i style="bottom:${vper(t)}%"></i>`).join('')}</div>${plotDeals.map(x=>`<button class="yieldbar" data-idx="${lookups.get(x)}" aria-label="${esc(dealTitle(x))}" title="${esc(dealTitle(x))}">
 <span class="plot"><span class="treasury" style="height:${vper(x.baseYield)}%"><span ${lowBase?'hidden':''}>${pc(x.baseYield)}</span></span>
 <span class="cap ${heatBand(x.spread)}" style="bottom:${vper(x.baseYield)}%;height:${vper(x.spread/100)}%"></span>
 <b class="toprate yieldText ${level(x.issueYield)}" style="bottom:${vper(x.issueYield)}%">${pc(x.issueYield)}</b></span>
 <span class="under">${lowBase?'<'+'b class="bond">'+pc(x.baseYield)+'</b>':''}${logo(x)}<b>${esc(x.ticker)}</b>${heat(x.spread)}<small>${shortDate(x)}</small></span></button>`).join('')}</div>`;
 fitPlot('stackChart','.columns',64,true);
 const sorted=plotDeals.toSorted((a,b)=>b.spread-a.spread),h=sorted[0],l=sorted.at(-1),highYield=plotDeals.toSorted((a,b)=>b.issueYield-a.issueYield)[0];
 put('issuers-find',sorted.length===1?`${h.ticker} paid ${bp(h.spread)} bp over its Treasury benchmark.`:`Spread range on this page · ${l.ticker} ${bp(l.spread)} bp to ${h.ticker} ${bp(h.spread)} bp. The gap was ${num(h.spread-l.spread,2)} bp.`);
 const restore=()=>formula(highYield);
 function formula(x){$('stack-find').innerHTML=`<b>${esc(x.ticker)}</b> · ${shortDate(x)} &nbsp; <span class="bond">${pc(x.baseYield)} UST</span> + <span class="credit">${num(x.spread,3)} bp</span> = <b class="rate">${pc(x.issueYield)}</b>`}
 restore();
 const bars=document.querySelectorAll('#rank [data-idx], #stackChart [data-idx]');
 for(let b of bars){
  const x=rows[b.dataset.idx];
  const highlight=active=>{for(let pair of bars)pair.classList.toggle('linked',active&&pair.dataset.idx===b.dataset.idx);if(active)formula(x);else restore()};
  b.onmouseenter=b.onfocus=()=>highlight(true);b.onmouseleave=b.onblur=()=>highlight(false);
  b.onclick=()=>openTerms(x);
 }
}
for(let id of ['maturity','population','focusyear'])$(id).onchange=()=>{bucket=0;if(id==='population')pref('peers',val(id));drawYears(id!=='focusyear')};
for(let id of ['peers','order','mode'])$(id).onchange=()=>{bucket=0;drawPeers()};
$('backSet').onclick=()=>{bucket--;drawPeers()};$('nextSet').onclick=()=>{bucket++;drawPeers()};
$('viewset').onclick=()=>activeSet(plotDeals,`Chart page ${bucket+1} · ${val('focusyear')} · ${val('maturity')}Y · ${nameOf('peers')}`);
document.querySelectorAll('.bigger').forEach(el=>el.onclick=()=>{
 const card=el.closest('section');card.classList.toggle('wide');el.textContent=card.classList.contains('wide')?'Collapse':'Expand';el.setAttribute('aria-pressed',card.classList.contains('wide'));card.scrollIntoView({block:'nearest'})
});
for(let b of document.querySelectorAll('[data-pair]'))b.onclick=()=>{
 const id=b.dataset.pair;
 for(let t of document.querySelectorAll('[data-pair]')){t.classList.toggle('sel',t===b);t.setAttribute('aria-pressed',t===b)}
 for(let n of document.querySelectorAll('[data-section]'))n.hidden=n.dataset.section!==id;
 put('evidence-find',id==='aapl'?'Apple’s Treasury yield rose 354.8 bp. Its spread added 8 bp, taking the total increase to 362.8 bp.':'NVIDIA’s Treasury yield rose 297.4 bp. Its spread fell 5 bp, so the total yield still rose 292.4 bp.');
};
document.querySelectorAll('[data-full]').forEach(button=>button.onclick=()=>{
 const id=button.dataset.full;
 const img=$('pageImage');$('fullImage').href=id+'-full.webp';put('readerName',button.getAttribute('aria-label'));$('reader').showModal();
 const view=img.parentNode;
 img.alt=button.getAttribute('aria-label');img.onload=()=>{view.scrollLeft=0;view.scrollTop=img.height*Number(button.dataset.y)-15};img.src=id+'-full.webp';
});
$('closeReader').onclick=()=>$('reader').close();
$('xlsx').onclick=async()=>{
 const el=$('xlsx');el.disabled=true;put('dlstatus','Preparing the complete Excel workbook…');
 try{
  const {default:encoded}=await import('./workbook.js');
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  if(bytes.length!==1945019||bytes[0]!==80||bytes[1]!==75)throw new Error('Workbook incomplete');
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const anchor=document.createElement('a');anchor.href=url;anchor.download='Corporate-Bond-Issuance-1997-2026.xlsx';document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);put('dlstatus','Excel · 5 worksheets · 9,580 tranches');
 }catch(error){put('dlstatus','Excel could not load. Refresh the page and try again.')}
 finally{el.disabled=false}
};
function drawHistory(years,selected){
 const rates=val('priceView')==='rates',range=val('rangeView'),rangeOn=range!=='off'&&!rates;
 const n=years.length,w=n*55,X=i=>55*i+27.5;
 const bandData=years.map(t=>{
  const v=t.a.map(x=>x.spread).sort((a,b)=>a-b);
  return [quantile(v,range==='middle'?.25:0),quantile(v,range==='middle'?.75:1)];
 });
 const max=rates?Math.max(0,...years.map(x=>x.yield||0)):Math.max(0,...years.map((x,i)=>rangeOn?bandData[i][1]||0:x.spread||0));
 const top=rates?Math.max(2,Math.ceil(max)):nice(max);
 const Y=v=>142-125*v/top;
 const stroke=(field,color)=>{
  const line=years.map((t,i)=>t.n?(years[i-1]?.n?'L':'M')+X(i)+' '+Y(t[field]):'').join(' ');
  return `<path d="${line}" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`+
   years.map((t,i)=>!t.n?'':`<circle cx="${X(i)}" cy="${Y(t[field])}" r="${t===selected?5.5:3.8}" fill="#fff" stroke="${color}" stroke-width="${t===selected?3.5:2.3}"/>`).join('');
 };
 const whiskers=rangeOn?bandData.map(([l,h],i)=>l==null?'':`<path d="M${X(i)} ${Y(l)} V${Y(h)}" stroke="#E5BC80" stroke-width="11" stroke-linecap="round" stroke-opacity=".64"/>`).join(''):'';
 const grid=Array.from({length:5},(_,i)=>`<line x1="0" x2="${w}" y1="${Y(top*i/4)}" y2="${Y(top*i/4)}" stroke="#dfe5e3"/>`).join('');
 const outline=rates?stroke('yield','#1E40AF')+stroke('ust','#166534'):stroke('spread','#92400E');
 const summary=t=>{
  if(!t.n)return t.year+' · No qualifying sales';
  const [a,b]=bandData[years.indexOf(t)];
  const caption=rangeOn?' · '+(range==='middle'?'Middle 50% ':'Range ')+num(a,3)+'–'+num(b,3)+' bp':'';
  return `${t.year} · ${num(t.n)} ${t.n===1?'sale':'sales'} · ${bp(t.spread)} bp median · ${pc(t.yield)} issue yield · ${pc(t.ust)} UST${caption}`;
 };
 const buttons=years.map((t,i)=>`<button class="ybtn ${t===selected?'active':''}" data-ix="${i}" aria-label="${summary(t)}" title="${summary(t)}" aria-pressed="${t===selected}">
  <span class="yrval ${rates?'yieldText '+level(t.yield):'heat spreadText '+heatBand(t.spread)}">${t.n?rates?pcRounded(t.yield):num(t.spread,2):'—'}</span>
  ${rates?'<span class="yrval ustText '+level(t.ust)+'">'+(t.n?pcRounded(t.ust):'—')+'</span>':''}<span>${t.year}</span></button>`).join('');
 function pcRounded(v){return v===null?'—':num(v,2)+'%'}
 const axis=Array.from({length:5},(_,i)=>`<span style="top:${Y(top*i/4)}px">${num(top*i/4,2)}${rates?'%':''}</span>`).join('');
 $('trend').innerHTML=`<div class="yaxis">${axis}</div><div class="series" style="min-width:${w}px;--n:${n}"><svg viewBox="0 0 ${w} 150" preserveAspectRatio="none" aria-hidden="true">${grid}${whiskers}${outline}</svg>${buttons}</div>`;
 $('trend').classList.toggle('dual',rates);
 $('trend').setAttribute('aria-label',rates?'Median issue and Treasury yields by year':'Median spread by year');
 $('rangeChoice').hidden=rates;
 $('annual-title').firstChild.nodeValue=rates?'Corporate and Treasury yields ':'Spread over US Treasuries ';
 put('annual-units',rates?'/ annual medians, %':'/ basis points');
 $('rateLegend').hidden=!rates;
 $('annual-how').hidden=rates;
 $('rangeLegend').hidden=!rangeOn;
 put('rangeLegend',range==='middle'?'Gold marks show the middle 50% of quoted spreads.':'Gold marks show the lowest and highest spread in each year.');
 fitPlot('trend','.series',rates?48:44,true);
 return summary;
}
for(const id of ['priceView','rangeView'])$(id).onchange=()=>drawYears();

const viewportObserver=new ResizeObserver(()=>{
 fitPlot('trend','.series',val('priceView')==='rates'?48:44,true);
 fitPlot('stackChart','.columns',64,false);
});
viewportObserver.observe($('trend'));
viewportObserver.observe($('stackChart'));
drawYears();

render();
$('bars').parentElement.scrollLeft=$('bars').scrollWidth;
