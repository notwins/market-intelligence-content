(() => {
  const data = JSON.parse(document.getElementById('ledger-data').textContent);
  const path = document.getElementById('ledger-scenario');
  const strategy = document.getElementById('ledger-strategy');
  const event = document.getElementById('ledger-event');
  const body = document.getElementById('ledger-rows');
  const dialog = document.getElementById('metric-dialog');
  const definitions = {
    spot: ['US$150 starting price', 'Buying upfront with US$300,000 at US$150 per share buys 2,000 shares. Each knock-out percentage also uses US$150 as its reference price.'],
    dca: ['US$25,000 monthly budget', 'US$300,000 ÷ 12 = US$25,000 per purchase. Each instalment buys as many whole shares as it can at that month’s opening model price. The balance stays in cash.'],
    strike: ['US$140 strike', 'Every scheduled accumulator share costs US$140. At a US$120 closing price, each share bought at the strike is US$20 underwater.'],
    ko: ['Three knock-out levels', 'US$150 × 105% = US$157.50, US$150 × 115% = US$172.50 and US$150 × 120% = US$180. The model checks the daily close against each level.'],
    cash: ['Unspent cash', 'Starting budget minus the cost of all shares booked so far. While an accumulator is running, some of that cash can still be committed to future purchases.'],
    pnl: ['Portfolio profit or loss', 'Shares held × the model closing price + unspent cash − the US$300,000 starting budget. For example, 336 × US$120 + US$252,960 − US$300,000 = −US$6,720.'],
  };
  const number = new Intl.NumberFormat('en-SG', { maximumFractionDigits: 2 });
  const dollars = (value) => '$' + number.format(value);

  function draw() {
    const result = data[path.value][strategy.value];
    const label = strategy.selectedOptions[0].textContent;
    if (result.koDay !== null) {
      event.textContent = label + ' triggered on trading day ' + result.koDay + ' at US' + dollars(result.koPrice) + '.';
    } else if (strategy.value.startsWith('ko')) {
      event.textContent = label + ' ran to month 12.';
    } else {
      event.textContent = strategy.value === 'upfront' ? 'All 2,000 shares were bought at entry.' : 'Twelve purchases are spaced one month apart.';
    }
    const rows = result.monthly.map(({ month, price, shares, cash, pnl }) => {
      const row = document.createElement('tr');
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.textContent = month === 0 ? 'Entry' : 'Month ' + month;
      row.append(heading);
      const pnlLabel = pnl === 0 ? '$0' : (pnl < 0 ? '−' : '+') + dollars(Math.abs(pnl));
      for (const value of [dollars(price), number.format(shares), dollars(cash), pnlLabel]) {
        row.insertCell().textContent = value;
      }
      row.lastElementChild.className = pnl > 0 ? 'gain' : pnl < 0 ? 'loss' : '';
      return row;
    });
    body.replaceChildren(...rows);
  }

  path.addEventListener('change', draw);
  strategy.addEventListener('change', draw);
  for (const link of document.querySelectorAll('[data-ledger-path]')) {
    link.addEventListener('click', () => {
      path.value = link.dataset.ledgerPath;
      draw();
      document.getElementById('monthly-ledger-title').focus({ preventScroll: true });
    });
  }
  for (const button of document.querySelectorAll('[data-metric]')) {
    button.addEventListener('click', () => {
      const [title, description] = definitions[button.dataset.metric];
      document.getElementById('metric-title').textContent = title;
      document.getElementById('metric-explanation').textContent = description;
      dialog.showModal();
    });
  }
  document.getElementById('metric-close').addEventListener('click', () => dialog.close());
  draw();
})();
