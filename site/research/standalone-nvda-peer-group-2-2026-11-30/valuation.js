(() => {
  'use strict';

  const table = document.getElementById('valuation-table');
  const reset = document.getElementById('reset-prices');
  const format = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  for (const row of table.tBodies[0].rows) {
    const price = row.querySelector('input');
    const result = row.querySelector('output');
    const update = () => {
      const valid = price.validity.valid && price.valueAsNumber > 0;
      price.setAttribute('aria-invalid', String(!valid));
      result.textContent = valid
        ? format.format(price.valueAsNumber / Number(row.dataset.eps)) + '×'
        : 'Enter a positive USD price';
    };
    price.addEventListener('input', update);
    reset.addEventListener('click', () => {
      price.value = price.defaultValue;
      update();
    });
  }
  reset.hidden = false;
})();
