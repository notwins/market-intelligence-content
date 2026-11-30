(() => {
  'use strict';
  const data = JSON.parse(document.getElementById('report-data').textContent);
  const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function exactMillions(value) {
    const v=BigInt(String(value)), neg=v<0n, a=neg?-v:v;
    const whole=(a/1000000n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,',');
    const fraction=(a%1000000n).toString().padStart(6,'0').replace(/0+$/,'');
    return (neg?'−':'')+whole+(fraction?'.'+fraction:'');
  }
  function drawHistory() {
    const field=document.getElementById('history-metric').value;
    const measure=field==='revenue'?'Revenue':'Operating profit / loss';
    const target=document.getElementById('history-charts');
    const companies=data.history.companies||[];
    if(!companies.length){target.textContent='Historical data is unavailable in this edition.';return;}
    target.innerHTML=companies.map(company=>{
      const points=company.points, vals=points.map(x=>x[field]);
      const max=Math.max(0,...vals), min=Math.min(0,...vals), range=max-min||1;
      const px=i=>42+i*(416/(points.length-1));
      const py=v=>25+(max-v)/range*150;
      const zero=py(0);let path='',circles='',breaks='';
      points.forEach((p,i)=>{
        path+=(i===0||p.break_before?'M':'L')+px(i)+','+py(p[field])+' ';
        if(p.break_before){const x=(px(i-1)+px(i))/2;breaks+='<line x1="'+x+'" x2="'+x+'" y1="20" y2="185" stroke="var(--secondaryInk)" stroke-dasharray="3 5"/><text x="'+x+'" y="215" text-anchor="middle">↕</text>';}
        circles+='<circle cx="'+px(i)+'" cy="'+py(p[field])+'" r="5.5" fill="var(--card)" stroke="var(--chartRecommended)" stroke-width="3"><title>'+esc(p.label)+' · '+p.end+': '+exactMillions(p[field])+' USDm'+(p.break_note?' · '+esc(p.break_note):'')+'</title></circle>';
      });
      const first=points[0],last=points[points.length-1];
      const note=points.some(p=>p.break_before)?'Dashed marker / line break = reporting or business-scope change.':'No flagged perimeter break; business mix still changes.';
      return '<div class="history-plot"><h4>'+esc(company.name)+' · '+esc(company.ticker)+'</h4><div class="history-values"><span>'+esc(first.label)+'<strong>'+exactMillions(first[field])+'</strong></span><span>'+esc(last.label)+'<strong>'+exactMillions(last[field])+'</strong></span></div><svg viewBox="0 0 500 230" role="img" aria-label="'+esc(company.name)+' '+measure+', '+esc(first.label)+' to '+esc(last.label)+'. Exact values and filing sources are in the table below."><line x1="35" x2="465" y1="'+zero+'" y2="'+zero+'" stroke="var(--secondaryInk)" stroke-width="1.5"/><text x="18" y="'+(zero+7)+'" text-anchor="middle">0</text>'+breaks+'<path d="'+path+'" fill="none" stroke="var(--chartRecommended)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'+circles+'<text x="42" y="215">'+esc(first.label.replace('FY ',''))+'</text><text x="458" y="215" text-anchor="end">'+esc(last.label.replace('FY ',''))+'</text></svg><p>'+note+'</p><p>Own scale · '+measure+' · USD millions<br>'+first.end+' to '+last.end+'</p></div>';
    }).join('');
    document.getElementById('history-status').textContent=measure+': '+companies.reduce((n,c)=>n+c.points.length,0)+' reported annual observations. Each company uses its own scale. Open the source table below for every exact value and filing.';
  }
  document.getElementById('history-metric').addEventListener('change',drawHistory);
  drawHistory();
  function decimalValue(text) {
    const raw=text.trim();
    if(!/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(raw))return null;
    const clean=raw.replace(/,/g,'');
    const [whole,frac='']=clean.split('.');
    if(clean.replace(/[-.]/g,'').length>24||frac.length>12)return null;
    const negative=whole.startsWith('-'), numerator=BigInt(whole.replace('-','')+frac)*(negative?-1n:1n);
    return {numerator,denominator:10n**BigInt(frac.length),label:clean};
  }
  const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b){const r=a%b;a=b;b=r;}return a;};
  function fraction(n,d) {
    if(d<0n){n=-n;d=-d;}
    const divisor=gcd(n,d);n/=divisor;d/=divisor;
    return d===1n?n.toString():n.toString()+' / '+d.toString();
  }
  function updateValuation(ticker) {
    const a=document.getElementById('mc-'+ticker),b=document.getElementById('fcf-'+ticker);
    const out=document.getElementById('valuation-'+ticker);
    if(!a.value.trim()||!b.value.trim()){out.textContent='Awaiting both inputs.';return;}
    const mc=decimalValue(a.value),fcf=decimalValue(b.value);
    if(!mc||!fcf){out.textContent='Use plain decimal numbers, with optional thousands commas. Maximum 24 digits and 12 decimal places.';return;}
    if(mc.numerator<=0n){out.textContent='Market capitalisation must be greater than zero.';return;}
    const n=fcf.numerator*mc.denominator,d=fcf.denominator*mc.numerator;
    const yieldText=fraction(n*100n,d);
    const multiple=fcf.numerator>0n?'Market value / annual FCF: '+fraction(d,n)+' times.':'A positive FCF multiple is not meaningful when estimated FCF is zero or negative.';
    out.textContent='Exact estimated cash-flow yield: ('+yieldText+')%. '+multiple;
  }
  data.annual.forEach(x=>['mc-','fcf-'].forEach(prefix=>document.getElementById(prefix+x.ticker).addEventListener('input',()=>updateValuation(x.ticker))));
  let printOpen=[];
  window.addEventListener('beforeprint',()=>{printOpen=[...document.querySelectorAll('.g7-report details')].filter(x=>!x.open);printOpen.forEach(x=>x.open=true);});
  window.addEventListener('afterprint',()=>{printOpen.forEach(x=>x.open=false);printOpen=[];});
})();
