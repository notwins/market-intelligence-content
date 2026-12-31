'use strict';
(()=>{
 const absent=x=>x==null;
 // 0 = stated or known, 1 = derived, 2 = absent. Multiple blanks count once in "any gap".
 const classify=(key,source)=>x=>absent(x[key])?2:x[source]==='Reported'?0:1;
 const metrics=[
  ['spread','Spread',classify('spread','basis')],
  ['issue_yield','Issue yield',classify('issueYield','yieldBasis')],
  ['base_yield','Benchmark yield',classify('baseYield','benchmarkBasis')],
  ['face','Face amount',x=>absent(x.size)?2:0]
 ];
 const rates=metrics.map(x=>x[2]);
 metrics.unshift(['combined','Any gap',x=>Math.max(...rates.map(f=>f(x)))]);
 const groupNames={year:'Year',benchmark:'Benchmark',structure:'Structure'};
 const fieldNames=['All four fields','Spread','Issue yield','Benchmark yield','Face amount'];
 const labels=['Reported','Derived','Missing','Total'];
 const utility=(x,d)=>d?num(100*x/d,2)+'%':'—';
 const tone=(x,d)=>d?('cv'+(!x?0:x/d<.05?1:x/d<.1?2:x/d<.25?3:4)):'na';
 const methodCount=(arr,key,name)=>arr.filter(x=>x[key]===name).length;
 const groupBy=(arr,key)=>{
  const buckets=new Map();
  for(const x of arr){
   const label=x[key]??'Unnamed';
   if(!buckets.has(label))buckets.set(label,[]);
   buckets.get(label).push(x);
  }
  const order=t=>t==='US Treasury'?0:t==='US Treasury CMT'?1:t==='Unnamed'?3:2;
  return [...buckets.entries()].sort(([a],[b])=>key==='year'?b-a:order(a)-order(b)||a.localeCompare(b));
 };
 const result=(arr,metric)=>{
  const n=[0,0,0,arr.length];
  for(const x of arr)n[metrics[metric][2](x)]++;
  return n;
 };
 const details=$('covDetails');
 let metric=0,groupKey='year',current=[],breakdown=[],chosen=[],sheet=0,origin=null;
 const rowsPerSheet=25;
 const showSwipe=()=>{
  const box=$('covTable').parentElement;
  $('covSwipe').hidden=box.scrollWidth<=box.clientWidth;
 };
 if('ResizeObserver' in window)new ResizeObserver(showSwipe).observe($('covTable').parentElement);
 function notes(arr){
  const k=(key,v)=>num(methodCount(arr,key,v));
  switch(metric){
   case 0:return 'The four fields are spread, issue yield, benchmark yield and face amount. A complete record with any derived input counts as derived. A record with one or more blanks counts once as missing.';
   case 1:return `Derived spreads include ${k('basis','Yield less benchmark')} from subtracting the benchmark yield, ${k('basis','Estimated CMT')} from daily Treasury rates and ${k('basis','Estimated from price')} estimated from price.`;
   case 2:return `Derived issue yields include ${k('yieldBasis','Calculated')} calculated from price and ${k('yieldBasis','Benchmark + spread')} from the benchmark plus spread. Floating-rate bonds can lack an issue yield.`;
   case 3:return `Derived yields include ${k('benchmarkBasis','Implied')} implied by issue terms and ${k('benchmarkBasis','Daily CMT')} from daily Treasury constant-maturity rates. Missing benchmark names · ${k('benchmark',null)}. Choose Benchmark to separate reference types.`;
   case 4:return 'Known means an original face amount is present in local currency. Missing amounts are excluded from face totals. This count does not convert currencies or add unlike amounts.';
  }
 }
 function coverageExport(){
  const results=groupBy(current,'year').map(([year,arr])=>{
   const r={year,tranches:arr.length};
   metrics.forEach(([key],i)=>{
    const [reported,derived,missing]=result(arr,i);
    r[key+(i===4?'_known':'_reported')]=reported;
    if(i!==4)r[key+'_derived']=derived;
    r[key+'_missing']=missing;
   });
   r['unnamed_benchmark']=methodCount(arr,'benchmark',null);
   r['us_treasury_count']=methodCount(arr,'benchmark','US Treasury');
   r['us_treasury_daily_cmt_count']=methodCount(arr,'benchmark','US Treasury CMT');
   r['other_benchmark_count']=arr.length-r.unnamed_benchmark-r.us_treasury_count-r.us_treasury_daily_cmt_count;
   r['implied_base_yield_count']=methodCount(arr,'benchmarkBasis','Implied');
   r['calculated_issue_yield_count']=methodCount(arr,'yieldBasis','Calculated');
   r['issue_yield_from_spread_count']=methodCount(arr,'yieldBasis','Benchmark + spread');
   r['spread_from_price_count']=methodCount(arr,'basis','Estimated from price');
   r['spread_from_subtraction_count']=methodCount(arr,'basis','Yield less benchmark');
   r['spread_from_daily_cmt_count']=methodCount(arr,'basis','Estimated CMT');
   return r;
  });
  if(results.length)downloadRows(results,`Annual-coverage-${current.length}-tranches.csv`);
 }
 function refresh(){
  current=data.slice();
  const n=current.length,summary=metrics.map((_,i)=>result(current,i));
  const [full,calc,gap]=summary[0];
  const years=current.map(x=>x.year),begin=Math.min(...years),end=Math.max(...years);
  put('coverage-date',n?(begin===end?begin:begin+'–'+end):'No records');
  put('coverage-find',n?`${num(n)} ${n===1?'tranche':'tranches'} · ${num(full)} fully stated · ${num(calc)} complete with derived values · ${num(gap)} missing at least one field.`:'No matching tranches. Clear one or more archive filters to check coverage.');
  $('covExport').disabled=!n;
  $('covFields').innerHTML=metrics.map(([,label],i)=>{
   const [stated,derived,missing]=summary[i],share=utility(missing,n);
   const title=`${fieldNames[i]} · ${num(stated)} ${i===4?'known':'reported'} · ${num(derived)} derived · ${num(missing)} missing`;
   return `<button type="button" data-covfield="${i}" aria-controls="covDetails" aria-pressed="${details.open&&metric===i}" title="${title}" ${n?'':'disabled'}><span class="covLabel">${label}<small class="${tone(missing,n)}">${share}</small></span><span class="covValue"><b class="${tone(missing,n)}">${n?num(missing):'—'}</b> ${i?'missing':'incomplete'}</span><span class="covStrip" aria-hidden="true">${[stated,derived,missing].map(x=>`<i style="width:${n?100*x/n:0}%"></i>`).join('')}</span></button>`;
  }).join('');
  if(!n)details.open=false;
  details.hidden=!n;hideRecords();if(details.open)showBreakdown();
 }
 function showBreakdown(){
  hideRecords();
  for(const button of $('covFields').children)button.setAttribute('aria-pressed',String(details.open&&+button.dataset.covfield===metric));
  if(!details.open)return;
  for(const button of $('covGrouping').children)button.setAttribute('aria-pressed',String(groupKey===button.dataset.covgroup));
  put('covFieldTitle',fieldNames[metric]+' · '+num(current.length)+(current.length===1?' tranche':' tranches'));
  put('covBasis',notes(current));
  const columns=metric===4?[3,2,0]:[3,2,0,1];
  const label=k=>k===0?(metric===4?'Known':metric===0?'All stated':'Reported'):labels[k];
  const fields=[groupNames[groupKey],...columns.map(label)];
  $('covHead').innerHTML='<tr>'+fields.map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr>';
  breakdown=[['All',current],...groupBy(current,groupKey)];
  $('covBody').innerHTML=breakdown.map(([group,arr],index)=>{
   const counts=result(arr,metric);
   const cell=k=>counts[k]?`<button data-covrow="${index}" data-covkind="${k}" title="Inspect ${esc(group)} · ${label(k)}" aria-label="${esc(group)} · ${label(k)} · ${num(counts[k])} records" aria-pressed="false">${num(counts[k])}</button>`:'<span class="covZero">0</span>';
   return `<tr><td>${esc(group)}</td>${columns.map(k=>'<td>'+cell(k)+(k===2?'<b class="covShare '+tone(counts[2],arr.length)+'">'+utility(counts[2],arr.length)+'</b>':'')+'</td>').join('')}</tr>`;
  }).join('');
  $('covTable').parentElement.scrollTo(0,0);showSwipe();
 }
 function hideRecords(){
  $('covInspect').hidden=true;
  if(origin)origin.setAttribute('aria-pressed','false');
  chosen=[];origin=null;
 }
 const subsetFields=['ticker','date','size','spread','basis','issueYield','yieldBasis','baseYield','benchmarkBasis','benchmark','structure','maturity','url','terms'];
 function drawPage(){
  const start=sheet*rowsPerSheet,limit=Math.min(start+rowsPerSheet,chosen.length);
  $('covRows').innerHTML=renderRecords(chosen.slice(start,limit),subsetFields,true);
  $('covRecords').parentElement.scrollTo(0,0);
  put('covPage',num(start+1)+'–'+num(limit)+' of '+num(chosen.length)+' · Select a row for terms');
  $('covPrev').disabled=sheet===0;$('covNext').disabled=limit===chosen.length;
 }
 $('covBody').onclick=e=>{
  const button=e.target.closest('[data-covrow]');if(!button)return;
  hideRecords();origin=button;button.setAttribute('aria-pressed','true');
  const [label,arr]=breakdown[+button.dataset.covrow],kind=+button.dataset.covkind;
  chosen=arr.filter(x=>kind===3||metrics[metric][2](x)===kind);
  put('covSelection',`${fieldNames[metric]} · ${label} · ${metric===4&&kind===0?'Known':labels[kind]} · ${num(chosen.length)}`);
  $('covRecordsHead').innerHTML='<tr>'+headerCells(subsetFields).replace('UST yield','Base yield')+'</tr>';
  sheet=0;drawPage();$('covInspect').hidden=false;
  $('covSelection').focus({preventScroll:true});$('covSelection').scrollIntoView({block:'start'});
 };
 $('covRows').onclick=onRecord;
 $('covRowsCsv').onclick=()=>downloadRows(chosen,`Coverage-${metrics[metric][0]}-${chosen.length}-tranches.csv`);
 $('covPrev').onclick=()=>{sheet--;drawPage()};
 $('covNext').onclick=()=>{sheet++;drawPage()};
 $('covClose').onclick=()=>{const prior=origin;hideRecords();prior?.focus()};
 $('covGrouping').onclick=e=>{
  const button=e.target.closest('[data-covgroup]');if(!button)return;
  groupKey=button.dataset.covgroup;showBreakdown();
 };
 $('covFields').onclick=e=>{
  const button=e.target.closest('[data-covfield]');if(!button)return;
  metric=+button.dataset.covfield;
  if(details.open)showBreakdown();else details.open=true;
 };
 details.addEventListener('toggle',showBreakdown);
 $('covExport').onclick=coverageExport;
 // The archive refreshes its summary after every search, filter, chart selection and reset.
 new MutationObserver(refresh).observe($('stats'),{childList:true});
 refresh();
})();
