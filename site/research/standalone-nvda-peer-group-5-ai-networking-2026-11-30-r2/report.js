/* Group 05: dated filing history plus a refreshable, integrity-checked daily-close feed. */
(() => {
  'use strict';
  const TICKERS=['NVDA','ANET','AVGO','MRVL'];
  const colors={NVDA:'#6D28D9',ANET:'#0369A1',AVGO:'#6D28D9',MRVL:'#456078'};
  const dash={NVDA:'',ANET:'',AVGO:'9 5',MRVL:'3 4'};
  const names={NVDA:'NVIDIA',ANET:'Arista',AVGO:'Broadcom',MRVL:'Marvell'};
  const e=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const valid=x=>typeof x==='number'&&Number.isFinite(x);
  const fmt=(x,d=2)=>valid(x)?x.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:0}):'N/A';
  const exact=x=>valid(x)?String(x):'Not available';
  const pct=x=>valid(x)?fmt(x*100)+'%':'N/A';
  const usd=x=>valid(x)?'$'+x.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):'N/A';
  const date=x=>/^\d{4}-\d{2}-\d{2}$/.test(x||'')?new Date(x+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'No date';
  function calculate(price,company){
    const f=company.ttm?.metrics||{}, b=company.latestBalance?.metrics||{}, shares=company.commonSharesOutstanding?.value;
    if(!valid(price)||price<=0||!valid(shares)||shares<=0)return {};
    const marketCap=price*shares/1e6;
    return {marketCap,ps:f.revenue>0?marketCap/f.revenue:null,pfcf:f.fcf>0?marketCap/f.fcf:null,fcfYield:valid(f.fcf)?f.fcf/marketCap:null,pe:f.netIncome>0&&company.ticker!=='MRVL'?marketCap/f.netIncome:null,pb:b.equity>0&&company.ticker!=='MRVL'?marketCap/b.equity:null};
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={calculate};
  if(typeof document==='undefined')return;
  const dataset=JSON.parse(document.getElementById('normalized-data').textContent);
  const companies=dataset.companies;
  if(!TICKERS.every(t=>companies[t]))return;
  const quotes=Object.fromEntries(TICKERS.map(t=>[t,{...companies[t].quote}]));
  const prices=Object.fromEntries(TICKERS.map(t=>[t,quotes[t].close]));
  const scenarios=new Set();
  let lastRefresh=null, refreshing=false;
  const metricNames={revenue:'Revenue',operatingIncome:'Operating income',netIncome:'Net income',grossMargin:'Gross margin',operatingMargin:'Operating margin',netMargin:'Net margin',revenueGrowthYoY:'Revenue growth, year over year',cfo:'Operating cash flow',capex:'Cash capital spending',fcf:'Free cash flow',fcfMargin:'FCF margin',cashConversion:'Operating cash flow / net income',assets:'Total assets',liabilities:'Total liabilities',equity:'Shareholders’ equity',liabilitiesToAssets:'Liabilities / assets',currentRatio:'Current ratio',quickRatio:'Quick ratio',netCash:'Cash + marketable securities minus debt',inventory:'Inventory',receivables:'Receivables',cashAndSecurities:'Cash + marketable securities',debt:'Interest-bearing debt'};
  const ratios=new Set(['grossMargin','operatingMargin','netMargin','fcfMargin','liabilitiesToAssets','revenueGrowthYoY','operatingIncomeGrowthYoY','netIncomeGrowthYoY','fcfGrowthYoY','capexIntensity','rAndDIntensity']);
  const multiples=new Set(['currentRatio','quickRatio','cashConversion']);
  const metricUnit=metric=>ratios.has(metric)?'decimal ratio':multiples.has(metric)?'times':metric==='dilutedEPS'?'USD/share':/Shares/.test(metric)?'million shares':'USD million';
  const sourceUrls=sources=>[...new Set(Object.values(sources||{}).flatMap(s=>Array.isArray(s)?s.map(v=>typeof v==='string'?v:v.url):[typeof s==='string'?s:s?.url]).filter(Boolean))];
  const legend=()=>'<div class="chart-legend">'+TICKERS.map(t=>`<span><i class="${t==='AVGO'?'hatched':''}" style="--legend:${colors[t]}"></i>${t}${t==='AVGO'?' · dashed':''}${t==='MRVL'?' · dotted':''}</span>`).join('')+'</div>';
  function barChart(values,unit,cap,id){
    const present=values.filter(x=>valid(x.value)), maximum=cap||Math.max(1,...present.map(x=>x.value))*1.13;
    return `<div class="compare-bars" role="img" aria-label="${e(values.map(x=>x.ticker+': '+(valid(x.value)?fmt(x.value)+unit:'not meaningful')).join('; '))}">`+values.map(x=>{
      const label=valid(x.value)?(unit==='$'?'$'+fmt(x.value):fmt(x.value)+unit):'N/M';
      return `<div class="compare-item"><div class="compare-label"><b>${x.ticker}</b><strong>${e(label)}</strong></div><div class="compare-track">${valid(x.value)&&x.value>=0?`<span class="series-${x.ticker.toLowerCase()}" style="width:${x.value/maximum*100}%"></span>`:''}</div><small>${e(x.detail||'')}</small></div>`;
    }).join('')+`<div class="compare-axis"><span>0</span><span>${unit==='$'?'$'+fmt(maximum):fmt(maximum)+e(unit)}</span></div></div>`;
  }

  function history(section){
    const controls=document.querySelector(`[data-history="${section}"]`);
    const key=controls.querySelector('.history-metric').value, frequency=controls.querySelector('.history-frequency').value, years=Number(controls.querySelector('.history-range').value), selection=controls.querySelector('.history-company').value;
    const chosen=selection==='ALL'?TICKERS:[selection], multiplier=ratios.has(key)?100:1;
    const series=chosen.map(t=>({ticker:t,records:companies[t][frequency].slice(0,frequency==='annual'?years:years*4).slice().reverse()}));
    const dates=series.flatMap(x=>x.records.map(r=>Date.parse(r.end+'T12:00:00Z'))), vals=series.flatMap(x=>x.records.map(r=>r.metrics[key]).filter(valid).map(v=>v*multiplier));
    const chart=document.getElementById(`history-${section}-chart`), table=document.getElementById(`history-${section}-table`);
    if(!vals.length){chart.innerHTML='<p class="history-empty">This metric is not consistently available in the selected filed periods. Missing values are not zero.</p>';table.innerHTML='';return;}
    const W=980,H=350,L=82,R=900,T=25,B=296,minDate=Math.min(...dates),maxDate=Math.max(...dates);
    let low=Math.min(0,...vals), high=Math.max(0,...vals); if(low===high)high=low+1;
    const pad=(high-low)*.12;high+=pad;if(low<0)low-=pad;
    const x=end=>L+(Date.parse(end+'T12:00:00Z')-minDate)/(maxDate-minDate||1)*(R-L), y=v=>B-(v-low)/(high-low)*(B-T);
    const label=v=>fmt(v,Math.abs(v)>=1000?0:1)+(ratios.has(key)?'%':multiples.has(key)?'×':'');
    let svg=`<svg viewBox="0 0 ${W} ${H}" class="history-svg" role="img" aria-label="${e(metricNames[key])}, ${frequency}, ${chosen.join(', ')}; exact values and fiscal dates in the expandable table.">`;
    [0,.25,.5,.75,1].forEach(f=>{const value=low+(high-low)*f;svg+=`<line x1="${L}" x2="${R}" y1="${y(value)}" y2="${y(value)}" class="grid"/><text x="${L-10}" y="${y(value)+4}" text-anchor="end">${e(label(value))}</text>`;});
    svg+=`<line x1="${L}" x2="${R}" y1="${y(0)}" y2="${y(0)}" class="zero"/>`;
    for(const s of series){
      let chunks=[],chunk=[];
      s.records.forEach(r=>{const v=r.metrics[key];if(valid(v))chunk.push([x(r.end),y(v*multiplier),r]);else if(chunk.length){chunks.push(chunk);chunk=[];}});if(chunk.length)chunks.push(chunk);
      chunks.forEach(points=>{svg+=`<polyline points="${points.map(p=>p[0]+','+p[1]).join(' ')}" class="series-line" stroke="${colors[s.ticker]}" stroke-dasharray="${dash[s.ticker]}"/>`;points.forEach(([cx,cy,r])=>{svg+=`<circle cx="${cx}" cy="${cy}" r="3.5" fill="${colors[s.ticker]}"><title>${s.ticker} · ${e(r.label)} · ${r.end} · ${exact(r.metrics[key])} ${ratios.has(key)?'decimal ratio':multiples.has(key)?'times':'USD million'}</title></circle>`;});});
    }
    [0,.25,.5,.75,1].forEach(f=>{const d=new Date(minDate+(maxDate-minDate)*f);svg+=`<text x="${L+f*(R-L)}" y="${H-15}" text-anchor="middle">${d.toLocaleDateString('en-GB',{month:'short',year:'numeric',timeZone:'UTC'})}</text>`;});
    chart.innerHTML='<p class="scroll-hint">Swipe the chart sideways to see every date.</p><div class="chart-scroll" tabindex="0" aria-label="Scrollable historical chart">'+svg+'</svg></div>'+legend()+`<p class="history-note">${e(metricNames[key])} · ${ratios.has(key)?'percent':multiples.has(key)?'times':'USD millions'} · actual calendar period ends. Choose one company to see smaller series more clearly.</p>`;
    let tr='<table><caption>'+e(metricNames[key])+' · exact values from the normalized filing dataset</caption><thead><tr><th>Company</th><th>Fiscal period</th><th>Period end</th><th>Value</th><th>Units</th><th>Original filing</th></tr></thead><tbody>';
    for(const s of series)for(const r of s.records){const source=r.sources[section==='income'?'income':section==='cash'?'cash':'balance'];tr+=`<tr><th scope="row">${s.ticker}</th><td>${e(r.label)}</td><td>${r.end}</td><td>${e(exact(r.metrics[key]))}</td><td>${ratios.has(key)?'decimal ratio':multiples.has(key)?'times':'USD million'}</td><td>${source?`<a href="${e(source.url)}">${e(source.form)} · ${e(source.filed)}</a>`:'Not available'}</td></tr>`;}
    table.innerHTML=tr+'</tbody></table>';
  }
  document.querySelectorAll('.history-controls').forEach(controls=>{controls.addEventListener('change',()=>history(controls.dataset.history));history(controls.dataset.history);});

  function snapshotSwitch(figureId,metric,caption){
    const figure=document.getElementById(figureId),chart=figure.querySelector('.chart-body');
    const original=chart.innerHTML, meta=figure.querySelector('.visual-meta:last-child'), originalMeta=meta.textContent, takeaway=figure.querySelector('.chart-takeaway'), originalTakeaway=takeaway.textContent;
    const source=figure.querySelector('figcaption>a'),links=figure.querySelector('figcaption>.source-links'),originalHref=source.href,originalLinks=links.innerHTML;
    const controls=document.createElement('div');controls.className='metric-switch';controls.innerHTML='<button type="button" aria-pressed="true" data-view="annual">Latest annual</button><button type="button" aria-pressed="false" data-view="ttm">Latest trailing 12 months</button>';
    chart.before(controls);controls.style.margin='10px 20px 0';
    controls.addEventListener('click',ev=>{
      const button=ev.target.closest('button');if(!button)return;
      controls.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      if(button.dataset.view==='annual'){chart.innerHTML=original;meta.textContent=originalMeta;takeaway.textContent=originalTakeaway;source.href=originalHref;links.innerHTML=originalLinks;return;}
      chart.innerHTML=barChart(TICKERS.map(t=>({ticker:t,value:companies[t].ttm.metrics[metric]*100,detail:'TTM ended '+companies[t].ttm.end})),metric==='operatingMargin'?'$':'%',metric==='operatingMargin'?100:60,figureId+'-ttm');
      meta.textContent='Latest TTM periods: Aug–Oct 2026. Actual end dates appear beneath each bar.';
      takeaway.textContent=caption;
      source.href=sourceUrls(companies.NVDA.ttm.sources)[0];
      links.innerHTML=TICKERS.map(t=>'<span>'+t+' trailing inputs: '+sourceUrls(companies[t].ttm.sources).map((url,i)=>`<a href="${e(url)}">filing ${i+1}</a>`).join(' · ')+'</span>').join('')+'<span>Trailing basis: four non-overlapping quarters, reconciled to reported year-to-date totals where supplied. Exact periods and calculation provenance are in the data download.</span>';
    });
  }
  snapshotSwitch('g05-margin','operatingMargin','NVIDIA retains the highest operating margin in the latest trailing periods.');
  snapshotSwitch('g05-cash','fcfMargin','Broadcom leads on latest TTM FCF margin; Arista led the annual view. Different period ends remain visible.');

  const inputGrid=document.getElementById('price-inputs');
  inputGrid.innerHTML=TICKERS.map(t=>`<div class="price-field"><label for="price-${t}">${t} · USD/share</label><input id="price-${t}" type="number" min="0.0001" step="any" inputmode="decimal" value="${quotes[t].close.toFixed(2)}" aria-describedby="quote-${t}"><small id="quote-${t}"></small><small>Shares as of ${date(companies[t].commonSharesOutstanding.asOf)}. ${e(companies[t].commonSharesOutstanding.precision)}</small></div>`).join('');
  const metricText={pfcf:'Price / trailing FCF',ps:'Price / trailing sales',pe:'Market cap / trailing net income',pb:'Price / common book',fcfYield:'Trailing FCF yield'};
  const currentMetric=()=>document.getElementById('valuation-metric').value;
  function refreshLabels(){
    TICKERS.forEach(t=>{
      const quote=quotes[t], node=document.getElementById('quote-'+t);const age=(Date.now()-Date.parse(quote.date+'T23:59:59Z'))/86400000;
      node.innerHTML=`${scenarios.has(t)?'<span class="scenario">Hypothetical price · </span>':''}Reference ${usd(quote.close)} · ${date(quote.date)} daily close${age>4?' · dated observation':''} · <a href="${e(quote.sourceUrl)}">${e(quote.provider)}</a>`;
    });
  }
  function valuation(){
    refreshLabels();const metric=currentMetric(),numbers=Object.fromEntries(TICKERS.map(t=>[t,calculate(prices[t],companies[t])])), percent=metric==='fcfYield';
    document.getElementById('valuation-chart').innerHTML=barChart(TICKERS.map(t=>({ticker:t,value:valid(numbers[t][metric])?numbers[t][metric]*(percent?100:1):null,detail:(scenarios.has(t)?'Scenario · ':'')+'TTM '+companies[t].ttm.end})),percent?'%':'×',null,'valuation-current');
    let table='<table><caption>Price-driven ratios · stated shares and trailing financial periods</caption><thead><tr><th>Measure</th>'+TICKERS.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>';
    for(const [key,label] of [['marketCap','Market cap (USD m)'],['ps','Price / sales'],['pfcf','Price / FCF'],['fcfYield','FCF yield'],['pe','Market cap / net income'],['pb','Price / common book']]){
      table+='<tr><th scope="row">'+label+'</th>'+TICKERS.map(t=>'<td>'+(key==='fcfYield'?pct(numbers[t][key]):valid(numbers[t][key])?fmt(numbers[t][key])+(key==='marketCap'?'':'×'):'N/M')+'</td>').join('')+'</tr>';
    }
    table+='<tr><th scope="row">TTM financial end</th>'+TICKERS.map(t=>'<td>'+companies[t].ttm.end+'</td>').join('')+'</tr><tr><th scope="row">Common shares (source count)</th>'+TICKERS.map(t=>`<td><a href="${e(companies[t].commonSharesOutstanding.source)}">${fmt(companies[t].commonSharesOutstanding.value,0)}</a></td>`).join('')+'</tr></tbody></table><p class="small">N/M = not meaningful or not safely available. Market-cap/net-income is an equity earnings screen, not price divided by reported diluted EPS. Complete consistent trailing diluted EPS is unavailable in this dataset. Marvell earnings and common book multiples are withheld pending preferred-allocation treatment; its sale gain also distorts earnings. FCF yield is issuer free cash flow divided by common market cap; Marvell’s preferred participation is a separate claim, so this is not cash attributable solely to common holders.</p>';
    document.getElementById('valuation-table').innerHTML=table;
    const peer=document.getElementById('match-peer').value,nv=companies.NVDA.ttm.metrics,shares=companies.NVDA.commonSharesOutstanding.value/1e6,p=numbers[peer];
    document.getElementById('match-results').innerHTML=[['pfcf','FCF multiple','fcf'],['ps','Sales multiple','revenue'],['pe','Equity earnings multiple','netIncome']].map(([m,label,input])=>{const match=valid(p[m])&&nv[input]>0?p[m]*nv[input]/shares:null;return `<div><span>NVDA matching ${peer} · ${label}</span><strong>${usd(match)}</strong><span>${valid(match)?'Same trailing multiple; growth and risks are not made equal.':'Unavailable on a consistent basis.'}</span></div>`;}).join('');
  }
  inputGrid.addEventListener('input',ev=>{if(!ev.target.id.startsWith('price-'))return;const t=ev.target.id.slice(6),value=Number(ev.target.value);prices[t]=ev.target.value&&valid(value)&&value>0?value:null;scenarios.add(t);valuation();});
  document.getElementById('valuation-metric').addEventListener('change',valuation);
  document.getElementById('match-peer').addEventListener('change',valuation);
  document.getElementById('reset-prices').addEventListener('click',()=>{scenarios.clear();TICKERS.forEach(t=>{prices[t]=quotes[t].close;document.getElementById('price-'+t).value=quotes[t].close.toFixed(2);});valuation();});
  async function verifiedFile(ref){
    if(!ref||!/^[-a-zA-Z0-9_/.]+$/.test(ref.path)||ref.path.includes('..')||ref.path.startsWith('/')||!/^[a-f0-9]{64}$/.test(ref.sha256))throw new Error('Invalid file reference');
    const response=await fetch(dataset.priceFeed.baseUrl+ref.path,{cache:'force-cache'});if(!response.ok)throw new Error('Quote file unavailable');
    const bytes=await response.arrayBuffer(),digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');if(digest!==ref.sha256)throw new Error('Price integrity check failed');return JSON.parse(new TextDecoder().decode(bytes));
  }
  async function refreshPrices(){
    if(refreshing)return;refreshing=true;const button=document.getElementById('refresh-prices'),status=document.getElementById('price-status');button.disabled=true;status.textContent='Checking the shared daily-close feed…';
    try{
      const response=await fetch(dataset.priceFeed.manifestUrl,{cache:'no-cache'});if(!response.ok)throw new Error('Closing-price feed unavailable');const manifest=await response.json();
      if(manifest.schema_version!==1||manifest.mode!=='daily_close'||manifest.public_display_approved!==true||!manifest.public_display_basis)throw new Error('Price feed format or publication approval unavailable');
      const [register,snapshot]=await Promise.all([verifiedFile(manifest.register),verifiedFile(manifest.latest)]),next={};
      for(const t of TICKERS){const item=register.instruments.find(x=>x.ticker===t&&x.currency==='USD'),q=item&&snapshot.quotes[item.id];if(!q||!valid(q.close)||q.close<=0||!/^\d{4}-\d{2}-\d{2}$/.test(q.date)||q.date>new Date().toISOString().slice(0,10))throw new Error('An exact USD listing or valid quote is missing');next[t]={...q,currency:'USD',provider:item.provider||'Shared closing-price feed',sourceUrl:item.history_url,mode:'daily_close'};}
      Object.assign(quotes,next);TICKERS.forEach(t=>{if(!scenarios.has(t)){prices[t]=quotes[t].close;document.getElementById('price-'+t).value=quotes[t].close.toFixed(2);}});lastRefresh=new Date();
      const common=new Set(TICKERS.map(t=>quotes[t].date));status.classList.remove('error');status.textContent=`Verified daily-close feed · ${common.size===1?date(quotes.NVDA.date):'mixed quote dates; see each company'}. Checked ${lastRefresh.toLocaleString('en-GB',{timeZone:'Asia/Singapore',dateStyle:'medium',timeStyle:'short'})} SGT. Retrieval time is not market-price time. Scenarios are preserved.`;
      valuation();
    }catch(error){status.classList.add('error');status.textContent='Refresh unavailable: '+error.message+'. Keeping the last verified dated quotes; manual price scenarios still work.';valuation();}
    finally{refreshing=false;button.disabled=false;}
  }
  document.getElementById('refresh-prices').addEventListener('click',refreshPrices);
  valuation();refreshPrices();
  // Refresh the existing data feed while the report is open; this does not schedule a new service.
  setInterval(()=>{if(!document.hidden)refreshPrices();},300000);
  function download(content,type,filename){const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  document.getElementById('download-financials').addEventListener('click',()=>{
    const quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
    const lines=[['ticker','frequency','fiscal_label','period_end','metric','value','unit','calculation_or_line_item','filing_urls'].map(quote).join(',')];
    for(const t of TICKERS)for(const frequency of ['annual','quarterly','ttm']){
      const records=frequency==='ttm'?[companies[t].ttm]:companies[t][frequency];
      for(const r of records)for(const [metric,value]of Object.entries(r.metrics)){
        const p=r.provenance?.[metric]||{},unit=metricUnit(metric);
        const urls=[...new Set([...sourceUrls(r.sources),...sourceUrls({source:p.source,curated:p.curatedReportSource})])].join(' | ');
        lines.push([t,frequency,r.label,r.end,metric,value,unit,JSON.stringify(p),urls].map(quote).join(','));
      }
    }
    download(lines.join('\n'),'text/csv;charset=utf-8','group-05-financial-history.csv');
  });
  document.getElementById('download-json')?.addEventListener('click',()=>download(JSON.stringify({...dataset,currentQuotes:quotes,scenarioPrices:prices},null,2),'application/json','group-05-financial-data.json'));
  document.getElementById('toggle-theme')?.addEventListener('click',ev=>{const active=document.body.classList.toggle('dark');ev.target.textContent=active?'Light view':'Dark view';ev.target.setAttribute('aria-pressed',String(active));});
})();
