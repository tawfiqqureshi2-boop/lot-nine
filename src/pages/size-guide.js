import { SITE } from '../config/site.js';
import { escapeHtml } from '../lib/catalog.js';
import { initShell } from '../components/header-footer.js';

function renderChart(chart, title, unit) {
  const convert = (val) => (unit === 'in' ? val : val.replace(/\d+(\.\d+)?/g, (m) => (Number(m) * 2.54).toFixed(1)));
  return `
    <section style="margin-top:32px;">
      <h2 style="margin-bottom:8px;">${escapeHtml(title)}</h2>
      <div class="size-table-wrap">
        <table class="size-table">
          <thead>
            <tr>
              ${chart.columns.map((c) => `<th>${escapeHtml(unit === 'cm' ? c.replace('(in)', '(cm)') : c)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${chart.rows
              .map((row) => `<tr>${row.map((cell, i) => `<td>${escapeHtml(i === 0 ? cell : convert(cell))}</td>`).join('')}</tr>`)
              .join('')}
          </tbody>
        </table>
      </div>
      <p class="size-guide-footnote">${escapeHtml(chart.note)}</p>
    </section>
  `;
}

function main() {
  initShell();
  const root = document.getElementById('size-guide-root');
  if (!root) return;

  let unit = 'in';

  function renderChartsOnly() {
    const slot = document.getElementById('size-guide-charts');
    if (!slot) return;
    slot.innerHTML = `
      ${renderChart(SITE.SIZE_CHARTS.jeans, 'Jeans & Shorts', unit)}
      ${renderChart(SITE.SIZE_CHARTS.tops, 'Jackets, Shirts, Skirts & Overalls', unit)}
      ${renderChart(SITE.SIZE_CHARTS.accessories, 'Belts & Hats', unit)}
    `;
  }

  root.innerHTML = `
    <div class="size-guide-bar">
      <p class="size-guide-note">Flat garment measurements. Compare against denim you already wear.</p>
      <div class="unit-toggle" role="group" aria-label="Measurement unit">
        <button type="button" data-unit="in" aria-pressed="true">in</button>
        <button type="button" data-unit="cm" aria-pressed="false">cm</button>
      </div>
    </div>
    <div id="size-guide-charts"></div>
  `;

  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-unit]');
    if (!btn) return;
    unit = btn.dataset.unit;
    root.querySelectorAll('[data-unit]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.unit === unit ? 'true' : 'false');
    });
    renderChartsOnly();
  });

  renderChartsOnly();
}

main();
