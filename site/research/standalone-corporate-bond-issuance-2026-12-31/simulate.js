'use strict';
(() => {
  const api=window.bondScenarios, dialog=$('simDialog'), host=$('simTableBody');
  const clean=x=>+x.toFixed(9), number=(n,d=4)=>num(clean(n),d);
  const sign=(n,d=3)=>(n>0?'+':'')+number(n,d), pct=n=>number(n,5)+'%';
  const money=n=>n==null?'—':(n>0?'+':n<0?'−':'')+(Math.abs(n)<1e6?num(Math.abs(n),2):amount(Math.abs(n)));
  const term=x=>number(x.tenor,Math.abs(Math.round(x.tenor)-x.tenor)<.05?0:2)+'Y';
  const pageSize=30;
  let sets=[],source=[],shown=[],selected=null,offset=0,du=0,ds=25,last=null;
  const sim=x=>({
    ust:clean(x.baseYield+du/100), spread:clean(x.spread+ds),
    yield:clean(x.issueYield+(du+ds)/100),
    cost:x.size==null?null:clean(x.size*(du+ds)/10000)
  });
  function preview(){
    const original=selected?.url;
    $('simOrigin').href=original||'https://www.sec.gov/edgar/search/';
    $('simOrigin').textContent=original?'Original filing ↗':'SEC filings ↗';
    if(!selected){$('simRead').textContent=source.length?'No matching bonds. Clear the search to see this group.':'No qualifying bonds in this view. Choose another group above.';return}
    const x=selected,v=sim(x),net=clean(du+ds);
    const flag=v.spread<0||v.ust<0||v.yield<0?'<div class="simWarn">This scenario produces a negative rate or spread. Check your assumptions.</div>':'';
    $('simRead').innerHTML=`<div class="simIdentity">${esc(x.ticker)} · ${term(x)} · ${date(x.pricing||x.settlement)} · due ${esc(x.maturity)} <small>${esc(x.cusip||x.isin||'')}</small></div>
    <div class="simChange"><div><small>Issue yield</small><strong>${pct(x.issueYield)}</strong></div>
    <span aria-hidden="true">→</span>
    <div><small>Simulated yield</small><strong class="rate" id="simResult">${pct(v.yield)}</strong></div>
    <div><small>Yield change</small><strong id="simNet">${sign(net)} bp</strong></div>
    <div><small>Annual cost change</small><strong>${v.cost==null?'—':money(v.cost)+' USD'}</strong></div></div>
    <div class="simFormula"><span class="bond">UST ${pct(v.ust)}</span> + <span class="credit">spread ${number(v.spread)} bp</span> = <b class="rate">${pct(v.yield)}</b><span>${x.size==null?'':'Face USD '+amount(x.size)}</span></div>${flag}`;
  }
  function showPage(top){
    if(!shown.includes(selected))selected=shown[offset]||null;
    const end=Math.min(offset+pageSize,shown.length);
    $('simPage').textContent=shown.length?`${num(offset+1)}–${num(end)} of ${num(shown.length)} ${shown.length===1?'bond':'bonds'}`:'0 bonds';
    $('simPrev').disabled=offset===0;$('simNext').disabled=end>=shown.length;
    $('simCSV').disabled=!shown.length;
    host.innerHTML=shown.slice(offset,end).map((x,i)=>{
      const v=sim(x);
      return `<tr data-n="${i+offset}" aria-selected="${x===selected}"><td><button aria-pressed="${x===selected}" title="${esc(x.company)} · ${esc(x.isin||x.cusip||'')}">${esc(x.ticker)} · ${term(x)}<small>${date(x.pricing||x.settlement)}</small></button></td>
      <td>${number(x.issueYield,5)}</td><td><strong class="rate">${number(v.yield,5)}</strong></td>      <td>${number(x.baseYield)}<b class="bond">${number(v.ust)}</b></td><td>${number(x.spread)}<b class="credit">${number(v.spread)}</b></td>
<td>${amount(x.size)}</td><td>${money(v.cost)}</td></tr>`
    }).join('');
    if(top){$('simFrame').scrollTop=0;$('simFrame').scrollLeft=0}
    preview();
  }
  function update(top=false){
    const inputs=[$('simUST'),$('simSpread')];
    const ok=inputs.every(x=>Number.isFinite(x.valueAsNumber)&&Math.abs(x.valueAsNumber)<=1000&&Math.abs(Math.round(x.valueAsNumber*1000)-x.valueAsNumber*1000)<1e-7);
    $('simError').hidden=ok;
    $('simError').textContent=ok?'':'Enter both changes between −1,000 and +1,000 bp, with up to three decimals.';
    for(const id of ['simRead','simFrame','simTools','simListNote'])$(id).hidden=!ok;
    dialog.querySelector('.simPager').hidden=!ok;
    for(const b of dialog.querySelectorAll('[data-case]'))b.setAttribute('aria-pressed',String(ok&&b.dataset.case===inputs.map(x=>x.valueAsNumber).join(',')));
    if(!ok){$('simCSV').disabled=true;return}
    [du,ds]=inputs.map(x=>x.valueAsNumber);last=[du,ds];
    showPage(top);
  }
  function search(){
    const q=$('simSearch').value.trim().toLowerCase();
    shown=!q?source:source.filter(x=>archiveTickers.has(q)?q===x.ticker.toLowerCase():queries[lookups.get(x)].includes(q));
    selected=shown[0];offset=0;update(true);
  }
  function useSet(){
    const k=$('simSource').value,meta=sets.find(m=>m.key===k);
    source=api.rows(k,meta.target);
    $('simScope').textContent=meta.scope;
    $('simCount').textContent=`${num(source.length)} of ${num(meta.total)} eligible · USD fixed`;
    $('simSearch').value='';search();
  }
  function open(k,target){
    sets=api.sources();
    if(k==='row')sets.unshift({key:k,label:'Selected bond',scope:rows[target].ticker+' · '+date(rows[target].pricing||rows[target].settlement),total:1,count:1,target});
    $('simSource').replaceChildren(...sets.map(r=>new Option(`${r.label} (${num(r.count)})`,r.key)));
    $('simSource').value=k;
    const [a,b]=last||[0,25];
    $('simUST').value=a;$('simSpread').value=b;
    useSet();
    dialog.showModal();dialog.scrollTop=0;
  }
  $('simSource').onchange=useSet;
  $('simSearch').oninput=search;
  $('simClose').onclick=()=>dialog.close();
  for(const id of ['simUST','simSpread'])$(id).oninput=()=>update();
  dialog.querySelectorAll('button[data-case]').forEach(b=>b.onclick=()=>{
    [$('simUST').value,$('simSpread').value]=b.dataset.case.split(',');update()
  });
  dialog.querySelectorAll('button[data-for]').forEach(b=>b.onclick=()=>{
    const t=$(b.dataset.for);t.value=clean((Number(t.value)||0)+Number(b.dataset.delta));update()
  });
  host.onclick=e=>{
    const tr=e.target.closest('tr');if(!tr)return;
    selected=shown[+tr.dataset.n];
    for(const r of host.rows){r.setAttribute('aria-selected',String(r===tr));r.querySelector('button').setAttribute('aria-pressed',String(r===tr))}
    preview();
  };
  for(const id of ['simPrev','simNext'])$(id).onclick=()=>{offset+=id==='simPrev'?-pageSize:pageSize;selected=shown[offset];update(true)};
  $('simCSV').onclick=()=>downloadRows(shown.map(x=>{
    const v=sim(x);
    return {scenario:'Hypothetical new issue at par',ticker:x.ticker,issuer:x.issuer,pricing:x.pricing,settlement:x.settlement,maturity:x.maturity,cusip:x.cusip,isin:x.isin,face_usd:x.size,reported_ust_pct:x.baseYield,reported_spread_bp:x.spread,reported_issue_pct:x.issueYield,ust_change_bp:du,spread_change_bp:ds,new_ust_pct:v.ust,new_spread_bp:v.spread,new_yield_pct:v.yield,annual_cost_change_usd:v.cost,source:x.url}
  }),'Simulated-borrowing-costs-'+val('simSource')+'.csv');
  const note=document.createElement('p');note.id='simListNote';note.textContent='UST and spread show the original value above the scenario. Select a row for details.';$('simFrame').before(note);
  function action(key,context,id){
    const el=document.createElement('button');el.type='button';el.className='simOpen';el.dataset.key=key;
    el.setAttribute('aria-haspopup','dialog');el.setAttribute('aria-controls','simDialog');
    el.setAttribute('aria-label','Simulate '+context);el.title='Simulate '+context;
    el.innerHTML='<span aria-hidden="true">±</span> Simulate';
    el.onclick=()=>open(key,id);return el;
  }
  // Keep scenario controls outside containers that the archive rebuilds on a filter or sort.
  for(const [ref,key,ctx] of [
    ['yearCsv','annual','this year’s bonds'],['dealToggle','deals','the displayed companies'],
    ['pairedDeals','matched','2026 bonds for the matched companies'],['sheetPrev','gallery','the selected pricing sheet'],
    ['covRowsCsv','coverage','these records'],['expandArchive','archive','all filtered bonds']
  ])$(ref).before(action(key,ctx));
  document.querySelector('#evidence [data-pair]').before(action('evidence','these two issues'));
  for(const [ref,key,ctx] of [['curveCsv','curve','all maturities'],['covExport','coverage','eligible bonds in this selection']]){
    const group=document.createElement('div');group.className='simActions';
    $(ref).before(group);group.append(action(key,ctx),$(ref))
  }
  $('simulate').onclick=()=>open($('simulate').dataset.key||'annual');
  $('detail').addEventListener('termsready',()=>{
    const id=$('detail').dataset.tranche,where=$('detailBody').querySelector('dl');
    if(api.rows('row',id).length)where.before(action('row','this bond',id));
    else {const hint=document.createElement('p');hint.className='hint';hint.textContent='Simulation needs a USD fixed-rate bond with a reported Treasury yield, spread and issue yield that agree.';where.before(hint)}
  })
})();
