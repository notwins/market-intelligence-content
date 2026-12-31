'use strict';
(() => {
  // Reuse the pricing chart's tests for reported, reconciled USD fixed-rate quotes.
  // Return original transaction references so IDs remain valid in the terms viewer.
  const eligible = new Set(quoted.filter(sameDeal));
  const byFiling = new Map();
  for (const x of eligible) {
    if (!x.url) continue;
    if (!byFiling.has(x.url)) byFiling.set(x.url, []);
    byFiling.get(x.url).push(x);
  }
  const byId = id => /^\d+$/.test(String(id)) ? rows[Number(id)] : undefined;
  const records = id => Array.from($(id).querySelectorAll('tr[data-id]'), tr => byId(tr.dataset.id));
  const inspecting = () => $('covDetails').open && !$('covInspect').hidden;
  const filing = link => byFiling.get(link?.getAttribute('href')) || [];
  function evidence() {
    const links = document.querySelectorAll('#evidence [data-section]:not([hidden]) .sheet a[href]');
    return Array.from(links, link => {
      const hits = filing(link).filter(x => x.tenor >= 9.5 && x.tenor < 10.5);
      return hits.length === 1 ? hits[0] : undefined;
    });
  }
  function gallery() {
    const list = filing($('secOriginal'));
    const quote = $('gallery-find').querySelector('.yieldText');
    if (!quote) {
      // The expanded maturity schedule is the sole multi-tranche gallery view.
      if ($('sheetSchedule').hidden || !$('scanImage').getAttribute('src')?.endsWith('nvda-full.webp')) return [];
      return list.slice().sort((a, b) => a.tenor - b.tenor);
    }
    const hits = list.filter(x => x.issueYield === Number.parseFloat(quote.title));
    return hits.length === 1 ? hits : [];
  }
  function selection(key, target) {
    switch (key) {
      case 'annual': return target == null ? samples : years.find(y => y.year === Number(target))?.a || [];
      case 'deals': return plotDeals;
      case 'curve': return records('curveRows');
      case 'matched': return Array.from($('pairedBody').rows, tr =>
        Array.from(tr.querySelectorAll('[data-terms]'), b => byId(b.dataset.terms)).find(x => x?.year === 2026)
      );
      case 'evidence': return evidence();
      case 'gallery': return gallery();
      case 'archive': return data;
      case 'coverage': return inspecting() ? records('covRows') : data;
      case 'row': return [byId(target)];
      default: return [];
    }
  }
  function sources() {
    const term = val('focusyear') + ' · ' + val('maturity') + 'Y';
    const pair = document.querySelector('#evidence [data-pair][aria-pressed="true"]')?.textContent;
    const shift = document.querySelector('#matched [data-shift][aria-pressed="true"]')?.textContent;
    return [
      ['annual', 'Timeline', term + ' · ' + nameOf('population')],
      ['deals', 'Company pricing', term + ' · Current chart page'],
      ['curve', 'Maturities', val('curveTicker') + ' · ' + nameOf('curveSale')],
      ['matched', 'Matched companies', '2026 issues · ' + shift],
      ['evidence', 'Issuer history', pair + ' · 2021 and 2026'],
      ['gallery', 'SEC pricing sheet', $('scanHeading').textContent],
      ['archive', 'Issuance records', 'All filtered tranches'],
      ['coverage', 'Data coverage', inspecting() ? 'Current inspection page' : 'All filtered tranches']
    ].map(([key, label, scope]) => {
      const list = selection(key);
      const count = list.reduce((n, x) => n + Number(eligible.has(x)), 0);
      return {key, label, scope, count, total: list.length};
    });
  }
  window.bondScenarios = Object.freeze({
    sources,
    rows: (key, target) => selection(key, target).filter(x => eligible.has(x))
  });
})();
