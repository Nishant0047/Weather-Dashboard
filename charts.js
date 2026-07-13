import { formatHour, celsiusToFahrenheit } from './utils.js';

let chartInstance = null;

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function renderTemperatureChart(canvas, hourly, unit) {
  if (!canvas || typeof Chart === 'undefined') return;

  const labels = hourly.map((h) => formatHour(h.time));
  const temps = hourly.map((h) => (unit === 'fahrenheit' ? celsiusToFahrenheit(h.temperature) : h.temperature));
  const precipitation = hourly.map((h) => h.precipitationProbability ?? 0);

  const lineColor = cssVar('--color-accent-cyan') || '#5fd4d0';
  const barColor = cssVar('--color-accent-violet') || '#8b7fd1';
  const gridColor = cssVar('--color-border') || 'rgba(148,163,184,0.2)';
  const textColor = cssVar('--color-text-secondary') || '#93a2b8';
  const fontFamily = cssVar('--font-mono') || 'monospace';

  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.clientHeight || 220);
  gradient.addColorStop(0, `${lineColor}55`);
  gradient.addColorStop(1, `${lineColor}00`);

  const config = {
    data: {
      labels,
      datasets: [
        {
          type: 'bar',
          label: 'Chance of rain',
          data: precipitation,
          backgroundColor: `${barColor}33`,
          borderRadius: 3,
          barPercentage: 0.5,
          yAxisID: 'y1',
          order: 2,
        },
        {
          type: 'line',
          label: `Temperature (\u00b0${unit === 'fahrenheit' ? 'F' : 'C'})`,
          data: temps,
          borderColor: lineColor,
          backgroundColor: gradient,
          borderWidth: 2.5,
          pointRadius: 0,
          pointHoverRadius: 4,
          pointHoverBackgroundColor: lineColor,
          tension: 0.35,
          fill: true,
          yAxisID: 'y',
          order: 1,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: cssVar('--color-surface-elevated') || '#1c2b3f',
          titleColor: cssVar('--color-text-primary') || '#f3f6fa',
          bodyColor: cssVar('--color-text-secondary') || '#93a2b8',
          borderColor: gridColor,
          borderWidth: 1,
          padding: 10,
          titleFont: { family: fontFamily },
          bodyFont: { family: fontFamily },
          callbacks: {
            label(item) {
              if (item.dataset.yAxisID === 'y1') return `Rain: ${item.formattedValue}%`;
              return `${item.formattedValue}\u00b0${unit === 'fahrenheit' ? 'F' : 'C'}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: textColor, font: { family: fontFamily, size: 11 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 },
        },
        y: {
          position: 'left',
          grid: { color: gridColor },
          ticks: { color: textColor, font: { family: fontFamily, size: 11 }, callback: (v) => `${v}\u00b0` },
        },
        y1: {
          position: 'right',
          min: 0,
          max: 100,
          grid: { display: false },
          ticks: { color: textColor, font: { family: fontFamily, size: 11 }, callback: (v) => `${v}%`, maxTicksLimit: 4 },
        },
      },
    },
  };

  if (chartInstance) {
    chartInstance.data = config.data;
    chartInstance.options = config.options;
    chartInstance.update();
    return chartInstance;
  }

  chartInstance = new Chart(ctx, config);
  return chartInstance;
}

export function destroyChart() {
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
}
