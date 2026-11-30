(function () {
  'use strict';
  const D = window.GROUP08_DATA;
  if (!D || !Array.isArray(D.companies)) return;
  const companies = new Map(D.companies.map(c => [c.ticker, c]));
  const $ = id => document.getElementById(id);
  const E = v => String(v).replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const n = v => v === null || v === undefined ? 'Not available' : String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',').replace(/^-/, '−');
  function exactNumber(v) {
    if (v === null || v === undefined || !Number.isFinite(Number(v))) return 'Not available';
    const [a,b] = String(v).split('.');
    return a.replace(/\B(?=(\d{3})+(?!\d))/g, ',').replace(/^-/, '−') + (b ? '.' + b : '');
  }
  const date = v => new Date(v + 'T12:00:00Z').toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'});
  const names = {revenue:'Revenue',revenueGrowth:'Revenue growth, year on year',operatingIncome:'Operating profit',operatingMargin:'Operating margin',netIncomeCommon:'Net income attributable to common / continuing basis',ocf:'Operating cash flow',capex:'Gross cash capex',cashAfterCapex:'Cash after capex',assets:'Assets',liabilities:'Liabilities',liabilitiesToAssets:'Liabilities / assets',currentRatio:'Current assets / current liabilities',debt:'Recorded borrowings',cash:'Cash and cash equivalents',equity:'Parent equity (may include preferred)'};
  function metricDisplay(r,metric) {
    if(!Number.isFinite(r[metric])) return 'Not available';
    if(metric==='operatingMargin')return `${exactNumber(r.operatingIncome)} ÷ ${exactNumber(r.revenue)} × 100%`;
    if(metric==='liabilitiesToAssets')return `${exactNumber(r.liabilities)} ÷ ${exactNumber(r.assets)} × 100%`;
    if(metric==='currentRatio')return `${exactNumber(r.currentAssets)} ÷ ${exactNumber(r.currentLiabilities)}`;
    if(metric==='revenueGrowth')return `(${exactNumber(r.revenue)} ÷ ${exactNumber(r.priorYearRevenue)} − 1) × 100%`;
    return exactNumber(r[metric]);
  }
  const ratioMetric=metric=>['operatingMargin','liabilitiesToAssets','currentRatio','revenueGrowth'].includes(metric);
  function bars(rows,title,unit='USD millions',valueName='value') {
    const values = rows.map(r => r[valueName]).filter(v => Number.isFinite(v));
    const low = Math.min(0,...values), high = Math.max(0,...values,1), span = high - low || 1;
    const zero=-low/span*100;
    let s=`<div class="bar-chart" role="group" aria-label="${E(title)}"><p class="axis-note">${E(unit)} · common scale; vertical marker is zero</p>`;
    rows.forEach((r,i) => {
      const v=r[valueName];
      s+=`<div class="bar-row"><div class="bar-heading"><div><b>${E(r.label)}</b><span>${E(r.date||'')}</span></div><strong>${E(r.display??exactNumber(v))}</strong></div>`;
      if (!Number.isFinite(v)) {s+='<div class="missing-track">No observation</div></div>';return;}
      const x=zero+Math.min(v,0)/span*100,w=Math.abs(v)/span*100;
      s+=`<div class="bar-track"><i class="zero-marker" style="left:${zero}%"></i><span class="bar-fill ${v<0?'negative':'positive'}" style="left:${x}%;width:${w}%"></span></div></div>`;
    });
    return s+'</div>';
  }
  function link(url,text) { return /^https:\/\//.test(url||'') ? `<a href="${E(url)}" target="_blank" rel="noopener">${E(text)}</a>` : E(text); }
  function renderHistory() {
    const c=companies.get($('history-company').value), metric=$('history-metric').value, period=$('history-period').value;
    $('history-chart-units').textContent=metric==='currentRatio'?'Times':ratioMetric(metric)?'Percent':'USD millions';
    const records=c[period], rows=records.map(r=>({label:r.label,date:date(r.end),value:r[metric],display:metricDisplay(r,metric)}));
    $('history-plot').innerHTML=bars(rows,c.ticker+' '+names[metric],ratioMetric(metric)?'Ratio · exact calculation labels':'USD millions');
    const first=records[0],last=records[records.length-1];
    let change='';
    if(first && last && Number.isFinite(first[metric]) && Number.isFinite(last[metric]) && !ratioMetric(metric)) {
      const diff=decimalSubtract(String(last[metric]),String(first[metric]));
      change=` Change across displayed periods: ${E(exactNumber(diff))}m; exact growth calculation: (${E(exactNumber(last[metric]))} ÷ ${E(exactNumber(first[metric]))} − 1) × 100%.`;
      if(first[metric]<=0) change=` Change across displayed periods: ${E(exactNumber(diff))}m. A percentage growth rate is not shown because the starting value is zero or negative.`;
    }
    $('history-context').innerHTML=`<b>${E(c.ticker)} · ${E(names[metric])}</b> · ${records.length} ${period==='annual'?'annual':'standalone quarterly'} observations.${change} Actual year ends are labelled; missing data are not zero. ${c.ticker==='NBIS'?'Nebius operating measures use recast continuing operations; this is not the historical Yandex business.':''}`;
    $('history-table').innerHTML=`<div class="table-wrap" tabindex="0" role="region" aria-label="Historical values"><table><caption>${E(c.ticker+' · '+names[metric]+' · '+(ratioMetric(metric)?'Ratio / exact calculation':'USD millions'))}</caption><thead><tr><th scope="col">Period / end</th><th scope="col">Exact value</th><th scope="col">Margin / solvency calculation</th><th scope="col">Filing and basis</th></tr></thead><tbody>${records.map(r=>{
      const basis=r.sources?.[['ocf','capex','cashAfterCapex'].includes(metric)?'cash':['assets','liabilities','liabilitiesToAssets','currentRatio','debt','cash','equity'].includes(metric)?'balance':'income'];
      const ratio=metric==='operatingIncome' && Number.isFinite(r.revenue) ? `${exactNumber(r.operatingIncome)} ÷ ${exactNumber(r.revenue)} × 100% operating margin` : ['assets','liabilities','debt','equity'].includes(metric) && Number.isFinite(r.liabilities) && Number.isFinite(r.assets) ? `${exactNumber(r.liabilities)} ÷ ${exactNumber(r.assets)} × 100% liabilities/assets` : '—';
      return `<tr><th scope="row">${E(r.label)}<br>${E(date(r.end))}</th><td>${E(metricDisplay(r,metric))}</td><td>${E(ratio)}</td><td>${link(basis?.url||r.sourceUrl, r.form||'Original filing')}${basis?.priorUrl?' · '+link(basis.priorUrl,'Interim subtraction source'):''}<br>${E(basis?.basis||'Reported filing values')}${r.notes?.length?'<br>'+E(r.notes.join(' ')):''}</td></tr>`;
    }).join('')}</tbody></table></div>`;
  }
  function renderQuarter() {
    const metric=$('quarter-metric').value;
    $('scale-chart-units').textContent=ratioMetric(metric)?'Percent':'USD millions';
    $('quarter-plot').innerHTML=bars([...companies.values()].map(c=>{
      const r=c.quarterly[c.quarterly.length-1];return {label:c.ticker,date:date(r.end),value:r[metric],display:metricDisplay(r,metric)};
    }),'Latest quarterly '+names[metric],ratioMetric(metric)?'Percent scale · exact calculation labels':'USD millions');
  }
  // Decimal arithmetic for exact entered-price workings. Ratios stay as exact
  // expressions until the reader explicitly selects two-decimal display.
  function dec(s) {
    s=String(s); if(!/^-?\d+(?:\.\d+)?$/.test(s)) throw Error('Enter an ordinary decimal number.');
    const neg=s.startsWith('-');s=s.replace('-','');const [a,b='']=s.split('.');return {v:BigInt(a+b)*(neg?-1n:1n),p:b.length};
  }
  function dstr(d) {
    let s=(d.v<0n?-d.v:d.v).toString().padStart(d.p+1,'0');
    if(d.p)s=s.slice(0,-d.p)+'.'+s.slice(-d.p);s=s.replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'');return (d.v<0n?'-':'')+s;
  }
  function dadd(a,b,subtract=false) {const p=Math.max(a.p,b.p);return {v:a.v*10n**BigInt(p-a.p)+(subtract?-1n:1n)*b.v*10n**BigInt(p-b.p),p};}
  function dmul(a,b) {return {v:a.v*b.v,p:a.p+b.p};}
  function million(d) {return {v:d.v,p:d.p+6};}
  function decimalSubtract(a,b) {return dstr(dadd(dec(a),dec(b),true));}
  const quotes = new Map(), scenario = new Set(), shareOverrides = new Map();
  let refreshing=false, lastFeedCheck=null;
  function inputs(c) {
    const raw=$('price-'+c.ticker).value.trim();
    const price=Number(raw),shares=shareOverrides.get(c.ticker) || c.outstandingShares?.shares;
    if(!raw || !Number.isFinite(price) || price<=0 || !/^(?:\d+)(?:\.\d+)?$/.test(raw)) return {valid:false,reason:'Enter a positive ordinary decimal price.'};
    if(!Number.isFinite(shares)||shares<=0)return {valid:false,reason:'Verified outstanding common shares unavailable.'};
    const cap=dmul(dec(raw),dec(String(shares))),capm=million(cap);
    const latest=c.quarterly[c.quarterly.length-1],ttm=c.ttm;
    const commonEquity=latest.commonEquity ?? latest.equity;
    const ep=dadd(dadd(capm,dec(String(latest.debt))),dec(String(latest.cash)),true);
    return {valid:true,raw,price,shares,capm,cap:Number(dstr(capm)),evProxy:ep,latest,ttm,commonEquity};
  }
  function expression(numerator,denominator,percentage=false) {
    if(!Number.isFinite(Number(numerator)) || !Number.isFinite(Number(denominator)) || denominator===0)return 'Not available';
    if($('decimal-display').checked) return (Number(numerator)/Number(denominator)*(percentage?100:1)).toFixed(2)+(percentage?'%':'×')+' <small>(2 dp)</small>';
    return `<span class="exact-expression">${E(exactNumber(numerator))}<span class="operator"> ÷ </span>${E(exactNumber(denominator))}${percentage?' × 100%':''}</span>`;
  }
  function ratioRow(name,value) {return `<dt>${name}</dt><dd>${value}</dd>`;}
  function renderValuation() {
    const data=[]; const working=[];
    companies.forEach(c=>{
      const t=c.ticker,q=quotes.get(t),r=inputs(c);
      $('mode-'+t).textContent=scenario.has(t)?'Your scenario price · not a market quote':'Latest loaded dated close · not intraday';
      if(!r.valid){$('ratios-'+t).innerHTML=ratioRow('Input needed',E(r.reason));return;}
      const cm=dstr(r.capm),ev=dstr(r.evProxy),fm=r.ttm.cashAfterCapex;
      let output=ratioRow(c.ticker==='NVDA'?'Market cap estimate · USD m':'Market cap · USD m',E(exactNumber(cm)))+
        ratioRow('P/E · common TTM',r.ttm.netIncomeCommon>0?expression(cm,r.ttm.netIncomeCommon):'Not meaningful: loss / no earnings')+
        ratioRow('P/S · TTM',r.ttm.revenue>0?expression(cm,r.ttm.revenue):'Not available')+
        ratioRow('P/B · common equity',r.commonEquity>0?expression(cm,r.commonEquity):'Not meaningful / unavailable')+
        ratioRow('Cash after capex yield',fm!==null&&fm!==undefined?expression(fm,cm,true):'Not available')+
        ratioRow('EV proxy / sales',r.ttm.revenue>0?expression(ev,r.ttm.revenue):'Not available');
      $('ratios-'+t).innerHTML=output;
      const warning=t==='NVDA'?(shareOverrides.has(t)?'Market value uses your share-count scenario. The filing-based starting count was the issuer-rounded 24.1bn shares dated 21 Aug 2026.':'Market value uses the issuer-rounded 24.1bn share count dated 21 Aug 2026; it is an estimate, not an exact current capitalization.'):t==='ORCL'?'Common earnings are after preferred dividends. P/B excludes $4,954m preferred equity. EV proxy excludes that preferred equity and $424m non-controlling interests; do not treat it as full enterprise value.':t==='NBIS'?'P/E includes material non-operating investment revaluation gains. Basic market value excludes unexercised warrants and future dilution.':'Common shares include Class A and B. Financing and potential dilution still affect the equity case.';
      const card=document.querySelector(`[data-company="${t}"]`);
      let note=card.querySelector('.valuation-warning');if(!note){note=document.createElement('p');note.className='valuation-warning notice';card.append(note);}note.textContent=warning;
      const source=c.outstandingShares;
      const reconciliation = r.ttm.notes?.length ? `<p>${E(r.ttm.basis||'Trailing-year reconciliation')}</p><p>${E(r.ttm.notes.join(' '))}</p><ul>${(r.ttm.sources||[]).map(s=>`<li>${E(s.period||s.form||'TTM source')} · ${link(s.url,'Exact cumulative source')}</li>`).join('')}</ul>` : '';
      data.push({label:t,date:'TTM sales multiple',value:r.cap/r.ttm.revenue,exact:`(${r.raw} × ${r.shares}) ÷ (${r.ttm.revenue} × 1,000,000)`});
      working.push(`<details><summary>${E(t)} · inputs and four-quarter source trail</summary><p>${E(warning)}</p><p>Share count: ${E(exactNumber(r.shares))} · ${shareOverrides.has(t)?'Your scenario assumption':E(date(source.date))}. ${E(source.basis)} ${link(source.sourceUrl,'Exact share-count filing')}</p><label>Outstanding shares to test for ${E(t)}<input class="shares-input" type="number" step="1" min="1" data-shares="${E(t)}" value="${r.shares}" aria-label="${E(t)} shares to test"></label><p>Market cap in USD millions = ${E(r.raw)} × ${E(exactNumber(r.shares))} ÷ 1,000,000 = ${E(exactNumber(cm))}.</p><p>TTM ending ${E(date(r.ttm.end))}: revenue ${E(exactNumber(r.ttm.revenue))}; common / continuing earnings ${E(exactNumber(r.ttm.netIncomeCommon))}; operating cash ${E(exactNumber(r.ttm.ocf))}; cash capex ${E(exactNumber(r.ttm.capex))}; cash after capex ${E(exactNumber(fm))} (all USD millions).</p><p>Balance sheet ${E(date(r.latest.end))}: debt ${E(exactNumber(r.latest.debt))}; cash ${E(exactNumber(r.latest.cash))}; common / parent book equity ${E(exactNumber(r.commonEquity))} (USD millions).</p><ul>${r.ttm.periods.map(p=>`<li>${E(p.label)} · ${E(date(p.end))} · ${link(p.sourceUrl,'Original filing')}</li>`).join('')}</ul>${reconciliation}</details>`);
    });
    // Keep expanded workings open while prices update.
    const opened=[...$('valuation-workings').querySelectorAll('details')].map(d=>d.open);
    $('valuation-workings').innerHTML=working.join('');
    $('valuation-workings').querySelectorAll('details').forEach((d,i)=>d.open=opened[i]||false);
    const max=Math.max(1,...data.map(r=>r.value));
    $('valuation-plot').innerHTML='<h4>Price to trailing sales · same scale</h4><p class="how">A longer bar means a higher price for each dollar of trailing sales. This is a valuation comparison, not a quality ranking.</p>'+data.map(r=>`<div class="valuation-bar-row"><div><b>${E(r.label)}</b><span>${$('decimal-display').checked?r.value.toFixed(2)+'× (2 dp)':E(r.exact)}</span></div><div class="valuation-track"><span style="width:${r.value/max*100}%"></span></div></div>`).join('');
  }
  function showQuote(c) {
    const q=quotes.get(c.ticker);
    $('quote-'+c.ticker).innerHTML=q?`${E(date(q.date))} close · USD ${E(exactNumber(q.price))}<br>${link(q.sourceUrl,q.source)}${q.retained?' · retained report snapshot':''}`:'No verified quote available; enter a scenario price.';
  }
  function seed() {
    companies.forEach(c=>{if(c.quoteSnapshot)quotes.set(c.ticker,{...c.quoteSnapshot,retained:true});const q=quotes.get(c.ticker);if(q)$('price-'+c.ticker).value=String(q.price);showQuote(c);});
    renderValuation();
  }
  const BASE='https://raw.githubusercontent.com/notwins/market-intelligence-hub/market-prices/';
  async function verified(ref) {
    if(!ref||!/^[-\w/]+\.json$/.test(ref.path)||ref.path.split('/').includes('..')||!/^[a-f0-9]{64}$/.test(ref.sha256))throw Error('Invalid feed reference');
    const response=await fetch(BASE+ref.path,{cache:'no-cache',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('A quote snapshot could not be loaded');
    const bytes=await response.arrayBuffer();
    const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
    if(hash!==ref.sha256||bytes.byteLength!==ref.bytes)throw Error('Quote snapshot integrity check failed');
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  async function refresh() {
    if(refreshing)return;refreshing=true;$('refresh-prices').disabled=true;$('price-status').textContent='Checking the approved dated closing-price feed…';
    try{
      const response=await fetch(BASE+'manifest.json',{cache:'no-cache',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('Closing-price feed unavailable');
      const manifest=await response.json();
      if(manifest.schema_version!==1||manifest.mode!=='daily_close'||manifest.public_display_approved!==true||!manifest.public_display_basis)throw Error('Feed approval or format check failed');
      const [register,snapshot]=await Promise.all([verified(manifest.register),verified(manifest.latest)]);
      if(!Array.isArray(register.instruments)||register.instruments.length!==manifest.count||Object.keys(snapshot.quotes||{}).length!==manifest.count)throw Error('Feed count check failed');
      let count=0;const dates=new Set();const missing=[];
      companies.forEach(c=>{
        const items=register.instruments.filter(i=>i.ticker===c.ticker&&i.currency==='USD');
        const item=items.length===1?items[0]:null,q=item?snapshot.quotes[item.id]:null;
        if(!q||!Number.isFinite(q.close)||q.close<=0||!/^\d{4}-\d{2}-\d{2}$/.test(q.date)){missing.push(c.ticker);return;}
        const existing=quotes.get(c.ticker);if(existing&&q.date<existing.date){missing.push(c.ticker);return;}
        quotes.set(c.ticker,{price:q.close,date:q.date,source:item.provider+' Close · approved Hub feed',sourceUrl:item.history_url,retained:false});
        if(!scenario.has(c.ticker))$('price-'+c.ticker).value=String(q.close);
        showQuote(c);dates.add(q.date);count++;
      });
      lastFeedCheck=new Date();
      $('price-status').textContent=`${count} of 4 latest accepted closes loaded. Sessions: ${[...dates].sort().join(', ')}. Checked ${lastFeedCheck.toLocaleString('en-GB',{timeZone:'Asia/Singapore'})} SGT. These are dated closes, not live intraday prices.${missing.length?' Retained report snapshot / manual input for: '+missing.join(', ')+'.':''} Scenario inputs are preserved.`;
      renderValuation();
    }catch(error){$('price-status').textContent='Quote refresh could not be verified. Retaining the labelled dated snapshots and your scenario inputs. '+error.message+'.';}
    finally{refreshing=false;$('refresh-prices').disabled=false;}
  }
  function download(name,type,content) {
    const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),500);
  }
  function csv() {
    const fields=['ticker','frequency','label','end','revenue','operatingIncome','netIncomeCommon','ocf','capex','cashAfterCapex','assets','liabilities','equity','commonEquity','cash','debt','sourceUrl'];
    const escape=v=>v===null||v===undefined?'':'"'+String(v).replace(/"/g,'""')+'"';
    const rows=[fields];companies.forEach(c=>['annual','quarterly'].forEach(f=>c[f].forEach(r=>rows.push(fields.map(k=>k==='ticker'?c.ticker:k==='frequency'?f:r[k])))));
    download('group08-financial-comparison.csv','text/csv;charset=utf-8',rows.map(r=>r.map(escape).join(',')).join('\r\n'));
  }
  ['history-company','history-metric','history-period'].forEach(id=>$(id).addEventListener('change',renderHistory));
  $('quarter-metric').addEventListener('change',renderQuarter);
  companies.forEach(c=>$('price-'+c.ticker).addEventListener('input',()=>{scenario.add(c.ticker);renderValuation();}));
  $('decimal-display').addEventListener('change',renderValuation);
  $('valuation-workings').addEventListener('change',e=>{if(!e.target.matches('[data-shares]'))return;const v=Number(e.target.value);if(Number.isSafeInteger(v)&&v>0){shareOverrides.set(e.target.dataset.shares,v);renderValuation();}});
  $('refresh-prices').addEventListener('click',refresh);
  $('reset-prices').addEventListener('click',()=>{scenario.clear();shareOverrides.clear();companies.forEach(c=>{const q=quotes.get(c.ticker);if(q)$('price-'+c.ticker).value=String(q.price);});renderValuation();});
  $('download-data').addEventListener('click',()=>download('group08-comparison-data.json','application/json',JSON.stringify(D,null,2)));
  $('download-csv').addEventListener('click',csv);
  const openForPrint=[];
  window.addEventListener('beforeprint',()=>document.querySelectorAll('details').forEach(d=>{if(!d.open){openForPrint.push(d);d.open=true;}}));
  window.addEventListener('afterprint',()=>{openForPrint.forEach(d=>d.open=false);openForPrint.length=0;});
  $('print-report').addEventListener('click',()=>window.print());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(!lastFeedCheck||Date.now()-lastFeedCheck>300000))refresh();});
  setInterval(()=>{if(!document.hidden)refresh();},300000);
  renderQuarter();renderHistory();seed();refresh();
})();
