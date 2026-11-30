/* Group 10: explicit annual-EPS scenarios and the approved daily-close feed. */
(function (root) {
  'use strict';
  const BASE = 'https://raw.githubusercontent.com/notwins/market-intelligence-hub/market-prices/';
  const ISSUERS = Object.freeze({
    NVDA: { id: 'nvda', name: 'NVIDIA', eps: '4.90', fiscal: 'FY2026', end: '2026-01-25', basis: 'As filed, after the June 2024 share split.', source: 'https://www.sec.gov/Archives/edgar/data/1045810/000104581026000021/nvda-20260125.htm' },
    PLTR: { id: 'pltr', name: 'Palantir', eps: '0.63', fiscal: 'FY2025', end: '2025-12-31', basis: 'GAAP diluted earnings attributable to common shareholders.', source: 'https://www.sec.gov/Archives/edgar/data/1321655/000132165526000011/pltr-20251231.htm' },
    NOW: { id: 'now', name: 'ServiceNow', eps: '1.67', fiscal: 'FY2025', end: '2025-12-31', basis: 'As filed, after the December 2025 five-for-one share split.', source: 'https://www.sec.gov/Archives/edgar/data/1373715/000137371526000007/now-20251231.htm' },
    CRM: { id: 'crm', name: 'Salesforce', eps: '7.80', fiscal: 'FY2026', end: '2026-01-31', basis: 'GAAP diluted earnings per share.', source: 'https://www.sec.gov/Archives/edgar/data/1108524/000110852426000060/crm-20260131.htm' }
  });

  // Decimal strings are never converted to binary floating point for arithmetic.
  function decimal(value) {
    const text = String(value).trim();
    if (!/^\d{1,18}(?:\.\d{1,18})?$/.test(text)) throw new Error('Use a positive decimal, with up to 18 digits before and after the decimal point.');
    const parts = text.split('.');
    return { n: BigInt(parts.join('')), scale: (parts[1] || '').length };
  }
  function multiply(a, b) { return { n: a.n * b.n, scale: a.scale + b.scale }; }
  function subtract(a, b) {
    const scale = Math.max(a.scale, b.scale);
    return { n: a.n * 10n ** BigInt(scale - a.scale) - b.n * 10n ** BigInt(scale - b.scale), scale };
  }
  function exact(value, minFraction = 0) {
    const negative = value.n < 0n;
    let digits = (negative ? -value.n : value.n).toString().padStart(value.scale + 1, '0');
    let whole = value.scale ? digits.slice(0, -value.scale) : digits;
    let fraction = value.scale ? digits.slice(-value.scale).replace(/0+$/, '') : '';
    fraction = fraction.padEnd(minFraction, '0');
    whole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (negative ? '−' : '') + whole + (fraction ? '.' + fraction : '');
  }
  function exactJson(text) {
    // Match complete quoted strings first, so dates and source names are untouched.
    JSON.parse(text); // Validate the original JSON grammar before preserving numeric lexemes.
    return JSON.parse(text.replace(/"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g, token => token[0] === '"' ? token : JSON.stringify(token)));
  }
  function validDate(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value + 'T00:00:00Z')) && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
  }
  function reference(ref) {
    if (!ref || typeof ref.path !== 'string' || !/^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.json$/.test(ref.path) || !/^[a-f0-9]{64}$/.test(ref.sha256) || !Number.isSafeInteger(ref.bytes) || ref.bytes < 1 || ref.bytes > 2000000) throw new Error('The closing-price file reference failed validation.');
    return ref;
  }
  function safeHttps(value) {
    try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : ''; } catch (_) { return ''; }
  }
  async function request(path, controller, cache) {
    const response = await root.fetch(BASE + path, { cache, signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error('The closing-price service is unavailable.');
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > 2000000) throw new Error('The closing-price response exceeded its permitted size.');
    return bytes;
  }
  async function verified(ref, controller) {
    reference(ref);
    const bytes = await request(ref.path, controller, 'force-cache');
    if (bytes.byteLength !== ref.bytes) throw new Error('The closing-price file size failed validation.');
    const actual = Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256', bytes)), byte => byte.toString(16).padStart(2, '0')).join('');
    if (actual !== ref.sha256) throw new Error('The closing-price integrity check failed.');
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  function validateFeed(manifest, registry, snapshot, now) {
    if (manifest.schema_version !== 1 || manifest.mode !== 'daily_close' || manifest.public_display_approved !== true || typeof manifest.public_display_basis !== 'string' || !manifest.public_display_basis.trim() || !Number.isSafeInteger(manifest.count) || manifest.count < 4 || manifest.count > 10000) throw new Error('The feed is not an approved daily-close snapshot.');
    if (!Number.isFinite(Date.parse(manifest.generated_at)) || Date.parse(manifest.generated_at) > now + 300000) throw new Error('The feed timestamp failed validation.');
    if (!Array.isArray(registry.instruments) || registry.instruments.length !== manifest.count || new Set(registry.instruments.map(item => item.id)).size !== manifest.count || !snapshot.quotes || Object.keys(snapshot.quotes).length !== manifest.count || snapshot.generated_at !== manifest.generated_at || snapshot.schema_version !== '1') throw new Error('The closing-price snapshot and instrument register do not agree.');
    const quotes = Object.create(null);
    for (const [ticker, issuer] of Object.entries(ISSUERS)) {
      const matches = registry.instruments.filter(item => item.ticker === ticker);
      if (matches.length !== 1) continue;
      const item = matches[0], q = snapshot.quotes[issuer.id];
      if (item.id !== issuer.id || item.currency !== 'USD' || item.asset_type !== 'equity' || item.basis !== 'source_close_not_total_return' || !q || !validDate(q.date) || q.date < issuer.end || Date.parse(q.date + 'T00:00:00Z') > now || typeof q.close !== 'string') continue;
      let amount;
      try { amount = decimal(q.close); } catch (_) { continue; }
      if (amount.n <= 0n) continue;
      quotes[ticker] = { amount, date: q.date, status: String(q.status || 'unknown'), source: safeHttps(item.history_url), provider: String(item.provider || 'Approved closing-price feed') };
    }
    return quotes;
  }

  function start() {
    const host = root.document?.getElementById('valuation-tool');
    if (!host) return;
    const find = id => host.querySelector('#' + id);
    const company = find('valuation-company'), multiple = find('valuation-multiple'), comparison = find('valuation-comparison-price');
    const refresh = find('valuation-refresh'), status = find('valuation-price-status'), quoteLine = find('valuation-market-close');
    const sourceLink = find('valuation-price-source'), earningsLink = find('valuation-earnings-source');
    const result = find('valuation-result'), difference = find('valuation-difference'), inputError = find('valuation-input-error');
    let quotes = Object.create(null), loading = false, error = '', loadedAt = '', feedAt = '';
    const timestamp = value => new Date(value).toLocaleString('en-GB', { timeZone: 'Asia/Singapore', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) + ' SGT';
    function render() {
      const ticker = company.value, issuer = ISSUERS[ticker];
      if (!issuer) return;
      const q = quotes[ticker], old = q && Date.now() - Date.parse(q.date + 'T23:59:59Z') > 7 * 86400000;
      const usable = q && q.status === 'provider_checked' && !old;
      find('valuation-eps').textContent = 'USD ' + issuer.eps;
      find('valuation-eps-period').textContent = ticker + ' · ' + issuer.fiscal + ' ended ' + issuer.end;
      find('valuation-share-basis').textContent = issuer.basis;
      earningsLink.href = issuer.source;
      earningsLink.textContent = ticker + ' annual filing';
      quoteLine.textContent = q ? ticker + ' · USD ' + exact(q.amount, 2) + ' per share · market close ' + q.date : ticker + ' · no validated USD closing quote loaded.';
      sourceLink.hidden = !q?.source;
      if (q?.source) { sourceLink.href = q.source; sourceLink.textContent = q.provider + ' price source'; }
      const dateNote = loadedAt ? ' Snapshot generated ' + timestamp(feedAt) + '; fetched ' + timestamp(loadedAt) + '.' : '';
      if (loading) status.textContent = 'Checking the approved daily-close feed…' + (q ? ' Existing displayed observation remains dated.' : '');
      else if (error) status.textContent = error + (q ? ' The last validated snapshot is retained.' : ' Enter your own comparison price to use the scenario without the feed.') + dateNote;
      else if (!q) status.textContent = 'A validated USD quote for this exact listing is unavailable.' + dateNote;
      else if (q.status !== 'provider_checked') status.textContent = 'Source status: ' + q.status.replace(/_/g, ' ') + '. Automatic comparison is disabled; the retained observation is shown for context.' + dateNote;
      else if (old) status.textContent = 'This closing observation is more than seven calendar days old. Automatic comparison is disabled; enter a comparison price or refresh.' + dateNote;
      else status.textContent = 'Daily closing observation; this is not a real-time quote.' + dateNote;
      refresh.disabled = loading;
      multiple.setAttribute('aria-invalid', 'false');
      comparison.setAttribute('aria-invalid', 'false');
      inputError.textContent = '';
      result.textContent = 'Enter your chosen P/E multiple.';
      difference.textContent = 'The USD difference will appear after a scenario is entered.';
      find('valuation-multiple-display').textContent = multiple.value.trim() ? 'Check input' : 'Your choice';
      find('valuation-formula-result').textContent = 'Illustrative price';
      let multipleValue = null, comparisonValue = null;
      const issues = [];
      if (multiple.value.trim()) {
        try { multipleValue = decimal(multiple.value); if (multipleValue.n <= 0n) throw new Error(); }
        catch (_) { issues.push('P/E: enter a positive decimal, without commas, symbols or exponents.'); multiple.setAttribute('aria-invalid', 'true'); }
      }
      if (comparison.value.trim()) {
        try { comparisonValue = decimal(comparison.value); if (comparisonValue.n <= 0n) throw new Error(); }
        catch (_) { issues.push('Comparison price: enter a positive USD decimal, without commas, symbols or exponents.'); comparison.setAttribute('aria-invalid', 'true'); }
      }
      if (issues.length) { inputError.textContent = issues.join(' '); return; }
      if (!multipleValue) return;
      const illustrative = multiply(decimal(issuer.eps), multipleValue);
      find('valuation-multiple-display').textContent = exact(multipleValue) + '×';
      find('valuation-formula-result').textContent = 'USD ' + exact(illustrative, 2);
      result.textContent = 'USD ' + issuer.eps + ' annual diluted EPS × ' + exact(multipleValue) + ' = USD ' + exact(illustrative, 2) + ' illustrative price per share.';
      const chosen = comparisonValue || (usable ? q.amount : null);
      if (!chosen) {
        difference.textContent = 'The illustrative price is calculated. A valid comparison price is needed for the USD difference.';
        return;
      }
      const delta = subtract(illustrative, chosen), deltaText = (delta.n > 0n ? '+' : '') + exact(delta, 2);
      const basis = comparisonValue ? 'your USD ' + exact(chosen, 2) + ' scenario comparison price' : 'the USD ' + exact(chosen, 2) + ' daily close dated ' + q.date + (error ? ' from the retained snapshot' : '');
      difference.textContent = 'USD difference: ' + deltaText + ' per share versus ' + basis + '. This is a price gap, not a forecast or investment return.';
    }
    async function load() {
      if (loading) return;
      loading = true; error = ''; render();
      const controller = new AbortController();
      const timeout = root.setTimeout(() => controller.abort(), 15000);
      try {
        if (!root.crypto?.subtle) throw new Error('Secure price verification is unavailable in this browser.');
        const bytes = await request('manifest.json', controller, 'no-cache');
        const manifest = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
        if (manifest.public_display_approved !== true || manifest.schema_version !== 1 || manifest.mode !== 'daily_close') throw new Error('The feed is not an approved daily-close snapshot.');
        const [registryText, snapshotText] = await Promise.all([verified(manifest.register, controller), verified(manifest.latest, controller)]);
        const next = validateFeed(manifest, JSON.parse(registryText), exactJson(snapshotText), Date.now());
        quotes = next; feedAt = manifest.generated_at; loadedAt = new Date().toISOString();
      } catch (failure) {
        error = failure?.name === 'AbortError' ? 'The price check timed out.' : failure instanceof Error ? failure.message : 'The price check failed.';
      } finally { root.clearTimeout(timeout); loading = false; render(); }
    }
    company.addEventListener('change', () => { multiple.value = ''; comparison.value = ''; render(); });
    multiple.addEventListener('input', render);
    comparison.addEventListener('input', render);
    refresh.addEventListener('click', load);
    find('valuation-reset').addEventListener('click', () => { multiple.value = ''; comparison.value = ''; render(); multiple.focus(); });
    render(); load();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { decimal, multiply, subtract, exact, exactJson, reference, validateFeed, ISSUERS };
  if (root.document?.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', start, { once: true });
  else if (root.document) start();
})(typeof window !== 'undefined' ? window : globalThis);
