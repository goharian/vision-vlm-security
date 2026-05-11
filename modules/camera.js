// Per-video stream/object-URL tracking so multiple panels don't clobber each other.
const state = new WeakMap();

function getState(videoElement) {
    let s = state.get(videoElement);
    if (!s) {
        s = { stream: null, objectURL: null };
        state.set(videoElement, s);
    }
    return s;
}

export async function startWebcam(videoElement) {
    stop(videoElement);
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    getState(videoElement).stream = stream;
    videoElement.srcObject = stream;
    videoElement.muted = true;
    await videoElement.play();
}

export function loadFile(videoElement, file) {
    stop(videoElement);
    const url = URL.createObjectURL(file);
    getState(videoElement).objectURL = url;
    videoElement.srcObject = null;
    videoElement.src = url;
    videoElement.muted = true;
    videoElement.loop = true;
    videoElement.play();
}

export function loadURL(videoElement, url) {
    stop(videoElement);
    videoElement.srcObject = null;
    videoElement.src = url;
    videoElement.muted = true;
    videoElement.loop = true;
    videoElement.crossOrigin = 'anonymous';
    videoElement.play();
}

export function stop(videoElement) {
    const s = getState(videoElement);
    if (s.stream) {
        s.stream.getTracks().forEach(t => t.stop());
        s.stream = null;
    }
    if (s.objectURL) {
        URL.revokeObjectURL(s.objectURL);
        s.objectURL = null;
    }
    videoElement.srcObject = null;
    videoElement.src = '';
    videoElement.load();
}
