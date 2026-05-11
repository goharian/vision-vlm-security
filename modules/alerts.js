// Cross-references VLM visual detections with mock WhatsApp field reports.
// When both fire for the same area, an alert is raised on the UI.

let whatsappAlerts = [];
const raised = new Map(); // panelId -> last raised alert id (avoids duplicate banners)
const subscribers = new Set();

// Visual-threat keywords looked for inside the VLM response text.
const THREAT_KEYWORDS = [
    'masked', 'mask', 'hood', 'hooded', 'covered face',
    'weapon', 'knife', 'gun', 'rifle', 'pistol',
    'fight', 'fighting', 'attack', 'attacking', 'assault',
    'violence', 'violent', 'aggressive', 'threat', 'threatening',
    'running', 'chasing', 'breaking', 'vandal',
    'רעול', 'מסכה', 'מסוכה', 'נשק', 'סכין', 'אקדח',
    'אלימות', 'אלים', 'מכה', 'מכים', 'מתקיפ', 'תקיפה',
    'בורח', 'רודף', 'שובר', 'חשוד'
];

export async function loadAlerts(url = './data/whatsapp_alerts.json') {
    const res = await fetch(url);
    const data = await res.json();
    whatsappAlerts = data.alerts || [];
    return whatsappAlerts;
}

export function getAlertsForArea(area) {
    return whatsappAlerts.filter(a => a.active && a.area === area);
}

export function getAllActive() {
    return whatsappAlerts.filter(a => a.active);
}

export function detectThreat(vlmText) {
    if (!vlmText) return null;
    const lower = vlmText.toLowerCase();
    const hit = THREAT_KEYWORDS.find(k => lower.includes(k.toLowerCase()));
    return hit || null;
}

// Returns a combined-alert object if both visual + textual evidence exist for the panel's area.
export function crossReference(panelId, area, vlmText) {
    const visualHit = detectThreat(vlmText);
    if (!visualHit) return null;

    const fieldReports = getAlertsForArea(area);
    if (fieldReports.length === 0) return null;

    const report = fieldReports[0];
    if (raised.get(panelId) === report.id) return null; // already raised
    raised.set(panelId, report.id);

    const combined = {
        panelId,
        area,
        visualKeyword: visualHit,
        visualText: vlmText,
        report,
        triggeredAt: new Date().toISOString()
    };
    subscribers.forEach(fn => fn(combined));
    return combined;
}

export function onAlert(fn) {
    subscribers.add(fn);
    return () => subscribers.delete(fn);
}

export function clearRaisedFor(panelId) {
    raised.delete(panelId);
}
