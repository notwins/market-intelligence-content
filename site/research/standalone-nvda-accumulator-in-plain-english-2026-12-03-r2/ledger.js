(() => {
  const data = JSON.parse(document.getElementById('ledger-data').textContent);
  const path = document.getElementById('ledger-scenario');
  const strategy = document.getElementById('ledger-strategy');
  const event = document.getElementById('ledger-event');
  const body = document.getElementById('ledger-rows');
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
  draw();
})();
