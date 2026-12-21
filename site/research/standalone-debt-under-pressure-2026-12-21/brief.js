(()=>{
'use strict';
const sources={
 "iif": [
  "https://www.iif.com/Products/Global-Debt-Monitor",
  "IIF",
  "Global Debt Monitor · 8 Dec 2026"
 ],
 "debt": [
  "https://www.channelnewsasia.com/world/global-debt-hits-record-ai-soverigns-china-us-6641721",
  "Reuters via CNA",
  "Global debt and 2027 maturities · 8 Dec 2026"
 ],
 "bis": [
  "https://www.bis.org/publications/aer-2026/high-public-debt-shifting-financial-markets",
  "BIS",
  "Annual Economic Report 2026 · Chapter II on public debt"
 ],
 "cut": [
  "https://www.reuters.com/world/europe/major-central-banks-deliver-biggest-easing-push-over-decade-2025-2025-12-23/",
  "Reuters",
  "G10 monetary easing · 23 Dec 2025"
 ],
 "hike": [
  "https://www.ndtvprofit.com/markets/india-raised-rates-by-75-bps-this-year-heres-how-that-compares-with-the-rest-of-the-world-12462558/amp/1",
  "NDTV Profit",
  "20 central banks · 14 Dec 2026"
 ],
 "ecb": [
  "https://www.ecb.europa.eu/press/pr/date/2026/html/ecb.mp261217~97b834c192.en.html",
  "ECB",
  "Rate decision · 17 Dec 2026"
 ],
 "boj": [
  "https://www.reuters.com/markets/asia/boj-raises-interest-rates-31-year-high-2026-12-18/",
  "Reuters",
  "Bank of Japan decision · 18 Dec 2026"
 ],
 "bloom": [
  "https://www.livemint.com/market/emergingmarket-rally-has-room-to-run-wall-street-banks-say-11797169323634.html?openSearch=true",
  "Bloomberg via Mint",
  "Bond returns through 11 Dec · published 13 Dec 2026"
 ],
 "us10": [
  "https://tradingeconomics.com/united-states/government-bond-yield",
  "Trading Economics US",
  "10-year yield snapshot · 18 Dec 2026"
 ],
 "mx10": [
  "https://tradingeconomics.com/mexico/government-bond-yield",
  "Trading Economics Mexico",
  "10-year yield snapshot · 18 Dec 2026"
 ],
 "fed": [
  "https://www.federalreservehistory.org/essays/latin-american-debt-crisis",
  "Federal Reserve History",
  "Latin America’s debt crisis and the lost decade"
 ],
 "tes": [
  "https://www.imf.org/external/pubs/ft/scr/2004/cr04250.pdf#page=58",
  "IMF",
  "Mexico’s reserves and Tesobonos · 2004 report, p. 58"
 ],
 "aid": [
  "https://www.gao.gov/assets/ggd-96-56.pdf#page=17",
  "US GAO",
  "Mexican financial crisis and international assistance · 1996"
 ],
 "gdp": [
  "https://www.elibrary.imf.org/display/book/9781557756992/ch003.xml",
  "IMF",
  "Mexico’s 1995 recession and inflation"
 ],
 "th": [
  "https://www.imf.org/en/news/articles/2015/09/28/04/53/pn9844",
  "IMF Thailand",
  "1997 foreign debt and baht float"
 ],
 "asia": [
  "https://www.federalreservehistory.org/essays/asian-financial-crisis/",
  "Federal Reserve History",
  "How the Asian financial crisis spread"
 ],
 "thai": [
  "https://www.imf.org/en/News/Articles/2015/09/28/04/53/pn00110",
  "IMF funding",
  "Thailand’s total drawings · 2000 review"
 ],
 "ru": [
  "https://www.elibrary.imf.org/view/journals/002/1999/100/article-A001-en.xml",
  "IMF Russia",
  "1998 policy measures · paragraph 21"
 ],
 "br": [
  "https://www.imf.org/en/news/articles/2015/09/28/04/53/pn9982",
  "IMF Brazil",
  "1999 Article IV consultation"
 ],
 "real": [
  "https://www.imf.org/external/pubs/ft/icm/1999/pdf/file03.pdf#page=19",
  "IMF capital markets",
  "Brazilian real in early 1999 · p. 19"
 ],
 "budget": [
  "https://www.bankofengland.co.uk/-/media/boe/files/letter/2022/october/letter-from-jon-cunliffe-ldi-5-october-2022.pdf#page=2",
  "BoE letter",
  "23 September growth plan · 2022"
 ],
 "ldi": [
  "https://www.bankofengland.co.uk/quarterly-bulletin/2023/2023/financial-stability-buy-sell-tools-a-gilt-market-case-study",
  "BoE case study",
  "Pension leverage, gilt yields and forced sales"
 ],
 "gilts": [
  "https://www.bankofengland.co.uk/news/2023/january/boe-completes-unwind-of-recent-financial-stability-gilt-purchases",
  "BoE results",
  "Unwinding temporary purchases · 12 Jan 2023"
 ],
 "gilt26": [
  "https://www.reuters.com/business/investors-cheer-boe-move-pause-gilt-sales-driving-bond-rally-2026-09-17/",
  "Reuters UK",
  "30-year yields and pause in sales · 17 Sep 2026"
 ],
 "arg": [
  "https://resources.newyorkfed.org/medialibrary/media/newsevents/news/markets/2025/q4-2025-fx-quarterly-report.pdf#page=7",
  "New York Fed",
  "Q4 2025 FX operations · Argentina, p. 7"
 ],
 "joint": [
  "https://www.mof.go.jp/english/public_relations/statement/others/20260803073000.html",
  "Japan MOF statement",
  "Joint intervention · 3 Aug 2026"
 ],
 "mof": [
  "https://www.mof.go.jp/english/policy/international_policy/reference/feio/quarter/2026_3Qe.html",
  "Japan MOF",
  "Q3 2026 yen purchases by date"
 ],
 "jpy": [
  "https://www.newyorkfed.org/medialibrary/media/newsevents/news/markets/2026/q3-2026-fx-quarterly-report.pdf#page=5",
  "New York Fed",
  "Q3 2026 FX operations · Japan, p. 5"
 ],
 "jgb": [
  "https://www.fidelity.com/news/article/default/202609242125RTRSNEWSCOMBINED_L4N45H01K_1",
  "Reuters via Fidelity",
  "10-year JGB yield · 25 Sep 2026"
 ],
 "dec": [
  "https://www.reuters.com/markets/asia/foreigners-are-bringing-japans-bonds-cold-2026-12-15/",
  "Reuters Japan",
  "Demand for Japanese bonds · 15 Dec 2026"
 ],
 "mxh": [
  "https://www.finanzaspublicas.hacienda.gob.mx/work/models/Finanzas_Publicas/docs/congreso/infotrim/2026/iiit/01inf/itindp_202603.pdf#page=1",
  "Mexico Finance Ministry",
  "Federal debt report · 30 Sep 2026, section IV"
 ],
 "em": [
  "https://www.imf.org/en/-/media/files/publications/gfsr/2025/october/english/text.pdf#page=100",
  "IMF stability report",
  "Local-currency sovereign markets · Oct 2025, chapter 3"
 ],
 "own": [
  "https://www.elibrary.imf.org/view/journals/001/2026/214/article-A001-en.xml",
  "IMF working paper",
  "Investor composition · 12 emerging markets, 2012–24"
 ],
 "cred": [
  "https://cepr.org/publications/dp21041",
  "CEPR",
  "Kalemli-Ozcan and Unsal · 15 Jan 2026"
 ],
 "df": [
  "https://www.dallasfed.org/research/economics/2023/0808",
  "Dallas Fed",
  "Emerging-market policy timing · 8 Aug 2023"
 ],
 "mas": [
  "https://www.mas.gov.sg/news/parliamentary-replies/2026/oral-reply-to-parliamentary-question-on-the-impact-of-sustained-increases-in-us-treasury-yields",
  "MAS",
  "US yields and Singapore borrowing · 7 Oct 2026"
 ],
 "faq": [
  "https://www.mas.gov.sg/-/media/mas-media-library/monetary-policy/singapores-monetary-policy-framework/faqs/mp_faqs.pdf#page=10",
  "MAS framework",
  "How Singapore interest rates work · section 2.5"
 ],
 "strips": [
  "https://www.treasurydirect.gov/marketable-securities/strips/",
  "TreasuryDirect",
  "How STRIPS work"
 ],
 "sec": [
  "https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-86",
  "US SEC",
  "Fixed-rate bond price sensitivity"
 ]
}, groups=[["Debt, rates and bond markets",["iif","debt","bis","cut","hike","ecb","boj","bloom","us10","mx10"]],["Historical crises from 1982 to 1999",["fed","tes","aid","gdp","th","asia","thai","ru","br","real"]],["Britain, Argentina and Japan",["budget","ldi","gilts","gilt26","arg","joint","mof","jpy","jgb","dec"]],["Local borrowing, investor exposure and Singapore",["mxh","em","own","cred","df","mas","faq","strips","sec"]]];
sources.volcker=['https://www.federalreservehistory.org/essays/recession-of-1981-82','Fed history','Paul Volcker and the US recession of 1981–82'];
sources.fdic=['https://www.fdic.gov/resources/publications/history-eighties/volume-1/history-80s-volume-1-part2-05.pdf#page=1','FDIC','History of the Eighties · chapter 5, country count to Oct 1983'];
sources.latam=['https://www.elibrary.imf.org/view/journals/001/2021/233/article-A001.xml','IMF research','Latin American floating-rate loans in the 1970s'];
groups[1][1].splice(1,0,'volcker','fdic','latam');
const $=id=>document.getElementById(id);
const ic=id=>'<span class="icon ico-'+id+'" aria-hidden="true"></span>';
const fmt=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
const vid=t=>'https://www.youtube.com/watch?v=0wA1HRAcdLU&t='+t+'s';
const outside=' target="_blank" rel="noopener noreferrer"';
const cue=(t,txt='')=>'<a class="cue" aria-label="Play video at '+fmt(t)+'" href="'+vid(t)+'"'+outside+'>'+ic('play')+txt+fmt(t)+'</a>';
const links=keys=>keys.split(' ').map(id=>{const [href,name,descr]=sources[id];return '<a href="'+href+'" title="'+descr+'"'+outside+'>'+name+'</a>'}).join(' · ');
const refs=keys=>'<div class="refs">'+links(keys)+'</div>';
document.querySelectorAll('.macro-brief [data-ref]').forEach(el=>el.innerHTML=links(el.dataset.ref));
document.querySelectorAll('.macro-brief [data-at]').forEach(el=>el.outerHTML=cue(+el.dataset.at));
const stats=[
['Global debt','US$372<small>tn</small>','All sectors · Q3 2026','coins','var(--warm)','#fff4e8',0,'<b>That is US$372 trillion across four groups.</b> The Institute of International Finance counts governments, financial firms, other companies and households. The total grew by more than US$16 trillion in the first nine months of 2026.</p><p><b>Separate the stock of debt from the size of the economy.</b> Total debt was nearly 311% of annual global GDP. Government debt alone was 95.1% of GDP, up from 93.6% a year earlier. Neither ratio is the annual interest bill.','iif debt'],
['Rate hikes','14 <small>of</small> 20','Central banks · 14 Dec 2026','bank','var(--rate)','#eef4ff',19,'<b>Fourteen central banks in a 20-bank group raised rates.</b> NDTV Profit counted 32 increases through 14 December 2026. Individual central banks can move more than once.</p><p><b>The tally has a cutoff.</b> The ECB and Bank of Japan each raised rates another 25 basis points on 17 and 18 December respectively. The video’s 32 cuts for 2025 covered a smaller group of 10 banks.','hike cut ecb boj'],
['Due in 2027','<small aria-label="Over">&gt;</small>US$10<small>tn</small>','Long-term government debt','calendar','var(--warm)','#fff4e8',723,'<b>More than US$10 trillion in long-term government debt falls due in 2027.</b> The IIF puts over US$7 trillion in mature markets and about US$3 trillion in emerging ones. Short-term debt that must be renewed is excluded.</p><p><b>Only the portion refinanced at higher rates gets the new cost.</b> If a government replaces a US$1 billion fixed-rate bond paying 2% with another paying 5% at par, the annual interest cost rises by US$30 million. That is US$1 billion × (5% − 2%). This example is illustrative.','debt bis'],
['Return gap','7.0 <small>pp</small>','Emerging markets · 11 Dec 2026','graph','var(--bond)','#e8f5ec',535,'<b>Emerging markets led by 7.0 percentage points.</b> Bloomberg reported a 3.6% gain in emerging-market bonds and a 3.4% loss for developed markets for the year to 11 December 2026.</p><p><b>The difference is 3.6% − (−3.4%) = 7.0 percentage points.</b> It is a return difference, distinct from a yield spread or probability of default. The report does not identify the exact indices or currency basis.','bloom']
];
const colors=a=>'--tone:'+a[4]+';--tint:'+a[5];
const modal=$('metric');
$('stats').onclick=e=>{
 const btn=e.target.closest('.stat');if(!btn)return;
 const a=stats[+btn.dataset.index];
 $('mcontent').innerHTML='<div style="'+colors(a)+'"><h3 id="modalTitle">'+a[0]+'</h3><span class="value">'+a[1]+'</span><p>'+a[7]+'</p>'+refs(a[8])+cue(a[6],'Video · ')+'</div>';
 modal.showModal();modal.scrollTop=0;
};
modal.querySelector('button').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
const bar=(label,qty,pct,color='var(--teal)')=>'<div class="rlabel"><span>'+label+'</span><strong style="color:'+color+'">'+qty+'</strong></div><div class="track" aria-hidden="true"><span style="width:'+pct+'%;background:'+color+'"></span></div>';
const pairbars=(labels,nums,units,scale,colors=['var(--teal)','var(--warm)'])=>'<div class="bars">'+nums.map((x,i)=>bar(labels[i],units[i],x*100/scale,colors[i])).join('')+'</div>';
const cases=[
{date:'12 Aug 1982',name:'Mexico',year:1982,flag:'🇲🇽',at:274,type:'Debt crisis',title:'Mexico runs short of dollars',
what:'<b>Mexico warned it could not make its 16 August payment.</b> It owed US$80 billion, mostly in dollars. Many Latin American loans carried floating rates. When Paul Volcker’s Fed pushed the federal funds rate close to 20% in 1980–81 to fight inflation, those interest bills climbed.',
why:'<b>Banks pulled back across Latin America.</b> Governments had to renegotiate payments, cut spending and delay investment. Unemployment rose and income per person fell. This became known as the “lost decade”.',
figure:'27 countries needed new repayment terms',bars:pairbars(['Latin America','Other developing countries'],[16,11],['16','11'],16,['var(--teal)','#536b65']),explain:'<b>Mexico was part of the 16.</b> By October 1983, 16 countries in Latin America and 11 elsewhere had renegotiated their debts or were doing so. The video counts Mexico twice.',source:'fdic fed volcker latam'},
{date:'20–22 Dec 1994',name:'Mexico',year:1994,flag:'🇲🇽',at:339,type:'Refinancing crisis',title:'The peso falls as short-term bills come due',
what:'<b>Mexico promised investors dollar protection.</b> Its short-term Tesobonos were payable in pesos but linked to the dollar. Political shocks and higher US rates drove money out. A devaluation on 20 December failed to stem the losses, and the peso floated two days later.',
why:'<b>Investors doubted that maturing bills could be replaced.</b> The US announced a US$48.8 billion international support package in January 1995. Mexico’s real GDP fell 6.2% that year and year-end inflation reached 52%.',
figure:'Dollar-linked bills dwarfed reserves',bars:pairbars(['Tesobonos due in 1995','Reserves at end-1994'],[29,6.5],['US$29bn','≈ US$6.5bn'],29,['var(--warm)','var(--teal)']),explain:'<b>Bills due were about 4.5 times reserves.</b> This compares a year of maturities with one day’s cash buffer. It does not assume every bill came due at once.',source:'tes aid gdp'},
{date:'2 Jul 1997',name:'Thailand',year:1997,flag:'🇹🇭',at:416,type:'Currency & banking crisis',title:'The baht floats and foreign loans get heavier',
what:'<b>Thai banks and companies borrowed abroad at short maturities.</b> The stable exchange rate had made foreign loans look cheaper. Credit expanded into property, problem loans rose and pressure mounted on Thailand’s reserves.',
why:'<b>Once the baht floated, the same dollar loan took more baht to repay.</b> Foreign creditors cut new lending. Banks and firms struggled to refinance, and investors pulled back from other Asian economies with similar exposures.',
figure:'Thailand used part of the rescue package',bars:pairbars(['Official financing offered','Total drawn'],[17.2,14.1],['US$17.2bn','US$14.1bn'],17.2),explain:'<b>The distinction matters.</b> The IMF’s 2000 review records US$14.1 billion drawn over the programme, including US$3.2 billion from the IMF. The rest came from other contributors.',source:'th asia thai'},
{date:'17 Aug 1998',name:'Russia',year:1998,flag:'🇷🇺',at:423,type:'Domestic debt restructuring',title:'Russia restructures debt in its own currency',
what:'<b>Higher interest rates failed to stop the loss of reserves.</b> Russia widened the rouble’s trading band and unilaterally restructured rouble government securities due between 19 August 1998 and 31 December 1999.',
why:'<b>Confidence fell further.</b> Investors moved funds out, the rouble reached its new limit and the authorities abandoned the band on 2 September. Local-currency borrowing had removed one source of risk while leaving refinancing pressure intact.',
num:'90 days',style:'risk',figure:'A separate pause on private payments',explain:'<b>Two measures affected different borrowers.</b> The 90-day moratorium covered certain private external obligations. The government separately changed the terms on its domestic debt.',source:'ru'},
{date:'15 Jan 1999',name:'Brazil',year:1999,flag:'🇧🇷',at:427,type:'Currency float',title:'Brazil lets the real float',
what:'<b>Russia’s crisis made investors wary of Brazil.</b> An expensive currency, a large gap between spending abroad and foreign earnings, and growing government debt had left Brazil vulnerable. A state-level debt dispute renewed pressure in January.',
why:'<b>Brazil stopped defending its exchange-rate band.</b> The real fell sharply and then recovered part of its loss. The central bank adopted an inflation target to give households and businesses a clearer guide to future monetary policy.',
num:'−43%',style:'fx',figure:'Fall in the real by early March 1999',explain:'<b>The starting point matters.</b> The IMF measured the fall from the old fixed rate. One dollar bought 2.1500 reais in early March and about 1.7500 at the end of June. Fewer reais per dollar meant the real had strengthened.',source:'br real'},
{date:'23 Sep – 14 Oct 2022',name:'UK',year:2022,flag:'🇬🇧',at:742,type:'Forced selling',title:'British pension funds scramble for cash',
what:'<b>The new government’s fiscal plan triggered a sell-off in gilts.</b> By 28 September, the 30-year yield had risen 130 basis points in three trading days. Falling prices left leveraged pension investment funds facing urgent demands for collateral.',
why:'<b>Selling gilts for cash pushed their prices down again.</b> The Bank of England bought long-dated and inflation-linked gilts from 28 September to 14 October to interrupt the cycle. The UK continued to service its debt.',
figure:'The Bank bought £19.3bn of gilts',bars:pairbars(['Conventional long gilts','Inflation-linked gilts'],[12.1,7.2],['£12.1bn','£7.2bn'],12.1,['var(--bond)','var(--teal)']),explain:'<b>The Bank sold the entire temporary portfolio by 12 January 2023.</b> The purchases gave pension funds time to raise cash and reduce borrowing.',source:'budget ldi gilts'},
{date:'Oct – Dec 2025',name:'Argentina',year:2025,flag:'🇦🇷',at:798,type:'Currency support',title:'Argentina draws dollars against pesos',
what:'<b>The US Treasury bought pesos in the currency market.</b> Separately, it agreed to provide up to US$20 billion under a stabilisation arrangement with Argentina’s central bank. The two actions had different purposes.',
why:'<b>A swap gives temporary access to foreign currency.</b> Argentina’s central bank exchanged pesos for dollars in October. It repaid the full amount drawn when the transaction matured in December 2025.',
figure:'Argentina drew 12.5% of the facility',bars:pairbars(['Available under agreement','Actually drawn'],[20,2.5],['US$20bn','US$2.5bn'],20),explain:'<b>US$2.5bn ÷ US$20bn = 12.5%.</b> There was no outstanding draw at year-end. The limits and drawings here exclude separate purchases of pesos in the market.',source:'arg'},
{date:'31 Jul 2026 · US time',name:'Japan',year:2026,flag:'🇯🇵',at:774,type:'Currency intervention',title:'Japan and the US buy yen',
what:'<b>Japan sold US dollars and bought ¥5,552.3 billion on 31 July.</b> The US Treasury joined the operation. Its agent, the New York Fed, sold euros to buy ¥79.4 billion. The Federal Reserve did not trade for its own account.',
why:'<b>Both authorities aimed to calm disorderly currency trading.</b> They bought yen in the market. Neither action changed the terms of Japanese government debt or gave Japan the kind of temporary dollar facility Argentina used.',
num:'3.12%',style:'rate',figure:'Japan’s 10-year yield on 25 Sep 2026',explain:'<b>Bond pressure was a separate development.</b> The yield touched 3.115% before rounding, its highest since August 1996. By 15 December Reuters reported it below 2.60%. The September spike had partly reversed.',source:'joint mof jpy jgb dec'}
];
let selected=0,expanded=false;
const viewEvent=c=>'<article class="event"><div><div class="eventhead"><div class="stamp"><span>'+c.name+' · '+c.date+'</span><em>'+c.type+'</em></div>'+cue(c.at)+'</div><h3>'+c.title+'</h3><p>'+c.what+'</p><p>'+c.why+'</p>'+refs(c.source)+'</div><div class="aside">'+(c.num?'<span class="number '+c.style+'">'+c.num+'</span>':'')+'<h4>'+c.figure+'</h4>'+(c.bars||'')+'<p>'+c.explain+'</p></div></article>';
$('rail').innerHTML=cases.map((c,i)=>'<button class="stop" aria-label="'+c.year+', '+c.name+', '+c.type+'" data-index="'+i+'" aria-controls="events"><span class="year">'+c.year+'</span><span class="node"></span><span class="country"><span class="flag" aria-hidden="true">'+c.flag+'</span>'+c.name+'</span></button>').join('');
function renderTimeline(){
 document.querySelectorAll('.macro-brief .stop').forEach((s,i)=>s.setAttribute('aria-pressed',String(!expanded&&selected===i)));
 $('events').innerHTML=expanded?cases.map(viewEvent).join(''):viewEvent(cases[selected]);
 $('expand').textContent=expanded?'Show one event':'Show all events';
 $('expand').setAttribute('aria-expanded',String(expanded));
}
function selectEvent(i){selected=i;expanded=false;renderTimeline()}
$('rail').onclick=e=>{const s=e.target.closest('.stop');if(s)selectEvent(+s.dataset.index)};
$('rail').onkeydown=e=>{const s=e.target.closest('.stop');if(!s)return;
 if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
 e.preventDefault();let i=+s.dataset.index;
 if(e.key==='Home')i=0;else if(e.key==='End')i=cases.length-1;else i=(i+cases.length+(e.key==='ArrowRight'?1:-1))%cases.length;
 $('rail').children[i].focus();selectEvent(i)
};
$('expand').onclick=()=>{expanded=!expanded;renderTimeline()};
renderTimeline();

const notes=[
['Why money moves',65,'<b>Investors often seek safety, but the trigger matters.</b> When the economy slows and inflation eases, government bonds can benefit from expected rate cuts. When inflation itself drives yields up, the same bonds can lose value. A foreign borrower may then face a weaker currency, costlier interest and fewer lenders at the same time.','sec df'],
['Two different samples',490,'<b>Thirty-two cuts and 32 hikes came from different groups.</b> In 2025, nine of 10 major central banks cut rates 32 times, adding up to 850 basis points across countries. By 14 December 2026, 14 of 20 banks had raised rates 32 times. The ECB cited persistent energy-driven inflation when it raised rates on 17 December. Japan followed on 18 December. One basis point equals 0.01 percentage point.','cut hike ecb boj'],
['Currency of the debt',572,'<b>Mexico owed 84.5% of its net federal debt in pesos on 30 September 2026.</b> A weaker peso leaves the principal of a plain peso bond unchanged. Inflation and future borrowing costs can still rise. The IMF’s finding that local currency exceeded two-thirds of government debt applies to major emerging markets, a minority of the wider sample.','mxh em'],
['Who holds the bonds?',638,'<b>Foreign investors’ share fell from 25% in 2015 to 15% in 2024.</b> That is a 10 percentage point decline across 12 emerging markets’ local-currency government bonds. Domestic buyers can cushion foreign selling, but a loss on government bonds can then weaken banks at home.','own em'],
['Central bank credibility',671,'<b>Some central banks acted before the Fed’s 2022 hikes.</b> Brazil and Mexico acted in 2021. Kalemli-Ozcan and Unsal link emerging markets’ resilience during the 2022–23 tightening cycle to stronger monetary policy and less dollar debt. Investors still have to assess each country separately.','cred df'],
['When debt gets dearer',0,'<b>US$372 trillion covers all sectors.</b> Long-term government repayments alone exceed US$10 trillion in 2027. A fixed-rate loan keeps its old interest bill until it matures. If a government replaces US$1 billion paying 2% with new debt at 5% at par, annual interest rises from US$20 million to US$50 million. That is an illustrative US$30 million increase.','iif debt'],
['High public debt',723,'<b>The BIS sees debt near postwar highs in many economies.</b> The financial crisis and pandemic reduced tax receipts or increased spending. As older bonds mature, replacing them at higher yields can squeeze budgets. The interest bill also depends on maturity dates, growth and future taxes and spending.','bis debt'],
['Britain and Japan',765,'<b>Britain’s 30-year yield touched 5.96% in September 2026, a high since 1998.</b> A pause in bond sales that month differed from the 2022 emergency purchases. Japan’s July intervention involved yen purchases. These events show market pressure. Neither episode shows that the government missed a payment.','gilt26 gilts joint jpy']
];
$('checks').innerHTML=notes.map(([title,t,words,source])=>'<div class="checkrow"><div><h4>'+title+'</h4>'+cue(t)+'</div><div><p>'+words+'</p>'+refs(source)+'</div></div>').join('');
const chapters=[[0,'Global debt'],[65,'Flight to safety'],[225,'Dollar borrowing'],[274,'1982 crisis'],[339,'Peso crisis'],[416,'Asian contagion'],[490,'Rate reversal'],[529,'Bond returns'],[572,'Local debt'],[638,'Local investors'],[671,'Policy credibility'],[723,'Debt after WWII'],[742,'British gilts'],[774,'Yen intervention'],[798,'Argentina'],[805,'Final argument']];
$('chapters').innerHTML=chapters.map(([t,name])=>'<a href="'+vid(t)+'"'+outside+'><span class="cue">'+ic('play')+fmt(t)+'</span>'+name+'</a>').join('');
$('bibliography').innerHTML=groups.map(([name,ids])=>'<details><summary>'+name+' ('+ids.length+')</summary><div class="bib">'+ids.map(id=>{const [url,n,detail]=sources[id];return '<a class="sourceLink" href="'+url+'"'+outside+'><b>'+n+'</b> · '+detail+'</a>'}).join('')+'</div></details>').join('');
const num=(v,dp=2)=>v.toLocaleString('en-SG',{minimumFractionDigits:dp,maximumFractionDigits:dp});
const sign=(v,dp=2)=> (Math.abs(v)<0.0000001?'':v>0?'+':'−')+num(Math.abs(v),dp);
const pc=v=>sign(v*100)+'%';
const tone=v=>v<-1e-9?'risk':v>1e-9?'bond':'';
const val=id=>Number($(id).value);
const display=(id,num)=>{$(id+'out').value=num};
function borrower(){
 const f=val('fall'),s=val('share'),factor=1/(1-f/100),x=(100-s)+s*factor,all=100*factor;
 display('fall',f+'%');display('share',s+'%');
 const rows=[['All local currency',100,'var(--teal)'],['Selected mix',x,'var(--warm)'],['All USD',all,'var(--fx)']];
 $('bx').innerHTML='<div class="eyeline">Debt after the move · hypothetical</div><span class="number warm">'+num(x)+' units</span><div class="unit">'+sign(x-100)+'% from 100 starting local units</div><div class="bars">'+rows.map(([name,v,c])=>bar(name,num(v),v/2,c)).join('')+'<div class="scale"><span>0</span><span>100</span><span>200 units</span></div></div><p><b>'+(f===0?'All three debts stay the same.':'One dollar now costs '+num((factor-1)*100)+'% more in local currency.')+'</b> '+(f===0?'Without an exchange-rate move, the currency mix alone does not change the amount owed.':s===0?'All the selected debt is local, so it has no direct exchange-rate increase.':s===100?'The full increase passes through because every unit of debt is owed in USD.':('Only the '+s+'% dollar share gets more expensive. The '+(100-s)+' units owed in local currency stay fixed.'))+'</p>';
 $('bf').innerHTML='<p><b>Debt in local units</b> = local portion + USD portion ÷ (1 − currency loss).</p><p class="formula">'+(100-s)+' + '+s+' ÷ (1 − '+num(f/100)+') = '+num(x)+' units.</p>';
}
function investor(){
 const y=val('yield0')/100,dy=val('shift')/10000,z=y+dy,fx=val('fx')/100;
 display('yield0',num(y*100)+'%');display('shift',sign(val('shift'),0)+' bp');display('fx',sign(val('fx'),1)+'%');
 const price=(r,n)=>100/(1+r/2)**(2*n);
 const r=[10,20,30].map(n=>{const a=price(y,n),b=price(z,n),d=b/a-1;return {n,a,b,d,g:(1+d)*(1+fx)-1}});
 const ordered=[...r].sort((a,b)=>b.g-a.g);
 const big=r[2];const look=dy===0?'All three terms have the same return.':'The '+ordered[0].n+'-year STRIP performs best and the '+ordered[2].n+'-year performs worst.';
 $('ix').innerHTML='<div class="eyeline">30-year STRIP · hypothetical</div><span class="number '+tone(big.g)+'">'+pc(big.g)+' in SGD</span><div class="unit">Yield moves from '+num(y*100)+'% to '+num(z*100)+'% · immediate price change</div><table><thead><tr><th>Term</th><th>USD return</th><th>SGD return</th></tr></thead><tbody>'+r.map(o=>'<tr><td>'+o.n+' years</td><td class="'+tone(o.d)+'">'+pc(o.d)+'</td><td><strong class="'+tone(o.g)+'">'+pc(o.g)+'</strong></td></tr>').join('')+'</tbody></table><p><b>'+look+'</b> '+(dy===0?'With yields unchanged, only the exchange rate can affect the SGD value.':'The longer the wait for the payment, the more its value moves when yields change.')+'</p><p><b>'+ (fx===0?'There is no currency effect.':fx>0?'A stronger USD helps the SGD return.':'A weaker USD reduces the SGD return.')+'</b> '+(fx===0?'Both return columns match.':'Each US dollar buys '+Math.abs(val('fx'))+'% '+(fx>0?'more':'less')+' in Singapore dollars.')+'</p>';
 $('ifx').innerHTML='<p><b>Price per US$100 of face value</b> = 100 ÷ (1 + yield ÷ 2)<sup>2 × years</sup>. Use the annual yield as a decimal.</p><table><thead><tr><th>Term</th><th>Before</th><th>After</th></tr></thead><tbody>'+r.map(o=>'<tr><td>'+o.n+' years</td><td>'+num(o.a,4)+'</td><td>'+num(o.b,4)+'</td></tr>').join('')+'</tbody></table><p><b>SGD return</b> = (new USD price ÷ old USD price) × (1 + USD/SGD change) − 1.</p><p class="formula">30 years · ('+num(big.b,4)+' ÷ '+num(big.a,4)+') × '+num(1+fx,4)+' − 1 ≈ '+pc(big.g)+'. Calculations use unrounded prices.</p>';
}
function switchView(mode){
 document.querySelectorAll('.macro-brief .switch button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 ['borrow','invest'].forEach(id=>$(id).hidden=id!==mode);
}
document.querySelectorAll('.macro-brief .switch button').forEach(b=>b.onclick=()=>switchView(b.dataset.mode));
for(const [id,fn] of [['borrow',borrower],['invest',investor]]){
 const inputs=$(id).querySelectorAll('input');inputs.forEach(el=>el.oninput=fn);
 $(id).querySelector('.reset').onclick=()=>{inputs.forEach(el=>el.value=el.defaultValue);fn()};fn();
}
const tabs=[...document.querySelectorAll('.macro-brief nav a')];
function highlight(){
 const atEnd=window.innerHeight+scrollY>=document.documentElement.scrollHeight-3;
 const current=atEnd?tabs.at(-1):tabs.filter(t=>document.querySelector(t.hash).getBoundingClientRect().top<window.innerHeight*.21+40).pop()||tabs[0];
 tabs.forEach(t=>{if(t===current)t.setAttribute('aria-current','location');else t.removeAttribute('aria-current')})
}
window.addEventListener('scroll',highlight,{passive:true});window.addEventListener('resize',highlight);highlight();
let printBefore;
window.addEventListener('beforeprint',()=>{printBefore=expanded;expanded=true;renderTimeline()});
window.addEventListener('afterprint',()=>{expanded=printBefore;renderTimeline()});


})();