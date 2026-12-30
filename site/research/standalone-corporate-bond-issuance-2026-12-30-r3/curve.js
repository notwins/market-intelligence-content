'use strict';
(()=>{
  const groups=new Map(), sales=new Map();
  for(const x of quoted){
    if(!sameDeal(x)||!x.issuer||!x.pricing||!x.maturity||!(x.tenor>0)||!x.url?.startsWith('https://www.sec.gov/'))continue;
    const key=JSON.stringify([x.ticker,x.issuer,x.pricing,x.url]);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(x);
  }
  for(const list of groups.values()){
    if(new Set(list.map(x=>x.maturity)).size<3)continue;
    const t=list[0].ticker;
    if(!sales.has(t))sales.set(t,[]);
    sales.get(t).push(list.sort((a,b)=>a.tenor-b.tenor));
  }
  if(!sales.size){$('curve').hidden=true;return}
  for(const dates of sales.values())dates.sort((a,b)=>b[0].pricing.localeCompare(a[0].pricing));
  const order=[...sales.keys()].sort((a,b)=>a.localeCompare(b));
  const first='NVDA', defaultDate='2026-06-15';
  const term=x=>num(x.tenor,Math.abs(Math.round(x.tenor)-x.tenor)<.05?0:2)+'Y';
  const clearNoise=x=>Math.round(x*1e6)/1e6;
  const diff=(a,b,k)=>clearNoise((b[k]-a[k])*(k==='spread'?1:100));
  const fields=['maturity','tenor','baseYield','spread','issueYield','coupon','price','size','settlement','cusip','isin','terms'];
  const ticker=$('curveTicker'), sale=$('curveSale'), shorter=$('curveShort'), longer=$('curveLong');
  let list=[];
  ticker.replaceChildren(...order.map(t=>new Option(t+' · '+sales.get(t)[0][0].company,t)));
  $('curveColumns').innerHTML='<tr>'+headerCells(fields)+'</tr>';
  $('curveRows').onclick=onRecord;
  $('curveCsv').onclick=()=>downloadRows(list,'Maturities-'+list[0].ticker+'-'+list[0].pricing+'.csv');
  function updateTerms(){
    const i=+shorter.value,j=+longer.value;
    const a=list[i],b=list[j];
    const u=diff(a,b,'baseYield'),s=diff(a,b,'spread'),z=diff(a,b,'issueYield');
    const net=z>0?'higher':z<0?'lower':'unchanged';
    const relative=a.issueYield===0?null:clearNoise(z/a.issueYield);
    const statement=z===0?'The two bonds had the same issue yield.':
      'The '+term(b)+' yield was '+num(Math.abs(z),2)+' bp '+(z>0?'above':'below')+' the '+term(a)+' yield'+
      (relative===null?'.':' ('+num(Math.abs(relative),2)+'% '+net+').');
    const mechanism=u*s<0&&z!==0?' The two moves partly offset each other.':
      u===0&&s!==0?' The Treasury benchmark was unchanged.':
      s===0&&u!==0?' The credit spread was unchanged.':'';
    const line=(cls,label,delta,from,to)=>`<div class="${cls}"><span>${label}</span><strong>${bp(delta)} bp</strong><small>${from} → ${to}</small></div>`;
    $('curveDelta').innerHTML=line('bond','Treasury',u,pc(a.baseYield),pc(b.baseYield))+
      line('credit','Credit spread',s,bp(a.spread)+' bp',bp(b.spread)+' bp')+
      line('rate','Issue yield',z,pc(a.issueYield),pc(b.issueYield));
    put('curve-find',statement+mechanism);
    for(const el of $('curveLadder').children)el.setAttribute('aria-current',String([i,j].includes(+el.dataset.tranche)));
  }
  function selectPair(){
    if(+shorter.value>=+longer.value){
      if(this===shorter)longer.value=String(+shorter.value+1);
      else shorter.value=String(+longer.value-1);
    }
    updateTerms();
  }
  shorter.onchange=longer.onchange=selectPair;
  function source(x){
    $('curve-source').href=x.url;
    const hit=Array.from(document.querySelectorAll('#scanList a')).find(link=>link.href===x.url);
    const btn=hit?.parentElement.querySelector('[data-scan]');
    if(!btn){put('curveCapture','Screenshot unavailable.');return}
    const control=document.createElement('button');control.textContent='View pricing sheet ↓';
    control.onclick=()=>{
      btn.click();
      if(btn.dataset.scan==='nvda-2026-06-15'&&!$('sheetSchedule').hidden)$('sheetSchedule').click();
      $('gallery').scrollIntoView({block:'start'});
      $('sheetExpand').focus({preventScroll:true});
    };
    $('curveCapture').replaceChildren(control);
  }
  function showSale(){
    list=sales.get(ticker.value)[+sale.value];
    const x=list[0],last=list.length-1;
    const cap=Math.ceil(Math.max(...list.map(r=>r.issueYield)));
    const width=v=>100*v/cap+'%';
    $('curveLogo').innerHTML=logo(x);
    put('curveIssuer',x.issuer);put('curve-date',date(x.pricing));
    const size=list.every(t=>t.size!=null)?' · $'+amount(list.reduce((sum,r)=>sum+r.size,0))+' face':'';
    put('curveCount',list.length+' matched tranches'+size);
    $('curveScale').innerHTML=[0,.25,.5,.75,1].map(f=>'<span>'+pc(f*cap)+'</span>').join('');
    $('curveLadder').innerHTML=list.map((r,i)=>`<button type="button" class="curveRow" data-tranche="${i}" title="${esc(dealTitle(r))}" aria-label="Open ${term(r)} bond due ${date(r.maturity)}, ${pc(r.baseYield)} Treasury plus ${num(r.spread,2)} basis points, issue yield ${pc(r.issueYield)}">
      <span class="curveTerm">${term(r)}</span>
      <span class="curveRail" aria-hidden="true"><i style="width:${width(r.baseYield)}"></i><i class="${heatBand(r.spread)}" style="width:${width(r.spread/100)}"></i></span>
      <span>${yieldCell(r.baseYield,'treasury')}</span><span>${heat(r.spread)}</span><span>${yieldCell(r.issueYield)}</span></button>`).join('');
    $('curveLadder').style.setProperty('--curveRows',String(list.length));
    const option=(r,i)=>new Option(term(r)+' · '+r.maturity.slice(0,4),i);
    shorter.replaceChildren(...list.map(option).slice(0,last));
    longer.replaceChildren(...list.map(option).slice(1));
    longer.value=String(last);shorter.value='0';
    $('curveRows').innerHTML=renderRecords(list,fields);
    $('curveRows').closest('.gridFrame').scrollTo(0,0);
    source(x);
    updateTerms();
  }
  $('curveLadder').onclick=e=>{
    const t=e.target.closest('[data-tranche]');
    if(t)openTerms(list[+t.dataset.tranche]);
  };
  function showCompany(){
    const deals=sales.get(ticker.value);
    sale.replaceChildren(...deals.map(([x],i)=>new Option(date(x.pricing),i)));
    const preset=ticker.value===first?deals.findIndex(([x])=>x.pricing===defaultDate):0;
    sale.value=String(Math.max(0,preset));showSale();
  }
  ticker.onchange=showCompany;sale.onchange=showSale;
  ticker.value=sales.has(first)?first:order[0];
  put('curve-limit',num([...sales.values()].reduce((n,v)=>n+v.length,0))+' sales across '+num(sales.size)+' tickers. At least three maturities from the same issuer, pricing date and SEC filing. Only reported yields and spreads that reconcile.');
  showCompany();
})();
