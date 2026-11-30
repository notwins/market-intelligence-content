/* Exact, source-linked report history. Chart geometry never changes stored values. */
(() => {
  'use strict';
  const root = document.getElementById('history');
  if (!root) return;
  const controls = {
    period: document.getElementById('history-period'),
    metric: document.getElementById('history-metric')
  };
  const chart = document.getElementById('history-charts');
  const table = document.getElementById('history-table-body');
  const status = document.getElementById('history-status');
  const esc = x => String(x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function millions(value) {
    if (value === null || value === undefined) return 'Not available';
    if (!Number.isSafeInteger(value)) throw new Error('A history value is not an exact integer dollar amount');
    let n = BigInt(value), sign = n < 0n ? '−' : '';
    if (n < 0n) n = -n;
    const whole = (n / 1000000n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const part = (n % 1000000n).toString().padStart(6, '0').replace(/0+$/, '');
    return sign + whole + (part ? '.' + part : '');
  }
  function sourceEvidence(data,row,metric) {
    let ids = row.trace[metric]?.evidence_ids || [];
    if (metric === 'cash_after_capex') ids = [...(row.trace.operating_cash_flow?.evidence_ids || []), ...(row.trace.capex_cash_purchases?.evidence_ids || [])];
    const sources = [...new Set(ids.map(x => data.evidence[x]?.source_id).filter(Boolean))];
    return (sources.length ? sources : row.source_ids).map(id => data.sources[id]).filter(Boolean);
  }
  function seriesChart(company, period, metric, label) {
    const points = company[period], valid = points.filter(x => x.values[metric] !== null && x.values[metric] !== undefined);
    const head = `<h4>${esc(company.name)} <span class="meta">${esc(company.ticker)}</span></h4>`;
    if (!valid.length) return `<section class="history-chart">${head}<p class="review-note">No safely standardised historical series for this measure. Missing values are not zero.</p></section>`;
    const ys = valid.map(x=>x.values[metric]);
    const lo = Math.min(0,...ys), hi = Math.max(0,...ys), span = hi-lo || 1;
    const start=Date.parse(points[0].end), end=Date.parse(points.at(-1).end), timeSpan=end-start || 1;
    const x = d=>18 + 424 * (Date.parse(d)-start)/timeSpan;
    const y = n=>174 - 156 * (n-lo)/span;
    let paths=[], path=[];
    for (const p of points) {
      const value=p.values[metric];
      if (value===null || value===undefined) {if(path.length)paths.push(path);path=[];}
      else path.push([x(p.end),y(value)]);
    }
    if(path.length) paths.push(path);
    const strokes=paths.map(p=>`<polyline points="${p.map(a=>a.join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="3" vector-effect="non-scaling-stroke"/>`).join('');
    const circles=valid.map(p=>`<circle cx="${x(p.end)}" cy="${y(p.values[metric])}" r="4" fill="currentColor"><title>${esc(p.label+' · '+p.end+': USD '+millions(p.values[metric])+'m')}</title></circle>`).join('');
    const last=valid.at(-1);
    return `<section class="history-chart">${head}<div class="stat-line"><span>${esc(last.label)} · ${esc(last.end)}</span><strong>USD ${millions(last.values[metric])}m</strong></div><p class="meta">Own scale: USD ${millions(lo)}m to ${millions(hi)}m</p><svg class="chart-svg" viewBox="0 0 460 194" role="img" aria-label="${esc(company.name+' '+label+' trend. '+valid.length+' observations. Exact values in the table below.')}"><line x1="18" y1="${y(0)}" x2="442" y2="${y(0)}" stroke="currentColor" stroke-opacity=".5" stroke-dasharray="4 5"/>${strokes}${circles}</svg><div class="history-range"><span>${esc(points[0].end)}</span><span>${esc(points.at(-1).end)}</span></div><p class="meta">${valid.length} of ${points.length} observations available. ${period==='annual'?'Full fiscal years.':'Quarter-only flows; point-in-time balance sheets.'}</p></section>`;
  }
  let dataset;
  function render() {
    if (!dataset) return;
    const period=controls.period.value, metric=controls.metric.value, label=dataset.metric_labels[metric];
    if (!label || !['annual','quarterly'].includes(period)) return;
    const companies=Object.values(dataset.companies);
    chart.innerHTML=companies.map(c=>seriesChart(c,period,metric,label)).join('');
    document.getElementById('history-selected-metric').textContent=label+' · USD millions';
    table.innerHTML=companies.flatMap(c=>c[period].map(row=>{
      const trace=row.trace[metric];
      const method=trace?.method==='same_fiscal_year_cumulative_difference'?'Derived from cumulative statements':trace?.method==='calculated'?'Operating cash less capital purchases':trace?.method==='reported_component_sum'?'Sum of reported borrowings':trace?.method==='unavailable'?'Not available':'Filed value';
      const sources=sourceEvidence(dataset,row,metric);
      const links=sources.map((s,i)=>`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.form||'Issuer release')} ${esc(s.filed||'')} ${sources.length>1?`(${i+1})`:''}</a>`).join('<br>');
      return `<tr><th scope="row">${esc(c.ticker)}</th><td>${esc(row.label)}<br>${esc(row.start||'')} to ${esc(row.end)}</td><td class="number">${millions(row.values[metric])}</td><td>${method}</td><td>${links}</td></tr>`;
    })).join('');
    status.textContent=`Showing ${label.toLowerCase()} for ${period==='annual'?'five completed fiscal years':'twenty reported or exactly derived quarters'} per company. Each company uses its own vertical scale; compare numeric labels for size.`;
  }
  Promise.resolve().then(()=>JSON.parse(document.getElementById('history-dataset').textContent)).then(data=>{
    if(data.schema_version!==1 || !['NVDA','PLTR','NOW','CRM'].every(t=>data.companies[t]))throw new Error('History schema mismatch');
    dataset=data;
    controls.period.disabled=false; controls.metric.disabled=false;
    controls.period.addEventListener('change',render);controls.metric.addEventListener('change',render);
    render();
  }).catch(()=>{status.textContent='Interactive history could not load. The five-year revenue charts below are preserved; use the downloadable source dataset for all values.';});

  function download(id, filename, type, dataId) {
    document.getElementById(id)?.addEventListener('click', () => {
      const source = document.getElementById(dataId).textContent;
      const content = type.startsWith('text/csv') ? JSON.parse(source) : source;
      const url = URL.createObjectURL(new Blob([content], {type}));
      const a = document.createElement('a'); a.href=url; a.download=filename; a.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
  }
  download('download-history-csv','nvda-group-10-history.csv','text/csv;charset=utf-8','history-csv');
  download('download-history-json','nvda-group-10-history.json','application/json','history-dataset');
})();
