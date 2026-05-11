# Vision VLM — Smart Security (POC)

Anti-violence security PoC: a Vision-Language Model watches 4 live video sources in parallel and raises an alert when its visual finding is corroborated by a WhatsApp field report from the same area.

## Structure

```
proj- hadas/
├── index.html            # 4-panel grid + alerts sidebar
├── style.css
├── app.js                # Bootstraps panels, alerts, Ollama
├── serve.py              # Local dev server with CORS
├── modules/
│   ├── camera.js         # Webcam / file / URL sources (per-video state)
│   ├── frames.js         # Canvas → base64 JPEG capture
│   ├── ollama.js         # Ollama chat API (streaming)
│   ├── panel.js          # Panel controller (one per source)
│   └── alerts.js         # Threat keywords + WhatsApp cross-reference
└── data/
    └── whatsapp_alerts.json  # Mock field reports (Areas A–D)
```

## Run

```bash
ollama serve
ollama pull qwen2.5vl:3b
python serve.py
```

Open http://localhost:8000.

## How the alert flow works

1. Each of the 4 panels is mapped to an area (A / B / C / D).
2. The VLM streams a description of every captured frame.
3. `alerts.js` scans that description for threat keywords (masked person, weapon, fight, …).
4. If a keyword fires AND `whatsapp_alerts.json` contains an active report for the same area → a red alert card is added to the sidebar and the panel border flashes.

## Next steps (toward 100%)

- Real WhatsApp ingestion in place of `data/whatsapp_alerts.json`.
- Persist alert history.
- Tune `THREAT_KEYWORDS` against real footage.
- Add an audio cue when an alert is raised.
