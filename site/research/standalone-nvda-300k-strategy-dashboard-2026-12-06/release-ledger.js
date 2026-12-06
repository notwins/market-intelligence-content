(() => {
  const root = document.getElementById('nvda-six-month-release-ledger');
  const cases = root.querySelector('[data-case]');
  const lag = root.querySelector('[data-lag]');
  const box = root.querySelector('[data-ledger]');
  const data = [{"path":"Early","b":110,"lag":0,"ko":1,"rel":3,"s":194,"first":555,"topup":74925,"possible":74925,"contrib":374925,"k":174.6,"q":143,"newShares":429,"comm":224710.19999999998,"refund":0,"free":386.4000000000233,"pl":56811.600000000006,"adj":-7212.481040271028,"total":49599.11895972898,"nav":424524.118959729,"noteKO":null,"noteRelease":null,"maxFuture":1287},{"path":"Early","b":110,"lag":1,"ko":1,"rel":4,"s":200,"first":555,"topup":74925,"possible":74925,"contrib":374925,"k":180,"q":138,"newShares":276,"comm":248400,"refund":0,"free":1920,"pl":49905,"adj":-8466.387544341822,"total":41438.61245565818,"nav":416363.61245565815,"noteKO":null,"noteRelease":null,"maxFuture":1380},{"path":"Early","b":110,"lag":2,"ko":1,"rel":5,"s":205,"first":555,"topup":74925,"possible":74925,"contrib":374925,"k":184.5,"q":135,"newShares":135,"comm":273982.5,"refund":0,"free":1110,"pl":45067.5,"adj":-10587.361516924284,"total":34480.138483075716,"nav":409405.1384830757,"noteKO":null,"noteRelease":null,"maxFuture":1485},{"path":"Early","b":120,"lag":0,"ko":2,"rel":3,"s":194,"first":555,"topup":74925,"possible":74925,"contrib":374925,"k":174.6,"q":143,"newShares":429,"comm":224710.19999999998,"refund":0,"free":386.4000000000233,"pl":56811.600000000006,"adj":-4168.544909973949,"total":52643.05509002606,"nav":427568.05509002606,"noteKO":null,"noteRelease":null,"maxFuture":1287},{"path":"Early","b":120,"lag":1,"ko":2,"rel":4,"s":200,"first":555,"topup":74925,"possible":74925,"contrib":374925,"k":180,"q":138,"newShares":276,"comm":248400,"refund":0,"free":1920,"pl":49905,"adj":-6957.146561818052,"total":42947.85343818195,"nav":417872.8534381819,"noteKO":null,"noteRelease":null,"maxFuture":1380},{"path":"Early","b":120,"lag":2,"ko":2,"rel":5,"s":205,"first":555,"topup":74925,"possible":74925,"contrib":374925,"k":184.5,"q":135,"newShares":135,"comm":273982.5,"refund":0,"free":1110,"pl":45067.5,"adj":-10055.111896207847,"total":35012.38810379215,"nav":409937.38810379215,"noteKO":null,"noteRelease":null,"maxFuture":1485},{"path":"Late","b":110,"lag":0,"ko":5,"rel":5,"s":170,"first":740,"topup":99900,"possible":99900,"contrib":399900,"k":153,"q":163,"newShares":163,"comm":49878,"refund":224451,"free":732,"pl":64791,"adj":17090.63673444873,"total":81881.63673444872,"nav":481781.6367344487,"noteKO":6,"noteRelease":8,"maxFuture":326},{"path":"Late","b":110,"lag":1,"ko":5,"rel":6,"s":210,"first":740,"topup":99900,"possible":99900,"contrib":399900,"k":189,"q":132,"newShares":0,"comm":299376,"refund":0,"free":624,"pl":55500,"adj":-12955.943561019725,"total":42544.056438980275,"nav":442444.0564389803,"noteKO":null,"noteRelease":null,"maxFuture":1584},{"path":"Late","b":110,"lag":2,"ko":5,"rel":7,"first":740,"topup":0,"possible":99900,"contrib":300000,"newShares":0,"comm":0,"refund":199800,"free":300,"pl":55500,"adj":-664.8912323062403,"total":54835.10876769376,"nav":354835.10876769375,"maxFuture":0},{"path":"Late","b":120,"lag":0,"ko":6,"rel":6,"s":210,"first":925,"topup":124875,"possible":124875,"contrib":424875,"k":189,"q":132,"newShares":0,"comm":299376,"refund":0,"free":624,"pl":69375,"adj":-12984.654796740972,"total":56390.34520325903,"nav":481265.345203259,"noteKO":null,"noteRelease":null,"maxFuture":1584},{"path":"Late","b":120,"lag":1,"ko":6,"rel":7,"first":925,"topup":0,"possible":124875,"contrib":300000,"newShares":0,"comm":0,"refund":174825,"free":300,"pl":69375,"adj":-581.7798282679603,"total":68793.22017173204,"nav":368793.220171732,"maxFuture":0},{"path":"Late","b":120,"lag":2,"ko":6,"rel":8,"first":925,"topup":0,"possible":124875,"contrib":300000,"newShares":0,"comm":0,"refund":174825,"free":300,"pl":69375,"adj":-1161.6236189636084,"total":68213.37638103639,"nav":368213.37638103636,"maxFuture":0}];
  const money = n => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(n);
  const pnl = n => (n < 0 ? '−' : n > 0 ? '+' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-US');
  const shares = n => n.toLocaleString('en-US');
  const row = (label,value) => '<tr><th scope="row">'+label+'</th><td class="text-end">'+value+'</td></tr>';
  function draw(){
    const z = data.find(v => v.path + '-' + v.b === cases.value && v.lag === Number(lag.value));
    const open = z.rel <= 6;
    const values = [
      ['Original KO / actual release', 'M'+z.ko+' / M'+z.rel+(open?' at '+money(z.s):' · after horizon')],
      ['New money through M6', money(z.topup)+(open?'':' · '+money(z.possible)+' needed at release')],
      ['Total cash contributed', money(z.contrib)],
      ['Replacement strike / shares per fix', open ? money(z.k)+' / '+shares(z.q):'Awaiting release'],
      ['Replacement KO status', !open?'Awaiting release':z.noteKO?'KO M'+z.noteKO+' · refund M'+z.noteRelease:'Open at M6'],
      ['Shares held · original + replacement', shares(z.first)+' + '+shares(z.newShares)],
      ['Available cash',money(z.free)],
      ['Principal reserved for future purchases',money(z.comm)+' · '+shares(z.maxFuture)+' shares'],
      ['Refund awaiting release',money(z.refund)],
      ['Gain on shares already acquired',pnl(z.pl)],
      ['Estimated remaining contract / refund adjustment',pnl(z.adj)],
      ['Estimated P&L after all contributions',pnl(z.total)],
      ['Estimated total wealth, including new money',money(Math.round(z.nav))]
    ];
    box.innerHTML = '<table class="table table-sm"><caption class="sr-only">Six-month replacement note ledger in US dollars</caption><tbody>'+values.map(v=>row(v[0],v[1])).join('')+'</tbody></table>';
  }
  cases.addEventListener('change',draw);
  lag.addEventListener('change',draw);
  draw();
})();
