(() => {
  const search = document.querySelector('#company-search');
  const universe = document.querySelector('#universe');
  const type = document.querySelector('#form-filter');
  const count = document.querySelector('#match-count');
  const rows = [...document.querySelectorAll('#filings-rows tr')];
  const entries = rows.map(row => ({
    row, name: row.cells[0].textContent.toLowerCase(),
    groups: row.dataset.groups.split('|'), reports: row.dataset.reports.split('|'),
  }));
  function filter() {
    const query = search.value.trim().toLowerCase();
    let visible = 0;
    for (const {row, name, groups, reports} of entries) {
      row.hidden = !name.includes(query) || (universe.value && !groups.includes(universe.value))
        || (type.value && !reports.includes(type.value));
      if (!row.hidden) visible++;
    }
    count.textContent = visible ? visible + ' of ' + rows.length + ' companies' : 'No companies match these filters.';
  }
  for (const input of [search, universe, type]) input.addEventListener('input', filter);
})();
