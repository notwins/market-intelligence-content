'use strict';
/* Transaction references from the reviewed 2021–2026 comparison.
   The disclosure gallery uses coordinates in the original screen captures. */
(()=>{
const pairIds=[[19, 4], [3086, 3078], [8646, 8639], [2204, 2185], [4733, 4703], [328, 280], [5805, 5792], [7696, 7690], [8298, 8297], [7156, 7149], [5841, 5832], [3577, 3571], [6232, 6224], [4384, 4364], [5409, 5403], [4068, 4055], [5893, 5889], [8250, 8248], [1802, 1783], [7360, 7352], [966, 956], [4978, 4961], [7524, 7519], [1396, 1369], [4211, 4197], [4684, 4677], [187, 181], [8220, 8216], [2439, 2403], [1199, 1173], [6401, 6387], [4361, 4354], [8234, 8233], [8712, 8709], [1928, 1894], [2157, 2139], [4092, 4089], [4804, 4782], [879, 860], [8470, 8462]];
const scans={"aapl-2026-11-05": [4, 445, 10027], "aapl-2021-07-29": [19, 388, 1423], "aapl-2021-02-01": [24, 388, 2469], "msft-2026-10-29": [124, 411, 3137], "nvda-2026-06-15": [181, 548, 1412], "nvda-2021-06-14": [187, 552, 964], "googl-2026-08-06": [206, 554, 3996], "googl-2026-02-09": [235, 485, 2553], "amzn-2026-07-07": [280, 347, 2811], "amzn-2026-03-10": [301, 347, 3133], "meta-2026-11-03": [391, 374, 1138], "meta-2026-04-30": [396, 370, 1146], "amd-2026-08-13": [719, 301, 2990], "v-2026-02-03": [728, 333, 849], "wmt-2026-10-19": [860, 313, 846], "ma-2026-06-04": [956, 731, 1864], "orcl-2021-03-22": [2439, 359, 2225], "orcl-2026-11-02": [2403, 274, 4088], "cat": [2126, 448, 742], "oke5": [6212, 681, 516], "oke6": [6209, 322, 547], "nvda": [181, 566, 1456]};
const clean=x=>Number(x.toFixed(6));
const pairs=pairIds.map(([from,to])=>{
 const a=rows[from], b=rows[to], treasury=clean(100*(b.baseYield-a.baseYield)), spread=clean(b.spread-a.spread), yieldMove=clean(100*(b.issueYield-a.issueYield));
 return {ticker:a.ticker,a,b,treasury,spread,yieldMove,move:spread>0?'wider':spread<0?'narrower':'flat'};
});
const mean=key=>clean(pairs.reduce((total,pair)=>total+pair[key],0)/pairs.length);
const moveLabel=x=>(x>0?'+':'')+num(x,3);
const averageLabel=k=>'+'+mean(k).toFixed(3)+' bp';
put('meanYield',averageLabel('yieldMove'));
put('meanTreasury','US Treasury '+averageLabel('treasury'));
put('meanSpread','Spread '+averageLabel('spread'));
$('shareTrack').firstElementChild.style.width=mean('treasury')/mean('yieldMove')*100+'%';
const label={ticker:'Ticker',yieldMove:'Δ Yield',treasury:'Δ UST',spread:'Δ Spread'};
for(const [year,key] of [['21','a'],['26','b']]){
 for(const [k,name] of Object.entries({pricing:'Pricing',baseYield:'UST',spread:'Spread',issueYield:'Yield',url:'SEC'})) label[key+'.'+k]='’'+year+' '+name;
}
let field='yieldMove',direction=-1,filter='all',displayed=pairs.slice();
const getField=(x,k)=>k.split('.').reduce((obj,key)=>obj[key],x);
function renderPair(x,key){
 if(key==='ticker')return '<span class="pairTicker">'+logo(x.a)+esc(x.ticker)+'</span>';
 if(!key.includes('.')){
  const cls=key==='yieldMove'?'rate':key==='treasury'?'bond':x.spread===0?'':x.spread>0?'credit':'narrower';
  return '<b class="'+cls+'">'+moveLabel(x[key])+'</b>';
 }
 const [part,attr]=key.split('.'),row=x[part];
 if(attr==='pricing')return '<button class="pairDate" data-terms="'+lookups.get(row)+'" title="'+esc(dealTitle(row))+'">'+date(row.pricing)+'</button>';
 if(attr==='url')return linkToFiling(row);
 return renderField(row,attr,false);
}
function renderComparison(){
 const cols=Object.keys(label);
 $('pairedHead').innerHTML='<tr>'+cols.map(k=>{
  const active=k===field,sortState=active?' aria-sort="'+(direction===1?'ascending':'descending')+'"':'';
  return '<th scope="col"'+sortState+'>'+(k.endsWith('.url')?label[k]:'<button data-field="'+k+'">'+label[k]+(active?(direction===1?' ↑':' ↓'):'')+'</button>')+'</th>';
 }).join('')+'</tr>';
 displayed=pairs.filter(x=>filter==='all'||filter===x.move).sort((x,y)=>{
  const a=getField(x,field),b=getField(y,field);
  return direction*(a>b?1:a<b?-1:0)||x.ticker.localeCompare(y.ticker);
 });
 $('pairedBody').innerHTML=displayed.map(x=>'<tr title="'+esc(x.a.company)+'">'+cols.map(k=>'<td>'+renderPair(x,k)+'</td>').join('')+'</tr>').join('');
 $('pairedTable').parentNode.scrollTop=0;
 put('pairedDeals','View '+(2*displayed.length)+' deals ↓');
 put('pairedCsv','Export '+displayed.length+(displayed.length===1?' pair ↓':' pairs ↓'));
}
$('pairedHead').onclick=e=>{
 const target=e.target.closest('button'); if(!target)return;
 const next=target.dataset.field;
 direction=field===next?-direction:next==='ticker'?1:-1;field=next;renderComparison();
};
$('pairedBody').onclick=e=>{
 const btn=e.target.closest('[data-terms]');
 if(btn)openTerms(rows[+btn.dataset.terms]);
};
const chips=document.querySelectorAll('[data-shift]');
for(const chip of chips)chip.onclick=()=>{
 filter=chip.dataset.shift;
 for(const b of chips){b.classList.toggle('sel',b===chip);b.setAttribute('aria-pressed',String(b===chip))}
 renderComparison();
};
$('pairedDeals').onclick=()=>activeSet(displayed.flatMap(x=>[x.a,x.b]),'2021 and 2026 · 10-year matched tickers · '+(filter==='all'?'all spreads':filter+' spreads'));
$('pairedCsv').onclick=()=>{
 const result=displayed.map(x=>{
  const data={ticker:x.ticker,company:x.a.company,issue_yield_change_bp:x.yieldMove,treasury_change_bp:x.treasury,spread_change_bp:x.spread,spread_direction:x.move};
  const fields={issuer:'legal_issuer',pricing:'pricing_date',settlement:'settlement_date',maturity:'maturity_date',tenor:'original_tenor_years',size:'face_usd',coupon:'coupon_pct',price:'price_per_100',issueYield:'issue_yield_pct',baseYield:'treasury_pct',spread:'spread_bp',cusip:'cusip',isin:'isin',caveat:'terms',filing:'filing_date',url:'sec_filing'};
  for(const [key,col] of [['issueYield','issue_yield'],['spread','spread'],['baseYield','treasury']])data[col+'_relative_change_pct']=x.a[key]===0?null:clean(100*(x.b[key]/x.a[key]-1));
  for(const year of [x.a,x.b])for(const [key,caption] of Object.entries(fields))data[caption+'_'+year.year]=year[key];
  return data;
 });
 downloadRows(result,'Matched-10Y-USD-2021-2026-'+filter+'.csv');
};
renderComparison();

const buttons=Array.from(document.querySelectorAll('[data-scan]'));
let activeIndex=0,activeName=buttons[0].dataset.scan;
const scheduleName='nvda-2026-06-15';
function positionSheet(image,key){
 const pane=image.parentNode,scale=image.clientWidth/image.naturalWidth;
 if(!scale||!Number.isFinite(scale))return;
 const [,left,top]=scans[key];
 pane.scrollLeft=Math.max(0,left*scale-pane.clientWidth/2);
 pane.scrollTop=Math.max(0,top*scale-pane.clientHeight/2);
}
function setCapture(img,key){
 const row=rows[scans[key][0]];
 img.alt=row.company+' · '+date(row.pricing)+' · original SEC pricing sheet with '+(key==='nvda'?'seven spreads highlighted':bp(row.spread)+' bp and pricing terms highlighted');
 img.onload=()=>positionSheet(img,key);
 img.src=key+'-full.webp';
}
function showSheet(index,schedule=false,focus=false){
 activeIndex=index;
 const button=buttons[index],key=button.dataset.scan;
 for(const other of buttons){
  other.setAttribute('aria-pressed',String(other===button));
  other.parentNode.classList.toggle('activeScan',other===button);
 }
 activeName=schedule?'nvda':key;
 const x=rows[scans[key][0]],list=$('scanList'),entry=button.parentNode;
 const y=entry.offsetTop-list.scrollTop;
 if(y<0||y+entry.offsetHeight>list.clientHeight)list.scrollTop=entry.offsetTop-list.clientHeight/2+entry.offsetHeight/2;
 put('sheetCount',(index+1)+' / '+buttons.length);
 put('scanHeading',x.ticker+' · '+date(x.pricing)+' · '+(schedule?'All maturities':'Due '+x.maturity.slice(0,4)));
 $('sheetSchedule').hidden=key!==scheduleName;
 put('sheetSchedule',schedule?'10-year issue':'All maturities');
 $('secOriginal').href=x.url;
 const gist=schedule?'The seven spreads range from +20 bp for 2028 to +65 bp for 2056.':yieldCell(x.baseYield,'treasury')+' UST + '+spreadCell(x.spread).replace('>+', '>')+' bp = '+yieldCell(x.issueYield)+' issue yield';
 $('gallery-find').innerHTML=gist+(key==='cat'?'<span class="hint">The +50 bp call term applies to early redemption.</span>':'');
 setCapture($('scanImage'),activeName);
 if(focus&&matchMedia('(max-width: 840px)').matches)$('gallery').scrollIntoView({block:'start'});
}
buttons.forEach((button,i)=>{
 const x=rows[scans[button.dataset.scan][0]];
 const amount=button.querySelector('strong');amount.className='spreadText '+heatBand(x.spread);
 button.onclick=()=>showSheet(i,false,true);
});
$('sheetNext').onclick=()=>showSheet((activeIndex+1)%buttons.length);
$('sheetPrev').onclick=()=>showSheet((activeIndex+buttons.length-1)%buttons.length);
$('sheetSchedule').onclick=()=>showSheet(activeIndex,activeName!=='nvda');
$('sheetTop').onclick=()=>{$('scanViewport').scrollTo(0,0)};
$('sheetMark').onclick=()=>positionSheet($('scanImage'),activeName);
$('sheetExpand').onclick=()=>{
 $('fullImage').href=activeName+'-full.webp';put('readerName',$('scanHeading').innerText);
 $('reader').showModal();
 setCapture($('pageImage'),activeName);
};
showSheet(0);
// Leave source links visible even when no captured page is available.
function attachCapture(){
 const source=$('detailBody').querySelector('p a[href]');
 if(!source)return;
 const index=buttons.findIndex(button=>rows[scans[button.dataset.scan][0]].url===source.href);
 const p=document.createElement('p');p.className='hint';
 if(index<0)p.textContent='Screenshot unavailable. Open the source above for the original terms.';
 else{
  const btn=document.createElement('button');
  btn.className='expand';btn.textContent='View full pricing sheet ↗';
  btn.onclick=()=>{$('detail').close();showSheet(index);$('gallery').scrollIntoView({block:'start'})};
  p.append(btn);
  p.append('  Highlights identify the featured tranche in this filing.');
 }
 $('detailBody').append(p);
}
$('detail').addEventListener('termsready',attachCapture);
})();
