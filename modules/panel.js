import * as camera from './camera.js';
import { capture } from './frames.js';
import { describe } from './ollama.js';
import { crossReference, clearRaisedFor } from './alerts.js';

export class Panel {
    constructor(id, area) {
        this.id = id;
        this.area = area;
        this.mode = 'webcam';
        this.intervalId = null;
        this.processing = false;
        this.captureInterval = 3000;

        this.video = document.getElementById(`video-${id}`);
        this.tabs = document.querySelectorAll(`.tab[data-panel="${id}"]`);
        this.fileInputArea = document.getElementById(`file-input-area-${id}`);
        this.urlInputArea = document.getElementById(`url-input-area-${id}`);
        this.videoFile = document.getElementById(`video-file-${id}`);
        this.videoUrl = document.getElementById(`video-url-${id}`);
        this.loadUrlBtn = document.getElementById(`load-url-btn-${id}`);
        this.promptInput = document.getElementById(`prompt-input-${id}`);
        this.intervalSlider = document.getElementById(`interval-slider-${id}`);
        this.intervalValue = document.getElementById(`interval-value-${id}`);
        this.startBtn = document.getElementById(`start-btn-${id}`);
        this.stopBtn = document.getElementById(`stop-btn-${id}`);
        this.processText = document.getElementById(`process-text-${id}`);
        this.processStatus = document.getElementById(`process-status-${id}`);
        this.responseHistory = document.getElementById(`response-history-${id}`);
        this.clearHistoryBtn = document.getElementById(`clear-history-btn-${id}`);

        this.ollamaReady = false;
        this._bind();
    }

    _bind() {
        this.tabs.forEach(tab => {
            tab.addEventListener('click', () => this.switchMode(tab.dataset.mode));
        });

        this.videoFile?.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                camera.loadFile(this.video, file);
                this._updateButtons();
            }
        });

        this.loadUrlBtn?.addEventListener('click', () => {
            const url = this.videoUrl.value.trim();
            if (url) {
                camera.loadURL(this.video, url);
                this._updateButtons();
            }
        });

        this.intervalSlider?.addEventListener('input', () => {
            const val = this.intervalSlider.value;
            this.intervalValue.textContent = val;
            this.captureInterval = val * 1000;
            if (this.intervalId) {
                clearInterval(this.intervalId);
                this.intervalId = setInterval(() => this._captureAndProcess(), this.captureInterval);
            }
        });

        this.startBtn?.addEventListener('click', () => this.start());
        this.stopBtn?.addEventListener('click', () => this.stop());
        this.clearHistoryBtn?.addEventListener('click', () => {
            this.responseHistory.innerHTML = '';
            clearRaisedFor(this.id);
        });
    }

    setOllamaReady(ready) {
        this.ollamaReady = ready;
        this._updateButtons();
    }

    switchMode(mode) {
        this.stop();
        camera.stop(this.video);
        this.mode = mode;

        this.tabs.forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
        this.fileInputArea.classList.toggle('hidden', mode !== 'file');
        this.urlInputArea.classList.toggle('hidden', mode !== 'url');

        if (mode === 'webcam') {
            camera.startWebcam(this.video)
                .then(() => this._updateButtons())
                .catch(err => this._setStatus(`Camera error: ${err.message}`, true));
        }
        this._updateButtons();
    }

    initDefaultMode() {
        // Honor the tab marked .active in the HTML.
        const activeTab = [...this.tabs].find(t => t.classList.contains('active'));
        const mode = activeTab?.dataset.mode || 'webcam';
        this.switchMode(mode);
    }

    _updateButtons() {
        const hasSource = this.video.srcObject || this.video.src;
        this.startBtn.disabled = !this.ollamaReady || !hasSource || !!this.intervalId;
        this.stopBtn.disabled = !this.intervalId;
    }

    start() {
        if (this.intervalId) return;
        this.intervalId = setInterval(() => this._captureAndProcess(), this.captureInterval);
        this._captureAndProcess();
        this._updateButtons();
    }

    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        this.processing = false;
        this._setStatus('Idle', false);
        this._updateButtons();
    }

    async _captureAndProcess() {
        if (this.processing) return;
        this.processing = true;
        this._setStatus('Capturing...', true);

        const base64 = capture(this.video);
        if (!base64) {
            this._setStatus('No frame available', false);
            this.processing = false;
            return;
        }

        const prompt = this.promptInput.value.trim() || 'Describe what you see in this image.';
        const entry = this._addHistoryEntry();
        this._setStatus('Processing...', true);

        try {
            let finalText = '';
            await describe(base64, prompt, (chunk, accumulated) => {
                entry.textEl.textContent = accumulated;
                finalText = accumulated;
                this.responseHistory.scrollTop = this.responseHistory.scrollHeight;
            });
            entry.el.classList.remove('streaming');
            this._setStatus('Idle', false);

            // Cross-reference visual detection against WhatsApp field reports.
            crossReference(this.id, this.area, finalText);
        } catch (err) {
            entry.el.classList.remove('streaming');
            entry.textEl.className = 'text error-text';
            entry.textEl.textContent = `Error: ${err.message}`;
            this._setStatus('Error', false);
        }

        this.processing = false;
    }

    _setStatus(text, active) {
        this.processText.textContent = text;
        this.processStatus.classList.toggle('active', active);
    }

    _addHistoryEntry() {
        const el = document.createElement('div');
        el.className = 'response-entry streaming';

        const ts = document.createElement('div');
        ts.className = 'timestamp';
        ts.textContent = new Date().toLocaleTimeString();

        const textEl = document.createElement('div');
        textEl.className = 'text';

        el.appendChild(ts);
        el.appendChild(textEl);
        this.responseHistory.appendChild(el);
        this.responseHistory.scrollTop = this.responseHistory.scrollHeight;

        return { el, textEl };
    }
}
