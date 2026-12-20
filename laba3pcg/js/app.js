
const state = {
    orig1: null,
    res1: null,
    orig2: null,
    res2: null,
};


function loadImageToCanvas(file, canvas, callback) {
    const img = new Image();
    img.onload = () => {
        const MAX = 900;
        let w = img.width, h = img.height;
        if (w > MAX || h > MAX) {
            const k = MAX / Math.max(w, h);
            w = Math.round(w * k);
            h = Math.round(h * k);
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h);
        callback(ImageBuffer.fromImageData(data));
    };
    img.src = URL.createObjectURL(file);
}

function putBufferToCanvas(buf, canvas) {
    canvas.width = buf.width;
    canvas.height = buf.height;
    canvas.getContext('2d').putImageData(buf.toImageData(), 0, 0);
}

function setStatus(msg) {
    const el = document.getElementById('status');
    el.textContent = msg;
    setTimeout(() => {
        if (el.textContent === msg) el.textContent = '';
    }, 3000);
}

function bindSlider(id) {
    const el = document.getElementById(id);
    const out = document.getElementById(id + 'Val');
    if (!out) return;
    const upd = () => (out.textContent = el.value);
    el.addEventListener('input', upd);
    upd();
}


document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab).classList.add('active');
    });
});

['ptThresh', 'cannyLow', 'cannyHigh', 'houghMinLen', 'houghMaxGap', 'houghThresh'].forEach(bindSlider);


document.getElementById('file1').addEventListener('change', (e) => {
    if (!e.target.files[0]) return;
    loadImageToCanvas(e.target.files[0], document.getElementById('canvasOrig1'), (buf) => {
        state.orig1 = buf;
        state.res1 = buf.clone();
        putBufferToCanvas(buf, document.getElementById('canvasOrig1'));
        putBufferToCanvas(buf, document.getElementById('canvasRes1'));
        setStatus('Изображение загружено');
    });
});

document.getElementById('btnHist').addEventListener('click', () => {
    if (!state.res1) return setStatus('Сначала загрузите изображение');
    drawHistogram(computeHistogram(state.res1), document.getElementById('histCanvas'));
    setStatus('Гистограмма построена');
});

document.getElementById('btnLinear').addEventListener('click', () => {
    if (!state.orig1) return setStatus('Сначала загрузите изображение');
    const min = +document.getElementById('lcMin').value;
    const max = +document.getElementById('lcMax').value;
    state.res1 = linearContrast(state.orig1, min, max);
    putBufferToCanvas(state.res1, document.getElementById('canvasRes1'));
    setStatus('Линейное контрастирование применено');
});

document.getElementById('btnEqRGB').addEventListener('click', () => {
    if (!state.orig1) return setStatus('Сначала загрузите изображение');
    state.res1 = equalizeRGB(state.orig1);
    putBufferToCanvas(state.res1, document.getElementById('canvasRes1'));
    setStatus('Эквализация RGB применена');
});

document.getElementById('btnEqHSV').addEventListener('click', () => {
    if (!state.orig1) return setStatus('Сначала загрузите изображение');
    state.res1 = equalizeHSV(state.orig1);
    putBufferToCanvas(state.res1, document.getElementById('canvasRes1'));
    setStatus('Эквализация HSV применена');
});

document.getElementById('btnCLAHE').addEventListener('click', () => {
    if (!state.orig1) return setStatus('Сначала загрузите изображение');
    setStatus('CLAHE обрабатывается...');
    setTimeout(() => {
        state.res1 = clahe(state.orig1, 8, 2.0);
        putBufferToCanvas(state.res1, document.getElementById('canvasRes1'));
        setStatus('CLAHE применён');
    }, 50);
});

document.getElementById('btnReset1').addEventListener('click', () => {
    if (!state.orig1) return;
    state.res1 = state.orig1.clone();
    putBufferToCanvas(state.res1, document.getElementById('canvasRes1'));
    setStatus('Сброшено к оригиналу');
});


document.getElementById('file2').addEventListener('change', (e) => {
    if (!e.target.files[0]) return;
    loadImageToCanvas(e.target.files[0], document.getElementById('canvasOrig2'), (buf) => {
        state.orig2 = buf;
        state.res2 = buf.clone();
        putBufferToCanvas(buf, document.getElementById('canvasOrig2'));
        putBufferToCanvas(buf, document.getElementById('canvasRes2'));
        setStatus('Изображение загружено');
    });
});

document.getElementById('btnPoints').addEventListener('click', () => {
    if (!state.orig2) return setStatus('Сначала загрузите изображение');
    const th = +document.getElementById('ptThresh').value;
    state.res2 = detectPoints(state.orig2, th);
    putBufferToCanvas(state.res2, document.getElementById('canvasRes2'));
    setStatus('Точки найдены (порог ' + th + ')');
});

document.getElementById('btnCanny').addEventListener('click', () => {
    if (!state.orig2) return setStatus('Сначала загрузите изображение');
    const lo = +document.getElementById('cannyLow').value;
    const hi = +document.getElementById('cannyHigh').value;
    setStatus('Кэнни обрабатывается...');
    setTimeout(() => {
        state.res2 = canny(state.orig2, lo, hi);
        putBufferToCanvas(state.res2, document.getElementById('canvasRes2'));
        setStatus(`Края найдены (low=${lo}, high=${hi})`);
    }, 50);
});

document.getElementById('btnLines').addEventListener('click', () => {
    if (!state.orig2) return setStatus('Сначала загрузите изображение');
    const minLen = +document.getElementById('houghMinLen').value;
    const maxGap = +document.getElementById('houghMaxGap').value;
    const th = +document.getElementById('houghThresh').value;
    setStatus('Хаф обрабатывается...');
    setTimeout(() => {
        const edges = canny(state.orig2, 50, 150);
        state.res2 = houghLines(edges, minLen, maxGap, th);
        putBufferToCanvas(state.res2, document.getElementById('canvasRes2'));
        setStatus('Линии найдены');
    }, 50);
});

document.getElementById('btnReset2').addEventListener('click', () => {
    if (!state.orig2) return;
    state.res2 = state.orig2.clone();
    putBufferToCanvas(state.res2, document.getElementById('canvasRes2'));
    setStatus('Сброшено к оригиналу');
});