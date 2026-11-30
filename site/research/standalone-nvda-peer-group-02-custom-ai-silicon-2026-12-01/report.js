/* Frozen research. Only an explicit price-refresh action uses the network. */
(() => {
  'use strict';
  const d = window.GROUP02_DATA;
  if (!d) return;
  const ids = ['NVDA', 'AVGO', 'MRVL', 'GOOGL'];
  const $ = id => document.getElementById(id);
  const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const gcd = (a,b) => { a=a<0n?-a:a; b=b<0n?-b:b; while(b){[a,b]=[b,a%b];} return a || 1n; };
  const rational = (n, den=1n) => { if(den===0n)throw Error('Zero denominator'); if(den<0n){n=-n;den=-den;} const g=gcd(n,den);return {n:n/g,d:den/g}; };
  const parse = value => {
    const s=String(value).trim();
    if (!/^-?\d+(?:\.\d+)?$/.test(s) || s.length>60) throw Error('Enter a positive decimal price');
    const [whole,part='']=s.split('.'), sign=s.startsWith('-')?-1n:1n;
    return rational(BigInt(whole.replace('-','')+part)*sign,10n**BigInt(part.length));
  };
  const mul=(a,b)=>rational(a.n*b.n,a.d*b.d);
  const div=(a,b)=>rational(a.n*b.d,a.d*b.n);
  const add=(a,b)=>rational(a.n*b.d+b.n*a.d,a.d*b.d);
  const minus=(a,b)=>rational(a.n*b.d-b.n*a.d,a.d*b.d);
  const decimal = r => {
    let den=r.d,twos=0,fives=0;
    while(den%2n===0n){den/=2n;twos++;} while(den%5n===0n){den/=5n;fives++;}
    if(den!==1n)return `${r.n.toLocaleString('en-US')} ÷ ${r.d.toLocaleString('en-US')}`;
    const places=Math.max(twos,fives),scaled=r.n*2n**BigInt(places-twos)*5n**BigInt(places-fives);
    const neg=scaled<0n,abs=neg?-scaled:scaled,raw=abs.toString().padStart(places+1,'0');
    const a=places?raw.slice(0,-places):raw,b=places?raw.slice(-places).replace(/0+$/,''):'';
    return (neg?'−':'')+BigInt(a).toLocaleString('en-US')+(b?'.'+b:'');
  };
  const number=r=>Number(r.n)/Number(r.d);
  const bn=v=>decimal(div(parse(v),parse('1000000000')));
  const fmt=v=>v==null?'Not in selected archive':decimal(parse(v));
  const frac=(a,b)=>`<span class="exact-fraction">${escape(a)} ÷ ${escape(b)}</span>`;
  const table=(headers,rows)=>'<div class="table-scroll" role="region" tabindex="0" aria-label="Exact scenario values"><table><thead><tr>'+headers.map(x=>'<th scope="col">'+escape(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>`<${i?'td':'th scope="row"'}>${v}</${i?'td':'th'}>`).join('')+'</tr>').join('')+'</tbody></table></div>';
  const status=$('price-status');
  let quotes=Object.fromEntries(ids.map(t=>[t,{...d.prices[t]}]));
  function recalc() {
    const v={};let anyInvalid=false;
    for(const t of ids){
      const input=$('price-'+t),f=d.issuers[t].ttm,q=d.issuers[t].quarterly[0];
      try{
        const p=parse(input.value);if(p.n<=0n)throw Error('Price must be above zero');
        input.setCustomValidity('');input.removeAttribute('aria-invalid');
        const shares=parse(d.shares[t].count),cap=mul(p,shares),capbn=div(cap,parse('1000000000'));
        const ratio=div(cap,parse(f.fcf));
        v[t]={p,cap,capbn,ratio,f,q};
        $('scenario-'+t).textContent='P/FCF = ('+decimal(p)+' × '+bn(d.shares[t].count)+') ÷ '+bn(f.fcf)+' times';
      }catch(err){input.setCustomValidity(err.message);input.setAttribute('aria-invalid','true');$('scenario-'+t).textContent='Enter a valid price above zero.';anyInvalid=true;}
    }
    const max=Math.max(...Object.values(v).map(x=>number(x.ratio)),1);
    $('valuation-bars').innerHTML=ids.map(t=>{
      const x=v[t];if(!x)return '<p>'+t+': price unavailable.</p>';
      return `<div class="bar-row"><div class="bar-label"><strong>${t} · P/FCF</strong><span class="amount exact-fraction">(${escape(decimal(x.p))} × ${bn(d.shares[t].count)}) ÷ ${bn(x.f.fcf)} times</span></div><div class="track"><span class="fill" style="width:${number(x.ratio)/max*100}%"></span></div><p class="bar-sub">Price × reported common shares in billions ÷ trailing cash FCF in billions.</p></div>`;
    }).join('');
    const row=(label,fn)=>[label,...ids.map(t=>v[t]?fn(v[t],t):'Invalid price')];
    const multiple=(x,key)=>x.f[key]>0?frac(decimal(x.capbn),bn(x.f[key]))+' times':'Not meaningful';
    const rows=[
      row('Common-equity proxy · USDbn',x=>decimal(x.capbn)),
      row('P/FCF · exact multiple',x=>multiple(x,'fcf')),
      row('P/E proxy · exact multiple',x=>multiple(x,'net')),
      row('P/S · exact multiple',x=>multiple(x,'rev')),
      row('P/B proxy · total book equity',x=>frac(decimal(x.capbn),bn(x.q.eq))+' times'),
      row('Borrowing-adjusted value · USDbn',x=>decimal(div(minus(add(x.cap,parse(x.q.debt)),parse(x.q.cash)),parse('1000000000')))),
      row('Borrowing-adjusted value / sales',x=>frac(decimal(div(minus(add(x.cap,parse(x.q.debt)),parse(x.q.cash)),parse('1000000000'))),bn(x.f.rev))+' times'),
      row('Earnings yield · exact expression',x=>frac(bn(x.f.net),decimal(x.capbn))+' × 100%'),
      row('Cash FCF yield · exact expression',x=>frac(bn(x.f.fcf),decimal(x.capbn))+' × 100%'),
      row('Cash-dividend yield · exact expression',x=>x.f.div==null?'Not in selected archive':frac(bn(x.f.div),decimal(x.capbn))+' × 100%')
    ];
    let result=table(['Scenario output',...ids],rows);
    result+='<h3>What NVDA price matches a peer’s multiple?</h3><p>This is arithmetic parity with the other inputs fixed, not fair value. Expressions preserve the source precision.</p>';
    const parity=['net','fcf','rev'].map((k,i)=>[["P/E proxy","P/FCF","P/S"][i],...ids.slice(1).map(t=>{
      if(!v[t])return 'Invalid price';
      return `<span class="exact-fraction">(${escape(decimal(v[t].p))} × ${bn(d.shares[t].count)} ÷ ${bn(v[t].f[k])}) × ${bn(d.issuers.NVDA.ttm[k])} ÷ ${bn(d.shares.NVDA.count)} USD</span>`;
    })]);
    result+=table(['Matched multiple',...ids.slice(1)],parity);
    $('valuation-detail').innerHTML=result;
    if(anyInvalid)status.textContent='One or more prices are invalid. Enter a positive decimal price; affected outputs are withheld.';
    return !anyInvalid;
  }
  function setQuotes(next,origin){
    quotes=next;
    for(const t of ids){const q=quotes[t];$('price-'+t).value=String(q.close);$('quote-'+t).textContent=`${origin} close ${q.date} · ${q.status || 'source snapshot'} · provider decimals retained`;}
    recalc();
  }
  ids.forEach(t=>$('price-'+t).addEventListener('input',()=>{if(!recalc())return;status.textContent='Hypothetical scenario changed. Share counts and financials remain fixed at the stated source dates.';}));
  $('reset-prices').addEventListener('click',()=>{setQuotes(Object.fromEntries(ids.map(t=>[t,{...d.prices[t]}])),'Report');status.textContent='Reset to report closing prices dated 27 November 2026. These are daily closes, not intraday prices.';});
  $('refresh-prices').addEventListener('click',async()=>{
    const button=$('refresh-prices');button.disabled=true;status.textContent='Checking the published daily-close file…';
    const root='https://raw.githubusercontent.com/notwins/market-intelligence-hub/market-prices/';
    try{
      const get=async u=>{const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw Error('Source unavailable');return r.json();};
      const m=await get(root+'manifest.json');
      if(!m.latest?.path || !/^[A-Za-z0-9_./-]+\.json$/.test(m.latest.path) || m.latest.path.includes('..'))throw Error('Invalid feed path');
      const feed=await get(root+m.latest.path);const next={};
      for(const t of ids){const q=feed.quotes?.[t.toLowerCase()];if(!q || !(q.close>0) || !/^\d{4}-\d{2}-\d{2}$/.test(q.date))throw Error('Incomplete quote set');next[t]={...q};}
      setQuotes(next,'Latest available');
      const age=Math.max(...ids.map(t=>Math.floor((Date.now()-Date.parse(next[t].date+'T21:00:00Z'))/864e5)));
      const oldest=ids.map(t=>next[t].date).sort()[0];
      status.textContent=`Loaded daily-close feed generated ${feed.generated_at}. Financials and dated share counts remain unchanged. Oldest closing date: ${oldest}.${age>4?' Check the date before relying on it.':''} This is not intraday data.`;
    }catch(err){status.textContent='The latest price feed could not be loaded. Existing prices and scenarios have been kept; the frozen report remains available.';}
    finally{button.disabled=false;}
  });
  const rawIds=['raw-company','raw-frequency','raw-statement'];
  function raw(rebuild){
    const t=$('raw-company').value,f=$('raw-frequency').value,s=$('raw-statement').value;
    const series=d.issuers[t].raw[f][s];
    if(rebuild)$('raw-period').innerHTML=series.map((r,i)=>`<option value="${i}">${escape(r.label)} · ${r.end}</option>`).join('');
    const r=series[Number($('raw-period').value)||0];
    if(!r){$('raw-output').textContent='No source period available.';return;}
    $('raw-output').innerHTML=`<p>${escape(r.form)} · ended ${r.end} · filed ${escape(r.filed || 'not recorded')} · ${escape(r.basis || 'as archived')}</p><p><a href="${escape(r.url)}">Original filing or issuer release</a></p>`+table(['Section','Exact source line','Amount','Unit'],r.rows.map(x=>[escape(x[0]),escape(x[1]),fmt(x[2]),escape(x[3])]));
  }
  rawIds.forEach(id=>$(id).addEventListener('change',()=>raw(true)));$('raw-period').addEventListener('change',()=>raw(false));
  $('download-data').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(d,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='group02-frozen-data-2026-12-01.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});
  recalc();raw(true);
})();
