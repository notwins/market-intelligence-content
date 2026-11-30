const downloadButton = document.querySelector('#download-data');
const expandButton = document.querySelector('#expand-all');

downloadButton.addEventListener('click', () => {
  const csv = JSON.parse(document.querySelector('#dataset').textContent);
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'nvda-group-10-filing-data-2026-11-30.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

expandButton.addEventListener('click', () => {
  const analyses = [...document.querySelectorAll('#palantir .reading-pane > details, #servicenow .reading-pane > details, #salesforce .reading-pane > details')];
  const expand = analyses.some((item) => !item.open);
  analyses.forEach((item) => { item.open = expand; });
  expandButton.textContent = expand ? 'Collapse peer arguments' : 'Expand peer arguments';
  expandButton.setAttribute('aria-expanded', String(expand));
});

document.querySelector('#print-report').addEventListener('click', () => window.print());

let closedBeforePrint = [];
addEventListener('beforeprint', () => {
  closedBeforePrint = [...document.querySelectorAll('main details:not([open])')];
  closedBeforePrint.forEach((item) => { item.open = true; });
});
addEventListener('afterprint', () => {
  closedBeforePrint.forEach((item) => { item.open = false; });
});
