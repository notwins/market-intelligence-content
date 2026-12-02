(() => {
  'use strict';

  const auditedUrl = 'https://www.hdb.gov.sg/-/media/hdb-pulse/reports/annual-reports-and-financial-statements/HDB-Financial-Statements-for-the-year-ended-31st-March-2026.pdf';
  const metrics = {
    deficit: {
      title: 'Deficit before government grants and tax',
      maximum: 7,
      rows: [['Mar 2022', 4.342, true], ['Mar 2023', 5.365, true], ['Mar 2024', 6.764, true], ['Mar 2025', 6.339, true], ['Mar 2026', 4.696]],
      precision: 3,
      note: 'FY26’s deficit narrowed by 26%. The year’s provision expense for foreseeable losses on development and sale properties fell from S$4.48bn to S$3.21bn.',
      source: 'October 2025 IM, p. 38',
      url: 'https://links.sgx.com/1.0.0/prospectus-circulars/56008'
    },
    grants: {
      title: 'Grants recognised and cash grants received',
      maximum: 9,
      rows: [['FY25 · recognised', 6.35, true], ['FY26 · recognised', 4.73], ['FY25 · cash', 7.89, true], ['FY26 · cash', 6.83]],
      precision: 2,
      note: 'FY26 cash receipts exceeded grant income recognised. The year’s receipts included settlement of the prior-year grant receivable.',
      source: 'FY26 audited statements, Note 16',
      url: auditedUrl + '#page=50'
    },
    debt: {
      title: 'Outstanding borrowing by source',
      maximum: 50,
      rows: [['FY25 · government', 43.77, true], ['FY26 · government', 49.02], ['FY25 · bonds', 31.61, true], ['FY26 · bonds', 34.81], ['FY25 · banks', 4.50, true], ['FY26 · banks', 1.58]],
      precision: 2,
      note: 'Government loans were HDB’s largest borrowing source. Bonds are shown at face value, before issuance costs. Accrued interest is excluded.',
      source: 'FY26 audited statements, Note 19',
      url: auditedUrl + '#page=52'
    },
    maturities: {
      title: 'Loans due on demand or within one year',
      maximum: 15,
      rows: [['FY25 · carrying value', 11.82, true], ['FY26 · carrying value', 10.21], ['FY25 · contractual', 13.66, true], ['FY26 · contractual', 12.25]],
      precision: 2,
      note: 'Carrying value comes from the balance sheet. The contractual amounts show undiscounted payments, including interest, in the same time bucket.',
      source: 'FY26 audited statements, Note 4(e)',
      url: auditedUrl + '#page=36'
    }
  };

  const chart = document.querySelector('#finance-explorer');
  const chartControls = chart.querySelector('[data-chart-controls]');
  const metricButtons = [...chartControls.querySelectorAll('button')];

  function renderChart(key) {
    const { title, maximum, rows, precision, note, source, url } = metrics[key];
    chart.querySelector('[data-chart-title]').textContent = title;
    chart.querySelector('[data-chart-scale]').textContent = 'HDB Group · S$bn · 0 to ' + maximum + ' · latest year highlighted';
    chart.querySelector('[data-chart-note]').textContent = note;
    const sourceLink = chart.querySelector('[data-chart-source]');
    sourceLink.textContent = source;
    sourceLink.href = url;
    const bars = rows.map(([label, value, earlier]) => {
      const row = document.createElement('div');
      row.className = 'bar-row';
      const name = document.createElement('span');
      name.textContent = label;
      const track = document.createElement('span');
      track.className = 'bar-track';
      track.setAttribute('aria-hidden', 'true');
      const bar = document.createElement('span');
      bar.className = earlier ? 'bar' : 'bar latest';
      bar.style.width = (100 * value / maximum) + '%';
      track.append(bar);
      const amount = document.createElement('span');
      amount.className = 'bar-value';
      amount.textContent = value.toFixed(precision);
      row.append(name, track, amount);
      return row;
    });
    chart.querySelector('[data-chart-bars]').replaceChildren(...bars);
    metricButtons.forEach(button => button.setAttribute('aria-pressed', button.dataset.metric === key));
  }

  metricButtons.forEach(button => button.addEventListener('click', () => renderChart(button.dataset.metric)));
  renderChart('deficit');
  chartControls.hidden = false;

  const lab = document.querySelector('#bond-lab');
  const labControls = lab.querySelector('[data-bond-controls]');
  const price = lab.querySelector('#bond-price');
  const settlement = lab.querySelector('#bond-settlement');
  const presets = [...lab.querySelectorAll('[data-price]')];
  const timeline = lab.querySelector('#bond-timeline');
  const amount = 250000;
  const coupon = amount * 0.02022 / 2;
  const issueDates = Array.from({ length: 15 }, (_, index) => {
    const year = 2025 + Math.ceil(index / 2);
    return '18 ' + (index % 2 ? 'May ' : 'Nov ') + year;
  });
  const maturity = issueDates.length - 1;
  const wholeDollars = new Intl.NumberFormat('en-SG', { maximumFractionDigits: 0 });
  const dollarsAndCents = new Intl.NumberFormat('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = value => 'S$' + (Number.isInteger(value) ? wholeDollars : dollarsAndCents).format(value);
  let selectedPayment = 1;

  for (let index = 1; index < maturity; index += 1) {
    settlement.add(new Option(issueDates[index], index));
  }

  function annualYield(cost, remaining) {
    let lower = -0.99;
    let upper = 10;
    for (let step = 0; step < 80; step += 1) {
      const rate = (lower + upper) / 2;
      let presentValue = amount / (1 + rate) ** remaining;
      for (let period = 1; period <= remaining; period += 1) {
        presentValue += coupon / (1 + rate) ** period;
      }
      if (presentValue > cost) {
        lower = rate;
      } else {
        upper = rate;
      }
    }
    return (lower + upper) * 100;
  }

  function showPayment(index) {
    selectedPayment = index;
    const isMaturity = index === maturity;
    const payment = isMaturity ? amount + coupon : coupon;
    const breakdown = isMaturity ? money(amount) + ' principal + ' + money(coupon) + ' coupon' : 'regular coupon';
    lab.querySelector('#bond-payment-detail').textContent = issueDates[index] + ' · ' + money(payment) + ' · ' + breakdown + '.';
    for (const button of timeline.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', Number(button.dataset.payment) === index);
    }
  }

  function renderTimeline(after) {
    const items = issueDates.slice(after + 1).map((date, offset) => {
      const index = after + offset + 1;
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.payment = index;
      const caption = document.createElement('span');
      if (index === maturity) button.setAttribute('data-maturity', '');
      button.textContent = date;
      caption.textContent = index === maturity ? 'Maturity' : 'Coupon';
      button.append(caption);
      item.append(button);
      return item;
    });
    timeline.replaceChildren(...items);
    showPayment(Math.max(selectedPayment, after + 1));
  }

  function updateTotals() {
    const valid = price.value !== '' && price.validity.valid;
    const quoted = price.valueAsNumber;
    const remaining = maturity - Number(settlement.value);
    lab.querySelector('#lab-error').hidden = valid;
    price.setAttribute('aria-invalid', !valid);
    presets.forEach(button => button.setAttribute('aria-pressed', valid && Number(button.dataset.price) === quoted));
    lab.querySelector('#bond-count').textContent = remaining === 1 ? '1 payment remaining' : remaining + ' payments remaining';
    lab.querySelector('#bond-future').textContent = money(amount + coupon * remaining);
    if (valid) {
      const cost = amount * quoted / 100;
      lab.querySelector('#bond-cost').textContent = money(cost);
      lab.querySelector('#bond-yield').textContent = annualYield(cost, remaining).toFixed(3) + '%';
    } else {
      lab.querySelector('#bond-cost').textContent = '—';
      lab.querySelector('#bond-yield').textContent = '—';
    }
  }

  price.addEventListener('input', updateTotals);
  settlement.addEventListener('change', () => {
    renderTimeline(Number(settlement.value));
    updateTotals();
  });
  presets.forEach(button => button.addEventListener('click', () => {
    price.value = Number(button.dataset.price).toFixed(2);
    updateTotals();
  }));
  timeline.addEventListener('click', event => {
    const button = event.target.closest('[data-payment]');
    if (button) showPayment(Number(button.dataset.payment));
  });
  renderTimeline(0);
  updateTotals();
  lab.querySelector('.plain-only').hidden = true;
  labControls.hidden = false;
})();
