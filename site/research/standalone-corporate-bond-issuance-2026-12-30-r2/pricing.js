'use strict';
// Shared colours and field renderers keep the two transaction tables consistent.
const level=v=>v==null?'na':v<2?'v0':v<3?'v1':v<4?'v2':v<5?'v3':v<6?'v4':'v5';
const ranges=['<2','2–<3','3–<4','4–<5','5–<6','≥6'];
const bpRanges=['<50','50–<75','75–<100','100–<150','150–<200','≥200'];
const scaleKey=(bands,name,cls,prefix)=>`<strong>${name}</strong>${bands.map((label,i)=>`<span class="${cls} ${prefix}${i}">${esc(label)}</span>`).join('')}`;
for(const item of document.querySelectorAll('.yieldLegend')){
 item.innerHTML=scaleKey(ranges,'Issue yield %','yieldText','v');
}
for(const item of document.querySelectorAll('.spreadLegend')){
 item.innerHTML=scaleKey(bpRanges,'Spread bp','spreadText','h');
}
options('benchmarkFilter',[...new Set(rows.map(x=>x.benchmark).filter(Boolean))].sort());
const amount=(x)=>x==null?'—':x>=1e12?num(x/1e12,3)+'T':x>=1e9?num(x/1e9,3)+'B':x>=1e6?num(x/1e6,3)+'M':num(x);
const raw=(x,all=false,d=4)=>x==null?'—':all?String(x):num(x,d);
const asPct=(x,all=false)=>x==null?'—':raw(x,all)+'%';
const yieldCell=(value,type='issue',all=false)=>value==null?'<span class="na">—</span>':`<b class="${type==='issue'?'yieldText':type==='treasury'?'ustText':'referenceText'} ${level(value)}" title="${value}%">${asPct(value,all)}</b>`;
const spreadCell=(value,all=false)=>value==null?'<span class="na">—</span>':`<b class="spreadText ${heatBand(value)}" title="${value} bp">${value>0?'+':''}${raw(value,all,2)}</b>`;
const linkToFiling=x=>x.url&&x.url.startsWith('https://')?`<a href="${esc(x.url)}" rel="noopener noreferrer" title="${esc(x.source)}" target="_blank">${x.url.includes('sec.gov/')?'SEC':x.url.includes('hkex')?'HKEX':'Source'} ↗</a>`:'—';
function showEquation(x){
 if(x.benchmark!=='US Treasury'||x.basis!=='Reported'||x.yieldBasis!=='Reported'||x.structure!=='Fixed'||!sameDeal(x))return '';
 return `<div class="analysis termsFormula">${yieldCell(x.baseYield,'treasury')} UST + ${spreadCell(x.spread).replace('>+', '>')} bp = ${yieldCell(x.issueYield)}</div>`;
}
const headers={ticker:'Issuer',date:'Pricing',settlement:'Settlement',maturity:'Maturity',tenor:'Years',size:'Face',coupon:'Coupon',price:'Price',issueYield:'Issue yield',baseYield:'Base yield',spread:'Spread bp',basis:'Spread basis',benchmark:'Benchmark',benchmarkBasis:'Base source',yieldBasis:'Yield source',structure:'Structure',cusip:'CUSIP',isin:'ISIN',filing:'Filed',url:'Source',terms:'Details',issuer:'Legal issuer',source:'Document',spRank:'SPY rank',miRank:'MI rank'};
const coreColumns=['ticker','date','spread','baseYield','issueYield','coupon','price','maturity','size','cusip','url'];
const archiveCore=['ticker','date','spread','baseYield','issueYield','benchmark','basis','coupon','price','maturity','tenor','size','structure','cusip','url','terms'];
const extraColumns=['settlement','benchmarkBasis','yieldBasis','isin','filing','source','issuer','spRank','miRank'];
let wideArchive=false,wideDeals=false,fullPrecision=false,annualRecords=[];
const archiveFields=()=>wideArchive?[...archiveCore.slice(0,-1),...extraColumns,'terms']:archiveCore;
const dealFields=()=>wideDeals?[...coreColumns,'tenor','structure','benchmark','basis',...extraColumns]:coreColumns;
function headerCells(fields,sortable=false){
 return fields.map(k=>{
  const sortHere=sortable&&k===sort,sortButton=sortable&&!['url','terms'].includes(k);
  const label=(!sortable&&k==='baseYield')?'UST yield':headers[k];
  const content=sortButton?`<button data-key="${k}">${label}${sortHere?(dir>0?' ↑':' ↓'):''}</button>`:label;
  return `<th scope="col" class="col-${k}"${sortHere?' aria-sort="'+(dir>0?'ascending':'descending')+'"':''}>${content}</th>`;
 }).join('');
}
function renderField(x,k,all){
 const v=x[k];
 switch(k){
  case 'ticker':return `<button class="issuerLink" title="${esc(x.company)}" aria-label="Open terms for ${esc(x.company)}">${logo(x)}<b style="color:${x.ticker==='NVDA'?'#163847':palette[x.ticker]||'#193448'}">${esc(x.ticker)}</b></button>`;
  case 'date':return date(x.pricing||x.settlement)+(x.pricing||!x.settlement?'':'*');
  case 'settlement':case 'maturity':case 'filing':return date(v);
  case 'tenor':return raw(v,all,2);
  case 'size':return v==null?'—':`<span class="${x.currency==='USD'?'bond':''}" title="${esc(x.currency)} ${num(v)}">${esc(x.currency)} ${all?num(v):amount(v)}</span>`;
  case 'coupon':return asPct(v,all);
  case 'price':return raw(v,all,5);
  case 'issueYield':return yieldCell(v,'issue',all);
  case 'baseYield':return yieldCell(v,x.benchmark?.startsWith('US Treasury')?'treasury':'reference',all);
  case 'spread':return spreadCell(v,all);
  case 'basis':return `<span class="badge ${['','other','none'][basis(x)]}">${esc(v)}</span>`;
  case 'url':return linkToFiling(x);
  case 'terms':return '<button>Terms ↗</button>';
  default:return esc(v);
 }
}
function renderRecords(list,fields,all=false){
 return list.map(x=>`<tr data-id="${lookups.get(x)}">${fields.map(k=>`<td class="col-${k}">${renderField(x,k,all)}</td>`).join('')}</tr>`).join('');
}
function onRecord(e){
 const row=e.target.closest('tr[data-id]');
 if(row&&!e.target.closest('a'))openTerms(rows[+row.dataset.id]);
}
function displayDealTable(){
 const columns=dealFields();
 $('dealHead').innerHTML='<tr>'+headerCells(columns)+'</tr>';
 $('dealBody').innerHTML=renderRecords(plotDeals,columns,wideDeals);
 $('dealGrid').hidden=!plotDeals.length;
 $('noMatches').hidden=!!plotDeals.length;
 $('dealToggle').disabled=$('dealCsv').disabled=!plotDeals.length;
 put('deals-date',val('focusyear')+' · '+val('maturity')+'Y');
 put('dealCount',plotDeals.length?`${plotDeals.length} of ${num(selectedDeals.length)} · ${nameOf('mode')}`:'');
 put('deals-find',plotDeals.length?'Each corporate yield equals that deal’s Treasury yield plus its credit spread.':'No matching records.');
 put('deals-limit',plotDeals.some(x=>!x.pricing)?'* Issue date used. Pricing dates differ across issuers.':'Pricing dates differ across issuers. A dash indicates unavailable data.');
}
$('dealBody').onclick=onRecord;
function toggleColumns(button,state){
 $(button).setAttribute('aria-expanded',String(state));put(button,state?'Fewer columns −':'More columns +');
}
function alignExpandedTable(id,state){
 const grid=$(id), frame=grid.parentNode;
 frame.scrollTo({left:state?Math.max(0,grid.querySelector('.col-settlement')?.offsetLeft-(grid.querySelector('th')?.offsetWidth||0)):0,behavior:'instant'});
}
function setPrecision(state){
 fullPrecision=state;
 $('precision').setAttribute('aria-pressed',String(state));
 put('precision',state?'Rounded display':'Full precision');
}
function setArchiveColumns(state){
 wideArchive=state;toggleColumns('expandArchive',wideArchive);
 if(!state&&!archiveCore.includes(sort)){sort='date';dir=-1}
}
$('dealToggle').onclick=()=>{
 wideDeals=!wideDeals;toggleColumns('dealToggle',wideDeals);displayDealTable();alignExpandedTable('dealGrid',wideDeals);
};
$('expandArchive').onclick=()=>{
 setArchiveColumns(!wideArchive);sortNow();alignExpandedTable('archiveTable',wideArchive);
};
$('precision').onclick=()=>{setPrecision(!fullPrecision);draw()};
$('dealCsv').onclick=()=>downloadRows(plotDeals,`Pricing-${val('focusyear')}-${val('maturity')}Y-${plotDeals.length}-tranches.csv`);
function quantile(values,p){
 if(!values.length)return null;
 const i=(values.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);
 return values[lo]+(values[hi]-values[lo])*(i-lo);
}
function displayYears(){
 annualRecords=years.slice().reverse().map(row=>{
  const v=row.a.map(x=>x.spread).sort((a,b)=>a-b),known=row.a.filter(x=>x.size!=null);
  return {year:row.year,tenor_years:+val('maturity'),universe:nameOf('population'),sales:row.n,issuers:new Set(row.a.map(x=>x.ticker)).size,low_bp:v[0]??null,p25_bp:quantile(v,.25),median_bp:row.spread,p75_bp:quantile(v,.75),high_bp:v.at(-1)??null,median_ust_pct:row.ust,implied_ust_count:row.a.filter(x=>x.benchmarkBasis==='Implied').length,median_issue_yield_pct:row.yield,known_usd_face:known.length?known.reduce((sum,x)=>sum+x.size,0):null};
 });
 $('yearValues').innerHTML=annualRecords.map(x=>`<tr class="${x.year===+val('focusyear')?'selectedYear':''}" data-year-row="${x.year}"><td><button class="issuerLink" ${x.sales?'':'disabled'} aria-label="See ${x.sales} tranches in ${x.year}">${x.year} ↗</button></td><td>${x.sales}</td><td>${x.issuers}</td>${[x.low_bp,x.p25_bp,x.median_bp,x.p75_bp,x.high_bp].map(v=>'<td>'+spreadCell(v)+'</td>').join('')}<td>${yieldCell(x.median_ust_pct,'treasury')}</td><td>${x.implied_ust_count}</td><td>${yieldCell(x.median_issue_yield_pct)}</td><td>${x.known_usd_face==null?'—':'$'+amount(x.known_usd_face)}</td></tr>`).join('');
 $('yearCsv').disabled=!annualRecords.some(x=>x.sales);
}
$('yearValues').onclick=e=>{
 const row=e.target.closest('tr[data-year-row]');
 if(!row)return;
 const v=years.find(x=>x.year===Number(row.dataset.yearRow));
 if(v?.n)activeSet(v.a,`${v.year} · ${val('maturity')}Y · ${nameOf('population')} · quoted yields and spreads`);
};
$('yearCsv').onclick=()=>downloadRows(annualRecords,`Annual-${val('maturity')}Y-${val('population').replace(/[^a-zA-Z0-9.-]/g,'-')}.csv`);

