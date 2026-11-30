(() => {
  "use strict";

  const button = document.getElementById("download-financials");
  const content = JSON.parse(document.getElementById("financials-data").textContent);

  button.addEventListener("click", () => {
    const download = document.createElement("a");
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    download.href = url;
    download.download = "group-5-ai-networking-financials.csv";
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  button.hidden = false;
})();
