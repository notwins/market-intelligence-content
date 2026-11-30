(() => {
  'use strict';
  const data = JSON.parse(document.getElementById('group1-data').textContent);
  const companies = data.companies;
  const tickers = ['NVDA', 'AMD', 'INTC'];
  const names = {NVDA: 'NVIDIA', AMD: 'AMD', INTC: 'Intel'};
  const format = value => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',').replace('-', '−');
  const companyLabel = ticker => `<span class="g1-company">${names[ticker]} <small>(${ticker})</small></span>`;

  function renderCash(period) {
    const ceiling = Math.max(...tickers.map(ticker => companies[ticker][period].operating_cash)) * 1.04;
    document.getElementById('cash-chart').innerHTML = tickers.map(ticker => {
      const row = companies[ticker][period];
      const remaining = row.cash_after_reported_reinvestment;
      const spending = row.reported_reinvestment_cash;
      const cash = row.operating_cash;
      return `<div class="g1-cash-row"><div class="g1-row-label">${companyLabel(ticker)}<span>Net operating cash <strong>${format(cash)}</strong></span></div><div class="g1-track" aria-hidden="true"><i style="left:0;width:${remaining / ceiling * 100}%"></i><i class="amd" style="left:${remaining / ceiling * 100}%;width:${spending / ceiling * 100}%"></i></div><div class="g1-cash-parts"><span>Cash remaining<strong>${format(remaining)}</strong></span><span>Capital cash payments<strong>${format(spending)}</strong></span></div><span class="g1-eq">${format(cash)} − ${format(spending)} = ${format(remaining)}</span></div>`;
    }).join('');
    document.getElementById('cash-period-label').textContent = {latest: 'Latest quarter · NVIDIA 25 Oct 2026; AMD / Intel 26 Sep 2026', nine_months: 'Latest nine months · NVIDIA 25 Oct 2026; AMD / Intel 26 Sep 2026', ttm: 'Trailing 12 months · annual + latest 9 months − prior-year 9 months'}[period];
    document.querySelectorAll('[data-cash-period]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.cashPeriod === period)));
  }
  document.querySelectorAll('[data-cash-period]').forEach(button => button.addEventListener('click', () => renderCash(button.dataset.cashPeriod)));

  // Exact integer decimal arithmetic for displayed monetary products.
  // Floating point is used only for relative chart geometry, never displayed ratios.
  function parseDecimal(value) {
    const text = value.trim();
    if (!/^\d{1,12}(?:\.\d{1,6})?$/.test(text)) return null;
    const [integer, fraction = ''] = text.split('.');
    const amount = BigInt(integer + fraction);
    if (amount <= 0n) return null;
    return {amount, scale: fraction.length, text};
  }
  function exactMoney(amount, scale) {
    const raw = amount.toString().padStart(scale + 1, '0');
    const integer = scale ? raw.slice(0, -scale) : raw;
    const fraction = scale ? raw.slice(-scale) : '';
    return format(integer) + (fraction ? '.' + fraction : '');
  }
  const inputs = tickers.map(ticker => document.getElementById('price-' + ticker));
  function renderValuation() {
    const prices = inputs.map(input => parseDecimal(input.value));
    let invalid = false;
    inputs.forEach((input, i) => {
      input.setAttribute('aria-invalid', String(!prices[i]));
      if (!prices[i]) invalid = true;
    });
    const status = document.getElementById('scenario-status');
    if (invalid) {
      status.classList.add('g1-error');
      status.textContent = 'Enter a positive USD price using up to 6 decimal places. The charts retain the last valid comparison.';
      return;
    }
    status.classList.remove('g1-error');
    const original = tickers.every((ticker, i) => {
      const baseline = parseDecimal(companies[ticker].valuation_snapshot.price_usd);
      return prices[i].amount * 10n ** BigInt(baseline.scale) === baseline.amount * 10n ** BigInt(prices[i].scale);
    });
    status.textContent = original ? 'Dated 27 Nov 2026 closing prices. Financials and share-count estimates stay fixed.' : 'Your hypothetical price scenario. Financials and share-count estimates stay fixed; this is not a forecast.';
    const rows = tickers.map((ticker, i) => {
      const company = companies[ticker];
      const cash = company.ttm.cash_after_reported_reinvestment;
      const earnings = company.ttm.net_parent;
      const marketValue = prices[i].amount * BigInt(company.basic_weighted_average_shares_latest_quarter_million);
      const amount = exactMoney(marketValue, prices[i].scale);
      const yieldRatio = cash * (10 ** prices[i].scale) / Number(marketValue);
      return {ticker, cash, earnings, amount, yieldRatio};
    });
    const maximum = Math.max(...rows.map(row => row.yieldRatio)) * 1.08;
    document.getElementById('valuation-chart').innerHTML = rows.map(row => `<div class="g1-value-row"><div class="g1-row-label">${companyLabel(row.ticker)}<strong>Cash remainder ${format(row.cash)}</strong></div><div class="g1-track" aria-hidden="true"><i class="${row.ticker.toLowerCase()}" style="left:0;width:${row.yieldRatio / maximum * 100}%"></i></div><span class="g1-eq">Cash yield = (${format(row.cash)} ÷ ${row.amount}) × 100%</span></div>`).join('');
    document.getElementById('valuation-pe').innerHTML = '<strong>Estimated earnings multiple · exact expression</strong>' + rows.map(row => `<span class="g1-eq">${names[row.ticker]}: ${row.earnings > 0 ? row.amount + ' ÷ ' + format(row.earnings) : 'Not meaningful — trailing parent net loss of ' + format(-row.earnings)}</span>`).join('');
  }
  inputs.forEach(input => input.addEventListener('input', renderValuation));
  document.getElementById('reset-prices').addEventListener('click', () => {
    inputs.forEach((input, i) => {input.value = companies[tickers[i]].valuation_snapshot.price_usd;});
    renderValuation();
  });
  document.getElementById('download-data').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(data, null, 2) + '\n'], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nvda-peer-group-01-reconciled-data.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  });
  document.getElementById('expand-details').addEventListener('click', event => {
    const detailNodes = [...document.querySelectorAll('.g1-main details')];
    const expand = detailNodes.some(node => !node.open);
    detailNodes.forEach(node => {node.open = expand;});
    event.currentTarget.textContent = expand ? 'Collapse exact tables & cases' : 'Expand all exact tables & cases';
  });
  let printDetails = [];
  window.addEventListener('beforeprint', () => {
    printDetails = [...document.querySelectorAll('.g1-main details')].map(node => ({node, open: node.open}));
    printDetails.forEach(({node}) => {node.open = true;});
  });
  window.addEventListener('afterprint', () => printDetails.forEach(({node, open}) => {node.open = open;}));
  renderValuation();
})();
