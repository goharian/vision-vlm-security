import { Panel } from './modules/panel.js';
import { checkConnection } from './modules/ollama.js';
import { loadAlerts, onAlert, getAllActive } from './modules/alerts.js';

// Each panel maps to a real-world area; WhatsApp reports are keyed by area.
const PANELS = [
    { id: 0, area: 'A' },
    { id: 1, area: 'B' },
    { id: 2, area: 'C' },
    { id: 3, area: 'D' }
];

const connectionStatus = document.getElementById('connection-status');
const statusText = document.getElementById('status-text');
const alertBanner = document.getElementById('alert-banner');
const alertList = document.getElementById('alert-list');
const reportsList = document.getElementById('reports-list');

const panels = PANELS.map(({ id, area }) => {
    const panel = new Panel(id, area);
    // Tag each panel header with its assigned area for the operator.
    const nameEl = document.querySelector(`#panel-${id} .panel-name`);
    if (nameEl) nameEl.textContent = `${nameEl.textContent} — Area ${area}`;
    return panel;
});

async function checkOllama() {
    connectionStatus.className = 'status checking';
    statusText.textContent = 'Checking Ollama...';

    const result = await checkConnection();

    if (!result.ok) {
        connectionStatus.className = 'status disconnected';
        statusText.textContent = 'Ollama not running';
        panels.forEach(p => p.setOllamaReady(false));
        return;
    }
    if (!result.hasModel) {
        connectionStatus.className = 'status disconnected';
        statusText.textContent = 'Model missing — run: ollama pull qwen2.5vl:3b';
        panels.forEach(p => p.setOllamaReady(false));
        return;
    }
    connectionStatus.className = 'status connected';
    statusText.textContent = 'Ollama connected';
    panels.forEach(p => p.setOllamaReady(true));
}

function renderActiveReports() {
    const active = getAllActive();
    reportsList.innerHTML = '';
    if (active.length === 0) {
        reportsList.innerHTML = '<div class="report-empty">No active field reports</div>';
        return;
    }
    active.forEach(r => {
        const el = document.createElement('div');
        el.className = `report-item severity-${r.severity}`;
        el.innerHTML = `
            <div class="report-area">Area ${r.area}</div>
            <div class="report-text">${r.text}</div>
            <div class="report-source">${r.source}</div>
        `;
        reportsList.appendChild(el);
    });
}

function raiseAlert(combined) {
    alertBanner.classList.add('visible');

    const el = document.createElement('div');
    el.className = 'alert-item';
    el.innerHTML = `
        <div class="alert-head">
            <span class="alert-icon">⚠</span>
            <span class="alert-title">Area ${combined.area} — Panel ${combined.panelId + 1}</span>
            <span class="alert-time">${new Date(combined.triggeredAt).toLocaleTimeString()}</span>
        </div>
        <div class="alert-row"><b>Visual (VLM):</b> matched "${combined.visualKeyword}"</div>
        <div class="alert-row alert-visual">${combined.visualText}</div>
        <div class="alert-row"><b>Field report:</b> ${combined.report.text}</div>
        <div class="alert-row alert-source">${combined.report.source}</div>
    `;
    alertList.prepend(el);

    // Highlight the offending panel.
    document.getElementById(`panel-${combined.panelId}`)?.classList.add('panel-alert');
}

document.getElementById('clear-alerts-btn')?.addEventListener('click', () => {
    alertList.innerHTML = '';
    alertBanner.classList.remove('visible');
    document.querySelectorAll('.panel.panel-alert').forEach(p => p.classList.remove('panel-alert'));
});

(async function init() {
    panels.forEach(p => p.initDefaultMode());
    await checkOllama();
    onAlert(raiseAlert);
    try {
        await loadAlerts();
        renderActiveReports();
    } catch (err) {
        reportsList.innerHTML = `<div class="report-empty">Failed to load alerts: ${err.message}</div>`;
    }
})();
