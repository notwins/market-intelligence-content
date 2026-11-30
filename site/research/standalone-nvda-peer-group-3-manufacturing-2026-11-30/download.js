document.querySelectorAll('button[data-export]').forEach((button) => {
  button.hidden = false;
  button.addEventListener('click', () => {
    const table = document.getElementById(button.dataset.export);
    const rows = Array.from(table.rows, (row) => Array.from(row.cells, (cell) => {
      const value = cell.dataset.value ?? cell.querySelector("[data-files]")?.dataset.files ?? cell.textContent.trim();
      return '"' + value.replaceAll('"', '""') + '"';
    }).join(','));
    const file = new Blob([rows.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = button.dataset.export + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
});
