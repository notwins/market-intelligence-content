'use strict';
(() => {
  const toggle=$('focusToggle'), shade=$('miShade'),bar=$('focusBar'),sim=$('simulate');
  const key='mi.borrowing.greyscale.v1',doc=document.documentElement;
  const chapters=[
    ['annual','annual','Timeline','Choose a year to see the bonds behind the median.'],
    ['comparison','deals','Companies','Select a bar for the original pricing terms.'],
    ['issuers','deals','Credit spread','Read the premium over Treasuries in basis points.'],
    ['stack','deals','Yield breakdown','Select a bar to check the Treasury yield and spread.'],
    ['deals','deals','Company pricing','Select a ticker or simulate the displayed issues.'],
    ['curve','curve','Maturities','Change the two terms to compare the same sale.'],
    ['matched','matched','Matched companies','Filter by spread change. Simulate the 2026 bonds.'],
    ['evidence','evidence','Issuer history','Select an extract to open the original pricing sheet.'],
    ['gallery','gallery','SEC pricing sheet','Select a date, then choose Highlights to find the terms.'],
    ['archive','archive','Issuance records','Filter by company, tenor or currency.'],
    ['coverage','coverage','Data coverage','Choose a missing field and inspect a count.'],
    ['measure','archive','Pricing year','Choose a measure and select a year to filter the table.'],
    ['expandArchive','archive','Tranche details','Select a ticker to see or simulate its terms.']
  ];
  let enabled=false,frame=0,marked=[],recent=null,readingTop=0;
  function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
  function mode(on){
    enabled=on;
    toggle.setAttribute('aria-pressed',String(on));
    $('focusState').textContent=on?'On':'Off';
    document.body.classList.toggle('miFocus',on);
    shade.hidden=!on;
    if(!on){for(const item of marked)item.removeAttribute('data-spot');marked=[]}
    schedule()
  }
  toggle.onclick=()=>{
    mode(!enabled);
    try{localStorage.setItem(key,enabled?'on':'off')}catch{}
  };
  function bounds(el){
    if(!el)return null;
    const r=el.getBoundingClientRect();
    if(!r.width||!r.height||r.right<0||r.left>innerWidth||r.bottom<readingTop||r.top>innerHeight)return null;
    let l=Math.max(0,r.left),t=Math.max(readingTop,r.top),right=Math.min(innerWidth,r.right),b=Math.min(innerHeight,r.bottom);
    const clip=el.parentElement?.closest('.gridFrame,.scroll,#scanList,.sheetview,.tbl');
    if(clip){
      const cr=clip.getBoundingClientRect();
      l=Math.max(l,cr.left);right=Math.min(right,cr.right);
      b=Math.min(b,cr.bottom);t=Math.max(t,cr.top);
      if(clip.matches('.gridFrame')&&el.closest('tbody')){
        const head=clip.querySelector('thead th');
        if(head)t=Math.max(t,head.getBoundingClientRect().bottom);
      }
    }
    if(b-t<8||right-l<9||!el.contains(document.elementFromPoint((l+right)/2,(t+b)/2)))return null;
    return {l,t,right,b}
  }
  function nearby(items,aim){
    let found=null,dist=Infinity;
    for(const el of items){
      const r=el.getBoundingClientRect();
      if(!r.height||r.top>innerHeight||r.bottom<readingTop)continue;
      const delta=Math.abs(r.top+r.height*.5-aim);
      if(delta<dist&&bounds(el)){found=el;dist=delta}
    }
    return found;
  }
  function paint(){
    frame=0;
    let top=0;
    for(const n of ['.hub-primary','.research-direct-bar']){
      const nav=document.querySelector(n);if(!nav)continue;
      const nr=nav.getBoundingClientRect();
      if(nr.top<=top+10&&nr.bottom>top&&nr.height<innerHeight/2)top=Math.ceil(nr.bottom);
    }
    if(bar.style.top!==top+'px')bar.style.top=top+'px';
    const br=bar.getBoundingClientRect();
    readingTop=Math.max(top,br.bottom);
    const aim=readingTop+.42*Math.max(0,innerHeight-readingTop-parseFloat(getComputedStyle(doc).getPropertyValue('--hub-primary-bottom')||0));
    let active=chapters[0];
    for(const ch of chapters){
      const el=$(ch[0]),r=el.getBoundingClientRect();
      if(!r.height||r.top>aim)continue;
      if(ch[0]==='stack'&&Math.abs(r.top-$('issuers').getBoundingClientRect().top)<4)continue;
      active=ch;
    }
    if(recent&&recent.isConnected&&bounds(recent)){
      const owner=recent.closest('section[id],#comparison');
      if(owner)active=chapters.find(c=>c[0]===owner.id)||active;
      if(recent.id==='measure'||recent.closest('#bars'))active=chapters.find(c=>c[0]==='measure');
      if(recent.matches('#expandArchive,#precision,#prev,#next')||recent.closest('#archiveTable'))active=chapters.at(-1);
    }
    const rangeRow=nearby(document.querySelectorAll('main table tbody tr'),aim);
    const rowNear=rangeRow && Math.abs(rangeRow.getBoundingClientRect().top-aim)<Math.min(160,innerHeight*.19);
    if(rowNear&&!recent){
      const table=rangeRow.closest('table');
      const owner=table.closest('section[id]');
      const k=table.id==='archiveTable'?'expandArchive':owner?.id;
      active=chapters.find(c=>c[0]===k)||active;
    }
    let [id,source,label,guide]=active;
    if(sim.dataset.key!==source){sim.dataset.key=source;sim.title='Simulate · '+label}
    if($('guideName').textContent!==label)$('guideName').textContent=label;
    if($('guideText').textContent!==guide)$('guideText').textContent=guide;
    if(!enabled)return;
    const spots=[];
    function tag(el,type='figure'){
      if(!el||spots.some(([n])=>n===el||n.contains(el)||el.contains(n))||!bounds(el))return false;
      spots.push([el,type]);return true;
    }
    function pick(selector,type){
      const list=document.querySelectorAll(selector);
      for(const el of list)if(tag(el,type))return true;
      return false
    }
    if(recent&&recent.isConnected&&bounds(recent)&&recent.matches('input,select,button,summary')){
      tag(recent,'press');
      if(recent.closest('#archive .controls'))pick('#stats b,#searchStatus','figure');
      if(recent.closest('#curve'))pick('#curveDelta .rate strong');
      if(recent.closest('#annual'))pick('#focusCard .heroSpread');
    }else if(rowNear){
      const name=rangeRow.closest('table').id, cells=Array.from(rangeRow.cells);
      const order=name==='pairedTable'?[1,2,3]:name==='annualGrid'?[5,8,10]:name==='covTable'?[1,2]:[];
      const wanted=order.length?order.map(i=>cells[i]):Array.from(rangeRow.querySelectorAll('.col-spread,.col-issueYield,.col-baseYield'));
      tag(cells[0],'identity');
      for(const cell of wanted)if(spots.length<4&&cell&&cell.innerText.trim()!=='—')tag(cell);
      for(const cell of cells.slice(1))if(spots.length<3&&cell.innerText.trim()!=='—')tag(cell);
    }else switch(id){
      case 'annual':
        pick('#focusCard .heroSpread')||pick('.ybtn.active .yrval');
        if(bounds($('focusCard'))){tag($('focusCard').querySelector('.yieldText'));tag($('focusCard').querySelector('.ustText'))}
        tag($('annual-find'),'line');
        if(!spots.length)pick('#priceView,#maturity,#focusyear,.annualData summary','press');
        break;
      case 'comparison':pick('#peers,#order','press');pick('#rank .heat');break;
      case 'issuers':case 'stack':{
        const r=nearby(document.querySelectorAll('#rank .rankrow'),aim);
        const twin= r&&document.querySelector('#stackChart button[data-idx="'+r.dataset.idx+'"]');
        if(r){tag(r.querySelector('span:first-child b'),'identity');tag(r.querySelector('.heat'))}
        const col=twin||Array.from(document.querySelectorAll('#stackChart .yieldbar')).find(b=>bounds(b));
        tag(col?.querySelector('.toprate'));tag(col?.querySelector('.under .heat'));
        if(spots.length<3)pick('#issuers-find,#stack-find','line');
        break
      }
      case 'curve':{
        const line=nearby(document.querySelectorAll('#curveLadder button'),aim);
        if(line){tag(line.querySelector('.credit,.heat'));tag(line.querySelector('.rate,.yieldText'))}
        pick('#curveDelta .rate strong,#curveLong','figure');tag($('curve-find'),'line');break
      }
      case 'matched':tag($('meanYield'));tag($('meanSpread'));tag($('meanTreasury'));tag($('matched-find'),'line');break;
      case 'evidence':tag($('evidence-find'),'line');
        for(const el of document.querySelectorAll('.pair:not([hidden]) .equation .rate'))tag(el);
        if(!spots.length)tag(nearby(document.querySelectorAll('.pair:not([hidden]) .shot'),aim),'source');break;
      case 'gallery':tag($('gallery-find'),'line');pick('#sheetMark,#sheetNext,#scanList [aria-pressed="true"]','press');break;
      case 'archive':pick('#query,#ccy,#yr,#clearSubset','press');pick('#stats b,#archive-how','line');break;
      case 'coverage':pick('#covFields [aria-pressed="true"] b,#covFields b');tag($('coverage-find'),'line');pick('#covCaption,#covFieldTitle','press');break;
      case 'measure':tag($('measure'),'press');tag($('readout'),'line');break;
      case 'expandArchive':tag($('precision'),'press');tag($('archive-find'),'line');break;
      default:tag($('deals-find'),'line')
    }
    if(!spots.length){
      const el=nearby(document.querySelectorAll('main .simOpen,main .analysis,main .hint,main summary,main h2,main footer p,#guideName'),aim);
      tag(el,el?.matches('button,summary')?'press':'line')
    }
    const focused=document.activeElement;
    if(focused?.matches('main :focus-visible')&&!bar.contains(focused)&&spots.length<4)tag(focused,'press');
    const current=spots.map(x=>x[0]);
    for(const item of marked)if(!current.includes(item))item.removeAttribute('data-spot');
    for(const [el,type]of spots)if(el.dataset.spot!==type)el.dataset.spot=type;
    marked=current;
    // The monochrome layer sits above the page. Small cutouts preserve original semantic colour.
    function rect(x,y,x2,y2){return 'M'+Math.floor(x)+' '+Math.floor(y)+'H'+Math.ceil(x2)+'V'+Math.ceil(y2)+'H'+Math.floor(x)+'Z'}
    let cut=rect(0,0,innerWidth+2,innerHeight+2);
    for(const [el,type] of spots){
      const r=bounds(el);if(!r)continue;
      if(type==='source'){
        const mid=(r.b+r.t)*.5;
        cut+=rect(r.l,mid-8,r.right,mid+8);
      }else cut+=rect(r.l-1,r.t-1,r.right+1,r.b+1)
    }
    for(const el of [toggle,sim]){
      const r=el.getBoundingClientRect();
      if(el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))cut+=rect(r.left-1,r.top-1,r.right+1,r.bottom+1)
    }
    shade.style.clipPath='path(evenodd, "'+cut+'")'
  }
  function touch(e){
    const el=e.target.closest?.('main button,main select,main input,main summary');
    if(!el||bar.contains(el)||el.closest('dialog'))return;
    recent=el;schedule();
  }
  addEventListener('scroll',()=>{recent=null;schedule()},{capture:true,passive:true});
  addEventListener('resize',schedule);
  for(const event of ['change','input','focusin','click','toggle','close'])document.addEventListener(event,e=>{touch(e);schedule()},true);
  const observer=new MutationObserver(schedule);
  observer.observe(document.querySelector('main'),{childList:true,subtree:true});
  observer.observe(document.body,{childList:true,attributes:true,attributeFilter:['class']});
  observer.observe(doc,{attributes:true,attributeFilter:['class','style']});
  document.addEventListener('transitionend',schedule);
  new ResizeObserver(schedule).observe(document.querySelector('main'));
  try{mode(localStorage.getItem(key)==='on')}catch{mode(false)}
})();
