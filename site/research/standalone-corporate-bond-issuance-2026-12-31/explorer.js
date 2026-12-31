const $=id=>document.getElementById(id), esc=v=>String(v??'—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'), num=(x,p=0)=>x==null?'—':x.toLocaleString('en-US',{maximumFractionDigits:p}), pc=x=>x==null?'—':num(x,4)+'%', bp=x=>x==null?'—':(x>0?'+':'')+num(x,2),date=x=>x?new Date(x+'T00:00:00Z').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}):'—',put=(id,t)=>$(id).textContent=t,val=id=>$(id).value;
const aliases=Object.fromEntries(roster.map(r=>[r.ticker,r.alias]));
const queries=rows.map(x=>[x.company,x.ticker,aliases[x.ticker],x.cusip,x.isin,x.issuer].join(' ').toLowerCase());
const lookups=new Map(rows.map((v,i)=>[v,i]));
let limitedRows=null, group=0, sort='date',dir=-1, page=0, data=[], size=40;
const basis=x=>x.basis==='Reported'?0:x.basis==='Unavailable'?2:1,yrList=Array.from({length:30},(_,i)=>1997+i);
function options(id,arr){for(let v of arr)$(id).add(new Option(v,v))}
options('ccy',[...new Set(rows.map(r=>r.currency))].sort());options('structure',[...new Set(rows.map(r=>r.structure))].sort());options('yr',yrList.slice().reverse());
function band(t){return t<2.95?'a':t<6.95?'b':t<14.95?'c':t<24.95?'d':'e'}
const archiveTickers=new Set(rows.map(x=>x.ticker.toLowerCase()));
function eligibleForChart(x,m){
 if(!m)return true;
 if(x.currency!=='USD'||x.structure!=='Fixed'||x[m]==null)return false;
 return m==='issueYield'?x.yieldBasis==='Reported':x.basis==='Reported'&&x.benchmark==='US Treasury';
}
function render(){
 let s=val('query').trim().toLowerCase(),cc=val('ccy'),ten=val('ten'),st=val('structure'),b=val('basis'),yr=val('yr');
 let reference=val('benchmarkFilter'),measure=val('measure'),exact=archiveTickers.has(s);
 $('searchStatus').hidden=!exact;
 put('searchStatus',exact?'Exact ticker · '+s.toUpperCase():'');
 let inc=x=>group===0||group===1&&x.spRank||group===2&&x.spRank&&x.spRank<=50||group===3&&x.miRank;
 let a=rows.filter((x,i)=>(!limitedRows||limitedRows.has(x))&&inc(x)&&(!reference||(reference==='missing'?!x.benchmark:x.benchmark===reference))&&(!s||(exact?x.ticker.toLowerCase()===s:queries[i].includes(s)))&&(!cc||cc===x.currency)&&(!ten||band(x.tenor)===ten)&&(!st||x.structure===st)&&(!b||(b==='other'?basis(x)===1:x.basis===b)));
 a=a.filter(x=>eligibleForChart(x,measure));data=a.filter(x=>!yr||x.year===+yr);page=0;let n=data.length, usd=data.filter(x=>x.currency==='USD'&&x.size), amt=usd.reduce((k,x)=>k+x.size,0),u=amt>=1e12?1e12:amt>=1e9?1e9:1e6;
 $('stats').innerHTML=[['Companies',num(new Set(data.map(x=>x.ticker)).size)],['Tranches',num(n)],['Quoted spreads',num(data.filter(x=>!basis(x)).length),'#92400e'],['Derived spreads',num(data.filter(x=>basis(x)===1).length)],['Missing spreads',num(data.filter(x=>basis(x)===2).length)],['Known USD face',amt?'$'+num(amt/u,2)+(u===1e12?'T':u===1e9?'B':'M'):'—','#166534']].map(([k,v,c])=>'<div><small>'+k+'</small><b style="color:'+(c||'inherit')+'">'+v+'</b></div>').join('');
 let c=yrList.map(()=>[0,0,0]);for(let x of a)c[x.year-1997][basis(x)]++;
 let max=Math.max(1,...c.map(v=>v[0]+v[1]+v[2])), msgs=[];
 let hint='Select a bar to filter a year. Counts reflect recovered filings. Coverage is thinner before 2006.';
 $('bars').innerHTML=c.map((q,i)=>{let y=yrList[i],total=q[0]+q[1]+q[2];let msg=y+' · '+num(total)+' tranches · '+q[0]+' reported · '+q[1]+' derived · '+q[2]+' missing';msgs.push(msg);return '<button class="year '+(+yr===y?'sel':'')+'" title="'+msg+'" aria-label="'+msg+'" data-year="'+y+'">'+[2,1,0].map(j=>'<i style="height:'+(q[j]?Math.max(1,72*q[j]/max):0)+'%;background:'+['#335c70','#b8803c','#d3dcdf'][j]+'"></i>').join('')+'<span>'+y+'</span></button>'}).join('');
 $('legend').hidden=!!measure;$('legend').style.display=measure?'none':'flex';put('chartNote','');
 if(measure){
 let ys=measure==='issueYield',z=yrList.map(()=>[]),unit=ys?'%':' bp',attr=ys?'yieldBasis':'basis';
 for(let x of a)z[x.year-1997].push(x[measure]);
 let med=z.map(v=>{v.sort((a,b)=>a-b);let n=v.length;return n?(v[(n-1)>>1]+v[n>>1])/2:null}), peak=Math.max(0,...med);
 let label=v=>num(v,ys?3:2)+unit;
 put('chartNote','USD fixed-rate tranches with quoted '+(ys?'yields':'US Treasury spreads')+' only. Changing this measure also filters the table, missing-data summary and CSV. Return to Tranche count for all records.');
 hint=peak?'Scale 0 to '+label(peak)+' · Select a year for the median and sample size. A blank year has no qualifying observations.':'No qualifying observations. Try a different currency or structure filter.';
 for(let [i,bar]of [...$('bars').children].entries()){let v=med[i];msgs[i]=yrList[i]+' · '+(v==null?'No qualifying observations':label(v)+' median · '+z[i].length+' qualifying tranches');bar.title=msgs[i];bar.setAttribute('aria-label',msgs[i]);bar.innerHTML=(v==null?'':'<em class="'+(ys?'yieldText '+level(v):'spreadText '+heatBand(v))+'">'+num(v,ys?2:1)+'</em><i class="'+heatBand(v)+'" style="height:'+Math.max(1,61*v/(peak||1))+'%;background:'+(ys?'#315c99':'var(--bar)')+'"></i>')+'<span>'+yrList[i]+'</span>'}
 }
 let restore=()=>put('readout',yr?msgs[+yr-1997]+' · Select the same year to clear.':hint);restore();
 for(let bar of $('bars').children){let y=bar.dataset.year;bar.onmouseenter=bar.onfocus=()=>put('readout',msgs[y-1997]);bar.onmouseleave=bar.onblur=restore;bar.onclick=()=>{$('yr').value=yr===y?'':y;render()}}
 $('export').disabled=!n;put('empty','No matching tranches in the recovered records. Clear filters or try a different company.');$('empty').hidden=!!n;sortNow()
}
function sortNow(){
 const get=x=>sort==='date'?x.pricing||x.settlement:x[sort];
 data.sort((a,b)=>{let v=get(a),w=get(b);return(v==null)-(w==null)||(v!=null&&w!=null?dir*(v>w?1:v<w?-1:0):0)||a.ticker.localeCompare(b.ticker)||a.maturity.localeCompare(b.maturity)});
 $('head').innerHTML=headerCells(archiveFields(),true);
 for(let x of $('head').querySelectorAll('button'))x.onclick=()=>{dir=x.dataset.key===sort?-dir:x.dataset.key==='ticker'?1:-1;sort=x.dataset.key;page=0;sortNow()};draw()
}
function draw(){
 const start=page*size, end=Math.min(start+size,data.length);$('prev').disabled=page===0;$('next').disabled=end>=data.length;put('page',(data.length?num(start+1)+'–'+num(end)+' of ':'')+num(data.length)+' tranches');
 $('body').innerHTML=renderRecords(data.slice(start,end),archiveFields(),fullPrecision);
 document.querySelector('.tbl').scrollTop=0;
}
$('body').onclick=e=>onRecord(e);
function openTerms(x){
 $('detail').dataset.tranche=String(lookups.get(x));
 put('tag',x.ticker+' · '+x.structure.toUpperCase());let pairs=[['Pricing date',date(x.pricing)],['Issue / settlement',date(x.settlement)],['Maturity',date(x.maturity)],['Original tenor',num(x.tenor,2)+' years'],['Face amount',x.currency+' '+num(x.size)],['Offer price per 100',num(x.price,5)],['Coupon',pc(x.coupon)],['Issue yield',pc(x.issueYield)],['Benchmark',x.benchmark],['Benchmark yield',pc(x.baseYield)],['Issue spread',x.spread==null?'—':bp(x.spread)+' bp'],['Spread basis',x.basis],['Yield basis',x.yieldBasis],['Benchmark basis',x.benchmarkBasis],['ISIN',x.isin],['CUSIP',x.cusip],['SPY rank',x.spRank],['Market Intel order',x.miRank],['Filing date',date(x.filing)],['Source',x.source]];
 $('detailBody').innerHTML='<h2>'+esc(x.company)+'</h2><small>Issuer · '+esc(x.issuer)+'</small>'+showEquation(x)+'<dl>'+pairs.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl><p class="terms">'+esc(x.caveat)+'</p><p>'+[x.url,x.url2,x.url3].map((u,i)=>u?'<a target="_blank" rel="noopener noreferrer" href="'+esc(u)+'">'+esc(i===0?x.source:u.includes('treasury.gov')?'Treasury curve':'Supporting source')+' ↗</a> &nbsp; ':'').join('')+'</p><small>Check the terms for this specific series in the source document.</small>';$('detail').showModal();$('detail').dispatchEvent(new Event('termsready'));$('detail').scrollTop=0};
$('close').onclick=()=>$('detail').close();$('next').onclick=()=>{page++;draw()};$('prev').onclick=()=>{page--;draw()};
function switchGroup(n){group=n;[...$('nav').children].forEach((x,i)=>x.classList.toggle('sel',i===n));render()}
;[...$('nav').children].forEach((x,i)=>x.onclick=()=>switchGroup(i));
document.querySelectorAll('#archive select').forEach(x=>x.onchange=render);$('query').oninput=render;
$('query').onkeydown=e=>{if(e.key==='Escape'){$('query').value='';render()}};

$('reset').onclick=()=>{limitedRows=null;$('subsetNotice').hidden=true;setArchiveColumns(false);setPrecision(false);document.querySelectorAll('#archive select,#archive input').forEach(x=>x.value='');sort='date';dir=-1;switchGroup(0);alignExpandedTable('archiveTable',false)};
function downloadRows(data,filename){let cols=Object.keys(data[0]||rows[0]);let names={tenor:'original_tenor_years',size:'face_amount_local',coupon:'coupon_pct',issueYield:'issue_yield_pct',baseYield:'benchmark_yield_pct',spread:'spread_bp',price:'price_per_100',spRank:'SPY_rank',miRank:'MI_order'};
let quote=v=>{let s=String(v??'');if(typeof v==='string'&&/^\s*[=+\-@]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
let csv=[cols.map(k=>names[k]||k).join(','),...data.map(x=>cols.map(k=>quote(x[k])).join(','))].join('\r\n');
let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};

$('clearSubset').onclick=()=>$('reset').click();

$('export').onclick=()=>downloadRows(data,'Issuance-'+data.length+'-tranches.csv');
