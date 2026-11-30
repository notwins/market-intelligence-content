(() => {
  'use strict';

  const assetBase = 372.188;
  const salesBase = 115.844;
  const navys = ['#254e73','#4b759b','#768faf'];
  const greens = ['#0e6857','#288773','#7db5a9'];
  const purples = ['#694d89','#8a70a7','#ada0c4'];
  const oranges = ['#a85227','#c77f49','#dfab78'];
  const neutrals = ['#516478','#8495a5','#b9c5cf'];

  const item = (id, label, value, color, note, children = []) => ({id, label, value, color, note, children});
  const assets = item('assets', 'Total assets', assetBase, navys[0],
    'Everything NVIDIA records as having value on 25 October 2026. Which slice do you want to open?', [
      item('receivables','Unpaid customer balances',81.033,oranges[0],'Money customers still owed NVIDIA. Some bills may still be within their terms.', [
        item('top-buyers','Two largest customers',81.033 * .35,oranges[0],'Together they account for 35% of the unpaid balance. NVIDIA disclosed each share, so the dollar figures here are estimates.', [
          item('buyer-one','Largest customer',81.033 * .18,oranges[1],'NVIDIA reported 18% of all unpaid customer balances for this buyer.'),
          item('buyer-two','Second-largest customer',81.033 * .17,navys[1],'NVIDIA reported 17% of all unpaid customer balances for this buyer.')
        ]),
        item('other-buyers','All other customers',81.033 * .65,neutrals[1],'The remaining 65% spread across other customers. A breakdown is undisclosed.')
      ]),
      item('inventory','Inventory',39.724,greens[0],'Materials, products being built and finished stock, carried at cost subject to write-downs.', [
        item('unfinished','Materials and unfinished stock',33.569,greens[0],'Most inventory value was still in materials or the production line.', [
          item('raw','Raw materials',15.802,greens[1],'Inputs such as parts or materials used to make products.'),
          item('work','Work in process',17.767,navys[1],'Products under construction.')
        ]),
        item('finished','Finished goods',6.155,oranges[1],'Completed goods. NVIDIA had $8.8bn in January 2026 and $6.2bn in October.')
      ]),
      item('private-investments','Investments with limited trading',65.528,purples[0],'Non-marketable securities. Changes in equity holdings can flow through Other income.', [
        item('private-equity','Non-market-traded equity',61.650,purples[0],'Reported non-marketable equity holdings. The report does not assign a loss rate to them.'),
        item('other-private','Other non-marketable securities',3.878,neutrals[1],'The rest of the non-marketable securities balance.')
      ]),
      item('cash-holdings','Cash and marketable debt holdings',53.512,navys[0],'Cash plus marketable debt NVIDIA holds as an investment.', [
        item('cash','Cash and cash equivalents',29.089,navys[1],'Cash on hand or very short-term investments.'),
        item('marketable-debt','Marketable debt holdings',24.423,greens[1],'Debt securities held by NVIDIA.')
      ]),
      item('public-investments','Current public equity investments',44.219,purples[1],'Public securities reported under current assets. Restricted long-term public equity is included in other assets.'),
      item('property','Property and leased assets',25.610,navys[2],'Equipment, property and the right to use leased space.',[
        item('plant','Property and equipment',19.227,navys[1],'Property and equipment after depreciation.'),
        item('lease-assets','Operating lease assets',6.383,greens[2],'The recorded right to use leased property.')
      ]),
      item('intangibles','Goodwill and other intangible assets',30.507,neutrals[0],'Business value from acquisitions and other intangible rights.', [
        item('goodwill','Goodwill',26.451,neutrals[0],'Acquired business value above separately measured net assets.'),
        item('intangible-other','Other intangible assets',4.056,navys[1],'Separately recorded intangible rights.')
      ]),
      item('asset-other','Tax, prepayments and other assets',32.055,neutrals[1],'Other balance-sheet lines grouped for this view.', [
        item('tax-assets','Deferred tax assets',11.383,navys[1],'Tax benefits expected to be used later, subject to accounting rules.'),
        item('prepaid','Prepayments and other current assets',3.506,greens[1],'Amounts already paid and other short-term assets.'),
        item('other-asset-line','Other longer-term assets',17.166,neutrals[1],'Includes restricted long-term publicly held equity.')
      ])
    ]);
  const commitments = item('commitments', 'Main future commitments', 518, oranges[0],
    'Amounts NVIDIA reported in its main future schedule. The additional $32bn in conditional cloud deals and the $118bn guarantee ceiling have their own disclosures.', [
      item('supply','Supply and capacity',390,oranges[0],'Future supplier payments for items such as parts and manufacturing capacity.', [
        item('near-supply','Through FY2028',272,oranges[0],'About 70% of the supply schedule is expected by the end of FY2028.', [
          item('fy27','Rest of FY2027',69,oranges[2],'The remainder of NVIDIA’s current company year.'),
          item('fy28','FY2028',203,navys[1],'The largest payment period in the schedule.')
        ]),
        item('later-supply','FY2029 onward',118,navys[1],'Future supply commitments after FY2028. This happens to be the same dollar amount as the separately disclosed guarantee ceiling.', [
          item('fy29','FY2029',92,navys[0],'The first company year in this group.'),
          item('fy30','FY2030',10,greens[1],'Expected payments during FY2030.'),
          item('fy31','FY2031',8,purples[1],'Expected payments during FY2031.'),
          item('fy32','FY2032 onward',8,neutrals[1],'The rest of the schedule.')
        ])
      ]),
      item('cloud-services','Cloud services',28,greens[0],'Future cloud services NVIDIA plans to buy. The additional conditional cloud-provider deals sit outside this schedule.'),
      item('data-leases','Data-centre leases yet to start',74,navys[1],'Future lease payments for leases that had not started.'),
      item('equity-commitments','Future equity investments',20,purples[0],'Investment commitments, subject to terms. Distinct from holdings already recorded in assets.'),
      item('capital','Equipment and other capital spending',6,neutrals[1],'Future spending on longer-lived assets.')
    ]);
  const guarantees = item('guarantees', 'Maximum guarantee exposure', 118, oranges[0],
    'The maximum gross amount NVIDIA says it could owe under the disclosed guarantees. It reported zero payments through its November disclosure.', [
      item('sb-energy','SB Energy / OpenAI site',105,oranges[0],'Support for leases at the SB Energy site. The first phase is expected in FY2029.'),
      item('other-guarantees','Other guarantees',13,purples[0],'Other disclosed support for facilities and equipment.', [
        item('systems','Power and systems',9.5,navys[1],'Credit support tied to power and equipment.'),
        item('land','Land, power and shells',3.5,greens[1],'Credit support tied to cloud-provider facility leases.')
      ])
    ]);
  const sales = item('sales', 'October-quarter sales', salesBase, navys[0],
    'Sales for the three months to 25 October. This pie shows which business produced the sales.', [
      item('data-center','Data Center',107.6,navys[0],'About 93% of quarterly sales. NVIDIA did not disclose the share that a TSMC interruption, licensing issue or financed buyer could affect.', [
        item('hyperscale','Hyperscale',60.1,navys[1],'Sales linked to very large cloud and internet operators. Figures as disclosed to the nearest $0.1bn.'),
        item('ai-cloud','AI Clouds, Industrial & Enterprise',47.5,greens[1],'A broad sales category that includes a range of buyers. It gives no measure of financially weak customers.')
      ]),
      item('edge','Edge Computing',salesBase - 107.6,greens[0],'About $8.2bn, the rest of quarterly sales at the disclosed scale.')
    ]);
  const groups = {
    assets: {root: assets, path: ['inventory','unfinished'], source: 's3'},
    commitments: {root: commitments, path: ['supply','near-supply'], source: 's2'},
    sales: {root: sales, path: ['data-center'], source: 's2'},
    guarantees: {root: guarantees, path: ['other-guarantees'], source: 's2'}
  };
  const money = new Intl.NumberFormat('en-US', {maximumFractionDigits: 1});
  const formatMoney = value => '$' + money.format(value) + 'bn';
  const formatShare = (value, base) => (100 * value / base).toFixed(1) + '%';
  const explorer = document.getElementById('pie-explorer');
  const trails = document.getElementById('pie-trail');
  const chartList = document.getElementById('pie-charts');
  const context = document.getElementById('pie-selection');
  const source = document.getElementById('pie-detail-source');
  let group = 'assets';
  let selection = [...groups[group].path];

  function element(tag, className = '', text = '') {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }

  function lookup(path) {
    const nodes = [groups[group].root];
    for (const key of path) {
      const child = nodes.at(-1).children.find(candidate => candidate.id === key);
      if (!child) break;
      nodes.push(child);
    }
    return nodes;
  }

  function chart(node, next, level, parent) {
    const card = element('section', 'pie-panel');
    const heading = element('h3', '', node.label);
    card.append(heading);
    const scale = parent ? formatShare(node.value, parent.value) + ' of ' + parent.label : '100% of this chart’s starting total';
    card.append(element('p', 'pie-base', scale));
    let start = 0;
    const segments = node.children.map(child => {
      const end = start + 100 * child.value / node.value;
      const segment = child.color + ' ' + start.toFixed(5) + '% ' + end.toFixed(5) + '%';
      start = end;
      return segment;
    });
    const visual = element('div','pie-dial');
    visual.style.background = 'conic-gradient(' + segments.join(', ') + ')';
    visual.setAttribute('aria-hidden','true');
    visual.addEventListener('click', event => {
      const rect = visual.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      const radius = Math.hypot(x, y) / (rect.width / 2);
      if (radius < .64 || radius > 1) return;
      const position = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1 * node.value;
      let cumulative = 0;
      const child = node.children.find(slice => {
        cumulative += slice.value;
        return position < cumulative;
      });
      if (child) selectSlice(level, child.id);
    });
    const center = element('div','pie-center');
    center.append(element('strong','',formatMoney(node.value)),element('span','','Whole pie'));
    visual.append(center);
    card.append(visual);

    const legend = element('ul','pie-list');
    for (const child of node.children) {
      const row = element('li');
      const control = element('button','pie-slice');
      control.type = 'button';
      control.dataset.level = String(level);
      control.dataset.slice = child.id;
      control.setAttribute('aria-pressed', String(child === next));
      control.setAttribute('aria-label', child.label + ', ' + formatMoney(child.value) + ', ' + formatShare(child.value,node.value) + ' of ' + node.label + (child.children.length ? ', open breakdown' : ', read details'));
      const swatch = element('span','pie-swatch');
      swatch.style.backgroundColor = child.color;
      swatch.setAttribute('aria-hidden','true');
      const label = element('span','pie-label',child.label);
      const value = element('span','pie-value',formatMoney(child.value));
      value.append(element('small','',formatShare(child.value,node.value)));
      control.append(swatch,label,value);
      row.append(control);
      legend.append(row);
    }
    card.append(legend);
    return card;
  }

  function render(focusSlice) {
    const root = groups[group].root;
    const chosen = lookup(selection);
    selection = chosen.slice(1).map(node => node.id);
    explorer.querySelectorAll('[data-pie-group]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.pieGroup === group));
    });
    trails.replaceChildren(...chosen.map(node => element('li','',node.label)));
    const charts = chosen.filter(node => node.children.length).slice(0,3);
    chartList.replaceChildren(...charts.map((node, index) => chart(node,chosen[index+1],index,chosen[index-1])));
    chartList.dataset.count = String(charts.length);
    const active = chosen.at(-1);
    const relative = active === root ? '' : ' · ' + formatShare(active.value,root.value) + ' of ' + root.label;
    context.replaceChildren(element('strong','',active.label + ' · ' + formatMoney(active.value) + relative), element('span','',active.note));
    source.href = '#' + groups[group].source;
    if (focusSlice) chartList.querySelector('[data-level="' + focusSlice.level + '"][data-slice="' + focusSlice.id + '"]')?.focus({preventScroll:true});
  }

  function selectSlice(level, id) {
    selection = [...selection.slice(0,level),id];
    const chosen = lookup(selection).at(-1);
    if (chosen.children.length && level < 2 && chosen.children[0].children.length) selection.push(chosen.children[0].id);
    render({level,id});
  }

  explorer.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.pieGroup) {
      group = button.dataset.pieGroup;
      selection = [...groups[group].path];
      render();
    } else if (button.dataset.slice) {
      selectSlice(Number(button.dataset.level), button.dataset.slice);
    }
  });

  document.querySelectorAll('[data-open-pie]').forEach(link => link.addEventListener('click', () => {
    const [target, ...path] = link.dataset.openPie.split('/');
    group = target;
    selection = path;
    render();
  }));

  const technical = document.getElementById('technical-report');
  const hubReturn = new URLSearchParams(location.search).get('mih-section-return');
  if (hubReturn === '/market-intelligence-hub/nvda-history.html') {
    const target = new URL(technical.href);
    target.searchParams.set('mih-section-return',hubReturn);
    technical.href = target.href;
  }
  document.querySelector('[data-print-report]').addEventListener('click', () => {
    print();
  });
  render();
})();
