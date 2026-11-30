/* Group 6 valuation: filing denominators + validated shared daily closes.
 * Uses public filing inputs and dated price observations; scenarios change price only.
 */
(function (root) {
  'use strict';
  const TICKERS = ['NVDA', 'MSFT', 'GOOGL', 'AMZN', 'META'];
  const COLOURS = { NVDA: '#6D28D9', MSFT: '#0369A1', GOOGL: '#0369A1', AMZN: '#0369A1', META: '#86198F' };
  const finite = value => typeof value === 'number' && Number.isFinite(value);
  const positive = value => finite(value) && value > 0;
  const nullable = value => finite(value) ? value : null;
  const escape = value => String(value == null ? '' : value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  const safeURL = value => { try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : ''; } catch (_) { return ''; } };
  const parsePrice = value => typeof value === 'number' ? (positive(value) ? value : null) : typeof value === 'string' && value.trim() !== '' && positive(Number(value)) ? Number(value) : null;
  const number = (value, digits = 2) => finite(value) ? value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }) : 'N/A';
  const exact = value => finite(value) ? value.toLocaleString('en-US', { maximumFractionDigits: 12 }) : 'Not disclosed / not verified';
  const day = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? new Date(value + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'Date unavailable';
  const cell = (value, state) => ({ value: nullable(value), state: state || (finite(value) ? 'ok' : 'unavailable') });

  function multiple(numerator, denominator) {
    if (!finite(numerator) || !finite(denominator)) return cell(null, 'unavailable');
    if (denominator <= 0) return cell(null, 'not-meaningful');
    return cell(numerator / denominator);
  }

  function compute(company, inputPrice, options = {}) {
    const c = company || {}, v = c.valuation || {}, t = c.ttm && c.ttm.metrics || {};
    const price = parsePrice(inputPrice);
    const shares = positive(v.sharesOutstanding) ? v.sharesOutstanding : null;
    const today = new Date(finite(options.now) ? options.now : Date.now()).toISOString().slice(0, 10);
    const expiredBasis = /^\d{4}-\d{2}-\d{2}$/.test(v.quoteDateMustBeBefore || '') && today >= v.quoteDateMustBeBefore;
    const basisVerified = v.priceBasisVerified !== false && !v.valuationBlockedReason && !expiredBasis;
    const marketCap = price !== null && shares !== null && basisVerified && finite(price * shares) ? price * shares : null;
    const netDebt = nullable(v.netDebt), preferredEquity = nullable(v.preferredEquity), noncontrollingInterest = nullable(v.noncontrollingInterest);
    const enterpriseValue = marketCap !== null && netDebt !== null && preferredEquity !== null && noncontrollingInterest !== null ? nullable(marketCap + netDebt + preferredEquity + noncontrollingInterest) : null;
    // Preferred dividends must be deducted before valuing common earnings.
    const commonIncome = finite(t.commonNetIncome) ? t.commonNetIncome : preferredEquity === 0 ? nullable(t.netIncome) : null;
    const fcf = nullable(t.freeCashFlow);
    const result = {
      price, sharesOutstanding: shares, basisVerified,
      marketCap: cell(marketCap), enterpriseValue: cell(enterpriseValue),
      pe: multiple(marketCap, commonIncome),
      ps: multiple(marketCap, t.revenue),
      pocf: multiple(marketCap, t.operatingCashFlow),
      pfcf: multiple(marketCap, fcf),
      fcfYield: cell(marketCap !== null && fcf !== null ? fcf / marketCap : null),
      pb: multiple(marketCap, v.commonEquity),
      evSales: multiple(enterpriseValue, t.revenue)
    };
    result.reason = expiredBasis ? 'A scheduled share-class change requires fresh share-count and price-basis validation from ' + day(v.quoteDateMustBeBefore) + '.' : !basisVerified ? v.valuationBlockedReason || v.priceBasisNote || 'Price and share-count basis need reconciliation.' : price === null ? 'Enter a positive share price.' : shares === null ? 'A verified outstanding share count is unavailable.' : '';
    return result;
  }

  function quoteCheck(quote, instrument, now = Date.now()) {
    if (!quote || !positive(quote.close)) return { valid: false, message: 'No validated closing price is available.' };
    if (!instrument || instrument.currency !== 'USD') return { valid: false, message: 'The source currency is not verified as USD; this quote is not used.' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(quote.date || '')) return { valid: false, message: 'The price observation date is missing.' };
    const date = new Date(quote.date + 'T00:00:00Z');
    if (!finite(date.getTime()) || date.toISOString().slice(0, 10) !== quote.date || date.getTime() > now) return { valid: false, message: 'The price observation date is invalid or in the future.' };
    if (['source_unverified', 'basis_review'].includes(quote.status)) return { valid: false, message: quote.status === 'basis_review' ? 'The feed marks this price basis for review; it is not used.' : 'The source is unverified; this price is not used.' };
    const ageDays = Math.max(0, Math.floor((now - Date.parse(quote.date + 'T23:59:59Z')) / 86400000));
    const retained = ['fetch_failed', 'provider_lag', 'manual_source'].includes(quote.status);
    return { valid: true, ageDays, stale: ageDays > 7 || retained, message: ageDays > 7 ? 'Dated close: ' + ageDays + ' days old.' : retained ? 'Retained dated close; the provider has not supplied a newer validated observation.' : 'Latest available daily close; not an intraday quote.' };
  }

  const METRICS = [
    ['marketCap', 'Market value of common shares', 'money'],
    ['pe', 'Price / common earnings', 'multiple'],
    ['ps', 'Price / sales', 'multiple'],
    ['pocf', 'Price / operating cash flow', 'multiple'],
    ['pfcf', 'Price / cash after cash capex', 'multiple'],
    ['fcfYield', 'Cash-after-capex yield', 'percent'],
    ['pb', 'Price / common book equity', 'multiple'],
    ['enterpriseValue', 'Enterprise value', 'money'],
    ['evSales', 'Enterprise value / sales', 'multiple']
  ];
  const state = { element: null, data: null, manual: new Set(), prices: {}, quotes: {}, checks: {}, refreshing: false, timer: null };

  function display(result, type) {
    if (!result || result.state === 'unavailable') return '<span title="Input missing or its basis is not verified">N/A</span>';
    if (result.state === 'not-meaningful') return '<span title="A price multiple is not meaningful when its denominator is zero or negative">N/M</span>';
    const value = result.value;
    const text = type === 'money' ? '$' + number(value / 1e9) + 'bn' : type === 'percent' ? number(value * 100) + '%' : number(value) + '×';
    return '<span title="' + escape(type === 'money' ? 'USD ' + exact(value) : exact(value)) + '">' + text + '</span>';
  }

  function collectURLs(value, out = new Set()) {
    if (typeof value === 'string') { const u = safeURL(value); if (u) out.add(u); }
    else if (Array.isArray(value)) value.forEach(item => collectURLs(item, out));
    else if (value && typeof value === 'object') Object.values(value).forEach(item => collectURLs(item, out));
    return [...out];
  }

  function latestFilingDate(company) {
    const c = company || {};
    return [...(c.quarterly || []), ...(c.annual || [])].map(period => period.filed).concat(c.ttm && c.ttm.filed || []).filter(value => /^\d{4}-\d{2}-\d{2}$/.test(value || '')).sort().pop() || null;
  }

  function companyDetails(company) {
    const c = company || {}, v = c.valuation || {}, t = c.ttm || {}, m = t.metrics || {};
    const values = [
      ['Outstanding common shares', v.sharesOutstanding, 'shares'],
      ['TTM revenue', m.revenue, 'USD'],
      ['TTM common earnings', finite(m.commonNetIncome) ? m.commonNetIncome : v.preferredEquity === 0 ? m.netIncome : null, 'USD'],
      ['TTM operating cash flow', m.operatingCashFlow, 'USD'],
      ['TTM gross cash capex', m.cashCapex, 'USD'],
      ['TTM cash after cash capex', m.freeCashFlow, 'USD'],
      ['Common book equity', v.commonEquity, 'USD'],
      ['Net debt, on the stated cash basis', v.netDebt, 'USD'],
      ['Preferred equity carrying value', v.preferredEquity, 'USD'],
      ['Noncontrolling interests', v.noncontrollingInterest, 'USD']
    ];
    const urls = collectURLs([v.sharesSource, v.sharesSourceUrl, v.sourceUrl, v.preferredSource, t.sources, v.sources]);
    const notes = [...(v.notes || []), ...(t.notes || []), v.debtBasis, v.equityBasis, v.priceBasisNote].filter(Boolean);
    return '<details class="valuation-company-detail"><summary>' + escape(c.ticker) + ': exact inputs and filing sources</summary><p>Trailing twelve months (TTM) ending ' + escape(day(t.end)) + '. Share count dated ' + escape(day(v.sharesDate)) + '.</p>' +
      (v.shareClassBasis ? '<p>' + escape(v.shareClassBasis) + '</p>' : '') +
      '<div class="valuation-table-scroll" tabindex="0" aria-label="' + escape(c.ticker) + ' exact valuation inputs"><table><thead><tr><th scope="col">Input</th><th scope="col">Exact value</th><th scope="col">Unit</th></tr></thead><tbody>' +
      values.map(([label, value, unit]) => '<tr><th scope="row">' + escape(label) + '</th><td>' + escape(exact(value)) + '</td><td>' + unit + '</td></tr>').join('') + '</tbody></table></div>' +
      (notes.length ? '<ul>' + [...new Set(notes)].map(note => '<li>' + escape(note) + '</li>').join('') + '</ul>' : '') +
      (urls.length ? '<p class="valuation-source-links">' + urls.map((url, i) => '<a href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">Filing source ' + (i + 1) + '</a>').join(' · ') + '</p>' : '<p>Source detail is unavailable; no missing financial input has been estimated.</p>') + '</details>';
  }

  function renderResults() {
    if (!state.element || !state.data) return;
    const companies = state.data.companies || {}, computed = {};
    TICKERS.forEach(ticker => { computed[ticker] = compute(companies[ticker], state.prices[ticker]); });
    const body = state.element.querySelector('[data-valuation-results]');
    body.innerHTML = METRICS.map(([key, label, type]) => '<tr><th scope="row">' + label + '</th>' + TICKERS.map(ticker => '<td data-valuation-value="' + ticker + '-' + key + '">' + display(computed[ticker][key], type) + '</td>').join('') + '</tr>').join('');
    for (const ticker of TICKERS) {
      const target = state.element.querySelector('[data-valuation-mode="' + ticker + '"]');
      const result = computed[ticker];
      target.textContent = result.reason || (state.manual.has(ticker) ? 'Your price scenario. Filing inputs stay fixed.' : 'Ratios use the dated closing price above.');
      const input = state.element.querySelector('[data-valuation-price="' + ticker + '"]');
      input.setAttribute('aria-invalid', String(parsePrice(input.value) === null));
    }
    const chart = state.element.querySelector('[data-valuation-chart]');
    const yields = TICKERS.map(ticker => ({ ticker, value: computed[ticker].fcfYield.value }));
    const valid = yields.filter(row => finite(row.value));
    if (!valid.length) { chart.innerHTML = '<p>Load a validated closing price or enter a price scenario to compare cash yields. A verified share-count basis is also required.</p>'; return; }
    const min = Math.min(0, ...valid.map(row => row.value)), max = Math.max(0, ...valid.map(row => row.value));
    const span = max - min || 1, padding = span * 0.1, low = min < 0 ? min - padding : 0, high = max > 0 ? max + padding : padding;
    const position = value => 100 * (value - low) / (high - low);
    const zero = position(0);
    chart.innerHTML = '<p class="valuation-chart-scale">Common scale: ' + number(low * 100) + '% to ' + number(high * 100) + '%. The vertical line marks zero.</p>' + yields.map(({ ticker, value }) => {
      const validValue = finite(value), start = validValue ? Math.min(zero, position(value)) : zero, width = validValue ? Math.abs(position(value) - zero) : 0;
      const pattern = ticker === 'GOOGL' ? 'background-image:repeating-linear-gradient(135deg,transparent 0,transparent 5px,rgba(255,255,255,.65) 5px,rgba(255,255,255,.65) 7px);' : ticker === 'AMZN' ? 'background-image:radial-gradient(rgba(255,255,255,.85) 1.5px,transparent 1.5px);background-size:7px 7px;' : '';
      return '<div class="valuation-yield-row"><strong class="valuation-yield-label" style="color:' + COLOURS[ticker] + '">' + ticker + '</strong><div class="valuation-yield-track" aria-hidden="true"><span class="valuation-zero" style="left:' + zero + '%"></span>' + (validValue ? '<span class="valuation-yield-fill" style="background:' + COLOURS[ticker] + ';' + pattern + 'left:' + start + '%;width:' + width + '%"></span>' : '') + '</div><span class="valuation-yield-value">' + (validValue ? (value > 0 ? '+' : '') + number(value * 100) + '%' : 'N/A') + '</span></div>';
    }).join('');
  }

  function syncQuotes() {
    if (!state.element || !root.MarketPrices) return;
    const companies = state.data.companies || {};
    for (const ticker of TICKERS) {
      const quote = root.MarketPrices.rawQuote(ticker), instrument = root.MarketPrices.resolve(ticker);
      const check = instrument && instrument.ticker !== ticker ? { valid: false, message: 'The exact listed share class is not available; no substitute price is used.' } : quoteCheck(quote, instrument);
      state.quotes[ticker] = quote; state.checks[ticker] = check;
      const latest = state.element.querySelector('[data-valuation-latest="' + ticker + '"]');
      const source = safeURL(quote && quote.sourceUrl);
      const filingDate = latestFilingDate(companies[ticker]);
      const predatesFiling = check.valid && filingDate && quote.date < filingDate;
      latest.innerHTML = check.valid ? '<strong title="Exact source close: USD ' + escape(String(quote.close)) + '" aria-label="Source closing price USD ' + escape(String(quote.close)) + ', displayed to two decimals">$' + escape(number(quote.close, 2)) + '</strong> · close ' + escape(day(quote.date)) + '<br>' + escape(check.message) + (source ? ' <a href="' + escape(source) + '" target="_blank" rel="noopener noreferrer">' + escape(quote.sourceLabel || 'Price source') + '</a>' : '') + (predatesFiling ? '<br><strong>Date mismatch:</strong> this close predates the latest filing (' + escape(day(filingDate)) + '). These ratios use newer information than investors had on the price date.' : '') : escape(check.message);
      latest.classList.toggle('is-dated', !!check.stale);
      const blocked = !compute(companies[ticker], check.valid ? quote.close : null).basisVerified;
      const canUse = check.valid && !blocked;
      state.element.querySelector('[data-valuation-reset="' + ticker + '"]').disabled = !canUse;
      if (!state.manual.has(ticker)) {
        state.prices[ticker] = canUse ? quote.close : null;
        state.element.querySelector('[data-valuation-price="' + ticker + '"]').value = canUse ? String(quote.close) : '';
      }
    }
    state.element.querySelector('[data-valuation-reset-all]').disabled = !TICKERS.some(ticker => state.checks[ticker] && state.checks[ticker].valid && compute(companies[ticker], state.quotes[ticker].close).basisVerified);
    renderResults();
  }

  async function refresh(force = true) {
    if (state.refreshing || !state.element) return;
    const status = state.element.querySelector('[data-price-status]');
    if (!root.MarketPrices || typeof root.MarketPrices.refresh !== 'function') { status.textContent = 'The closing-price service could not load. You can still enter a price scenario using the verified filing inputs.'; renderResults(); return; }
    state.refreshing = true;
    const button = state.element.querySelector('[data-valuation-refresh]'); button.disabled = true;
    status.textContent = 'Checking the validated closing-price feed…';
    try {
      await root.MarketPrices.refresh(force);
      // A cached no-op refresh does not repaint the shared service status itself.
      if (root.MarketPrices.instruments && root.MarketPrices.instruments().length && root.MarketPrices.mount) root.MarketPrices.mount();
      syncQuotes();
    }
    catch (_) { status.textContent = 'The price refresh failed. Any retained dated close is identified above; your price scenarios are unchanged.'; }
    finally { state.refreshing = false; button.disabled = false; }
  }

  function mount(data = root.Group6Data, target) {
    const element = target || root.document && root.document.getElementById('valuation-tool');
    if (!element) return false;
    if (!data || !data.companies) { element.innerHTML = '<p>The filing dataset could not load. Valuation ratios are unavailable.</p>'; return false; }
    if (state.element === element && state.data === data && element.dataset.valuationMounted === 'true') return true;
    state.element = element; state.data = data; state.manual.clear(); state.prices = {};
    element.dataset.valuationMounted = 'true';
    element.innerHTML = '<div class="valuation-intro"><h3>What changes when the share price changes?</h3><p>Use the latest available daily close, or type a price you want to test. The filing numbers stay fixed. A price scenario is not a forecast of future earnings or investment returns.</p></div>' +
      '<div class="valuation-toolbar"><button type="button" data-valuation-refresh>Refresh closing prices</button><button type="button" data-valuation-reset-all disabled>Restore all closing prices</button><p class="valuation-status" role="status" data-price-status>Connecting to the shared closing-price feed…</p></div>' +
      '<div class="valuation-grid">' + TICKERS.map(ticker => { const c = data.companies[ticker] || { ticker, name: ticker }; return '<article class="valuation-card"><h4><span style="color:' + COLOURS[ticker] + '">' + ticker + '</span> · ' + escape(c.name) + '</h4><p class="valuation-period">TTM to ' + escape(day(c.ttm && c.ttm.end)) + ' · shares dated ' + escape(day(c.valuation && c.valuation.sharesDate)) + '</p><p class="valuation-quote" data-valuation-latest="' + ticker + '">Closing price not loaded.</p><label for="valuation-price-' + ticker + '">Price to test (USD per share)</label><input type="number" inputmode="decimal" min="0" step="any" id="valuation-price-' + ticker + '" data-valuation-price="' + ticker + '" aria-describedby="valuation-mode-' + ticker + '" placeholder="Enter a positive price"><button type="button" data-valuation-reset="' + ticker + '" disabled>Use closing price</button><p id="valuation-mode-' + ticker + '" class="valuation-mode" data-valuation-mode="' + ticker + '"></p></article>'; }).join('') + '</div>' +
      '<figure class="valuation-chart"><h4>Cash left after cash capex, for each $100 of share value</h4><div data-valuation-chart></div><figcaption>Cash yield = trailing twelve-month operating cash flow minus gross cash capital expenditure, divided by the common share market value. A negative bar means capital spending exceeded operating cash flow. Compare the business model and lease treatment alongside the yield; this is not a dividend yield. Financial periods: ' + TICKERS.map(ticker => ticker + ' to ' + day(data.companies[ticker] && data.companies[ticker].ttm && data.companies[ticker].ttm.end)).join('; ') + '. Source: the exact filing inputs below and each dated price source above.</figcaption></figure>' +
      '<div class="valuation-table-scroll" tabindex="0" aria-label="Valuation ratios for five companies"><table class="valuation-results"><caption>Price-sensitive ratios · USD · trailing twelve-month filing inputs</caption><thead><tr><th scope="col">Measure</th>' + TICKERS.map(ticker => '<th scope="col">' + ticker + '</th>').join('') + '</tr></thead><tbody data-valuation-results></tbody></table></div>' +
      '<p class="valuation-note">N/A means a necessary input or share-class basis is unavailable. N/M means a multiple has a zero or negative denominator. Negative cash yields remain visible. Figures shown to two decimals; calculations retain the source precision. These are whole-company comparisons, not standalone AI valuations.</p>' +
      '<details class="valuation-methods"><summary>How the ratios work and where the inputs come from</summary><p>Market value = your price × verified outstanding common shares. Price / earnings uses earnings attributable to common shareholders. Other price multiples divide this market value by the relevant trailing twelve-month flow or latest common book equity. Enterprise value = common share market value + net debt + preferred equity carrying value + noncontrolling interests. This is a filing-based proxy: carrying values can differ from market values, and later capital actions may not yet be reflected. See each company’s share-class and cash-basis notes before comparing.</p><p>Closing prices refresh when this page loads, when you press Refresh, and every five minutes while the page is visible. The underlying source provides daily closes, not intraday prices. Source approval and file-integrity checks are enforced by the shared price service. Financial denominators remain the dated, reviewed dataset shown below.</p>' + TICKERS.map(ticker => companyDetails(data.companies[ticker])).join('') + '</details>';
    element.addEventListener('input', event => {
      const input = event.target.closest('[data-valuation-price]'); if (!input || !element.contains(input)) return;
      const ticker = input.dataset.valuationPrice; state.manual.add(ticker); state.prices[ticker] = parsePrice(input.value); renderResults();
    });
    element.addEventListener('click', event => {
      if (event.target.closest('[data-valuation-refresh]')) { refresh(true); return; }
      const reset = event.target.closest('[data-valuation-reset]');
      if (reset) { state.manual.delete(reset.dataset.valuationReset); syncQuotes(); return; }
      if (event.target.closest('[data-valuation-reset-all]')) { state.manual.clear(); syncQuotes(); }
    });
    renderResults(); refresh(true);
    if (!state.timer && root.setInterval) state.timer = root.setInterval(() => { if (!root.document.hidden && state.element && state.element.isConnected) refresh(false); }, 300000);
    return true;
  }

  const api = { compute, quoteCheck, parsePrice, latestFilingDate, mount, refresh };
  root.Group6Valuation = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.document) {
    root.document.addEventListener('market-prices-updated', syncQuotes);
    root.document.addEventListener('visibilitychange', () => { if (!root.document.hidden && state.element) refresh(false); });
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', () => mount()); else mount();
  }
})(typeof window !== 'undefined' ? window : globalThis);
