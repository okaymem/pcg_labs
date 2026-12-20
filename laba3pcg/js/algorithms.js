/* ============================================================
   СЛОЙ 2: PROCESSING LAYER (ALGORITHMS)
   Чистые функции-фильтры. Принимают ImageBuffer → возвращают ImageBuffer.
   Ничего не знают про UI.
   ============================================================ */

/* ---------- 2.1 Гистограмма ---------- */

function computeHistogram(buf) {
    const hist = new Array(256).fill(0);
    for (let i = 0; i < buf.data.length; i += 4) {
        const v = Math.round(
            0.299 * buf.data[i] +
            0.587 * buf.data[i + 1] +
            0.114 * buf.data[i + 2]
        );
        hist[v]++;
    }
    return hist;
}

function drawHistogram(hist, canvas) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#11111b';
    ctx.fillRect(0, 0, W, H);

    const maxVal = Math.max(...hist);
    const barW = W / 256;

    ctx.fillStyle = '#89b4fa';
    for (let i = 0; i < 256; i++) {
        const h = (hist[i] / maxVal) * (H - 20);
        ctx.fillRect(i * barW, H - h, Math.max(1, barW - 0.5), h);
    }

    ctx.strokeStyle = '#45475a';
    ctx.beginPath();
    ctx.moveTo(0, H - 0.5);
    ctx.lineTo(W, H - 0.5);
    ctx.stroke();

    ctx.fillStyle = '#a6adc8';
    ctx.font = '11px sans-serif';
    ctx.fillText('0', 4, H - 4);
    ctx.fillText('255', W - 26, H - 4);
}

/* ---------- 2.2 Линейное контрастирование ---------- */

function linearContrast(buf, newMin, newMax) {
    const out = buf.clone();
    let min = 255, max = 0;
    for (let i = 0; i < buf.data.length; i += 4) {
        const v = Math.round(
            0.299 * buf.data[i] +
            0.587 * buf.data[i + 1] +
            0.114 * buf.data[i + 2]
        );
        if (v < min) min = v;
        if (v > max) max = v;
    }
    if (max === min) return out;
    const scale = (newMax - newMin) / (max - min);
    for (let i = 0; i < out.data.length; i += 4) {
        for (let c = 0; c < 3; c++) {
            const v = (out.data[i + c] - min) * scale + newMin;
            out.data[i + c] = Math.max(0, Math.min(255, Math.round(v)));
        }
    }
    return out;
}

/* ---------- 2.3 Эквализация ---------- */

function equalizeChannel(arr) {
    const hist = new Array(256).fill(0);
    for (let i = 0; i < arr.length; i++) hist[arr[i]]++;
    const cdf = new Array(256).fill(0);
    cdf[0] = hist[0];
    for (let i = 1; i < 256; i++) cdf[i] = cdf[i - 1] + hist[i];
    const total = arr.length;
    const lut = new Array(256);
    for (let i = 0; i < 256; i++) lut[i] = Math.round((cdf[i] * 255) / total);
    for (let i = 0; i < arr.length; i++) arr[i] = lut[arr[i]];
}

function equalizeRGB(buf) {
    const out = buf.clone();
    const n = out.width * out.height;
    const r = new Uint8Array(n), g = new Uint8Array(n), b = new Uint8Array(n);
    for (let i = 0, j = 0; i < out.data.length; i += 4, j++) {
        r[j] = out.data[i];
        g[j] = out.data[i + 1];
        b[j] = out.data[i + 2];
    }
    equalizeChannel(r);
    equalizeChannel(g);
    equalizeChannel(b);
    for (let i = 0, j = 0; i < out.data.length; i += 4, j++) {
        out.data[i] = r[j];
        out.data[i + 1] = g[j];
        out.data[i + 2] = b[j];
    }
    return out;
}

function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s, v = max;
    const d = max - min;
    s = max === 0 ? 0 : d / max;
    if (max === min) h = 0;
    else {
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }
    return [h, s, v];
}

function hsvToRgb(h, s, v) {
    let r, g, b;
    const i = Math.floor(h * 6);
    const f = h * 6 - i;
    const p = v * (1 - s);
    const q = v * (1 - f * s);
    const t = v * (1 - (1 - f) * s);
    switch (i % 6) {
        case 0: r = v; g = t; b = p; break;
        case 1: r = q; g = v; b = p; break;
        case 2: r = p; g = v; b = t; break;
        case 3: r = p; g = q; b = v; break;
        case 4: r = t; g = p; b = v; break;
        case 5: r = v; g = p; b = q; break;
    }
    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function equalizeHSV(buf) {
    const out = buf.clone();
    const n = out.width * out.height;
    const V = new Uint8Array(n);
    const H = new Float32Array(n), S = new Float32Array(n);
    for (let i = 0, j = 0; i < out.data.length; i += 4, j++) {
        const [h, s, v] = rgbToHsv(out.data[i], out.data[i + 1], out.data[i + 2]);
        H[j] = h; S[j] = s; V[j] = Math.round(v * 255);
    }
    equalizeChannel(V);
    for (let i = 0, j = 0; i < out.data.length; i += 4, j++) {
        const [r, g, b] = hsvToRgb(H[j], S[j], V[j] / 255);
        out.data[i] = r;
        out.data[i + 1] = g;
        out.data[i + 2] = b;
    }
    return out;
}

/* ---------- 2.4 CLAHE ---------- */

function clahe(buf, tiles = 8, clipLimit = 2.0) {
    const gray = buf.toGray();
    const w = gray.width, h = gray.height;
    const tw = Math.ceil(w / tiles), th = Math.ceil(h / tiles);
    const luts = [];

    for (let ty = 0; ty < tiles; ty++) {
        luts[ty] = [];
        for (let tx = 0; tx < tiles; tx++) {
            const x0 = tx * tw, y0 = ty * th;
            const x1 = Math.min(w, x0 + tw), y1 = Math.min(h, y0 + th);
            const hist = new Array(256).fill(0);
            let count = 0;
            for (let y = y0; y < y1; y++)
                for (let x = x0; x < x1; x++) {
                    const i = (y * w + x) * 4;
                    hist[gray.data[i]]++;
                    count++;
                }
            const limit = Math.max(1, Math.floor((clipLimit * count) / 256));
            let excess = 0;
            for (let i = 0; i < 256; i++) {
                if (hist[i] > limit) {
                    excess += hist[i] - limit;
                    hist[i] = limit;
                }
            }
            const add = Math.floor(excess / 256);
            for (let i = 0; i < 256; i++) hist[i] += add;

            const cdf = new Array(256).fill(0);
            cdf[0] = hist[0];
            for (let i = 1; i < 256; i++) cdf[i] = cdf[i - 1] + hist[i];
            const lut = new Array(256);
            for (let i = 0; i < 256; i++) lut[i] = Math.round((cdf[i] * 255) / count);
            luts[ty][tx] = lut;
        }
    }

    const out = buf.clone();
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const tx = Math.min(tiles - 1, Math.floor(x / tw));
            const ty = Math.min(tiles - 1, Math.floor(y / th));
            const v = gray.data[i];
            const nv = luts[ty][tx][v];
            const scale = v === 0 ? 0 : nv / v;
            out.data[i] = Math.min(255, Math.round(out.data[i] * scale));
            out.data[i + 1] = Math.min(255, Math.round(out.data[i + 1] * scale));
            out.data[i + 2] = Math.min(255, Math.round(out.data[i + 2] * scale));
        }
    }
    return out;
}

/* ---------- 2.5 Гаусс (разделяемая свёртка) ---------- */

function gaussianKernel1D(sigma) {
    const radius = Math.ceil(sigma * 3);
    const size = radius * 2 + 1;
    const k = new Float32Array(size);
    let sum = 0;
    for (let i = 0; i < size; i++) {
        const x = i - radius;
        k[i] = Math.exp(-(x * x) / (2 * sigma * sigma));
        sum += k[i];
    }
    for (let i = 0; i < size; i++) k[i] /= sum;
    return { kernel: k, radius };
}

function gaussianBlur(buf, sigma = 1.4) {
    const { kernel, radius } = gaussianKernel1D(sigma);
    const w = buf.width, h = buf.height;
    const tmp = new ImageBuffer(w, h);
    const out = new ImageBuffer(w, h);

    // Горизонтальный проход
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            let r = 0, g = 0, b = 0;
            for (let k = -radius; k <= radius; k++) {
                const px = Math.max(0, Math.min(w - 1, x + k));
                const i = (y * w + px) * 4;
                const wgt = kernel[k + radius];
                r += buf.data[i] * wgt;
                g += buf.data[i + 1] * wgt;
                b += buf.data[i + 2] * wgt;
            }
            const j = (y * w + x) * 4;
            tmp.data[j] = r;
            tmp.data[j + 1] = g;
            tmp.data[j + 2] = b;
            tmp.data[j + 3] = 255;
        }
    }

    // Вертикальный проход
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            let r = 0, g = 0, b = 0;
            for (let k = -radius; k <= radius; k++) {
                const py = Math.max(0, Math.min(h - 1, y + k));
                const i = (py * w + x) * 4;
                const wgt = kernel[k + radius];
                r += tmp.data[i] * wgt;
                g += tmp.data[i + 1] * wgt;
                b += tmp.data[i + 2] * wgt;
            }
            const j = (y * w + x) * 4;
            out.data[j] = r;
            out.data[j + 1] = g;
            out.data[j + 2] = b;
            out.data[j + 3] = 255;
        }
    }
    return out;
}

/* ---------- 2.6 Обнаружение точек (Лаплас) ---------- */

function detectPoints(buf, threshold) {
    const gray = buf.toGray();
    const w = gray.width, h = gray.height;
    const out = buf.clone();
    const lap = new Float32Array(w * h);

    for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
            const c = (y * w + x) * 4;
            const up = ((y - 1) * w + x) * 4;
            const dn = ((y + 1) * w + x) * 4;
            const lf = (y * w + (x - 1)) * 4;
            const rt = (y * w + (x + 1)) * 4;
            lap[y * w + x] =
                gray.data[up] + gray.data[dn] + gray.data[lf] + gray.data[rt] -
                4 * gray.data[c];
        }
    }

    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            if (Math.abs(lap[y * w + x]) > threshold) {
                const i = (y * w + x) * 4;
                out.data[i] = 255;
                out.data[i + 1] = 0;
                out.data[i + 2] = 0;
            }
        }
    }
    return out;
}

/* ---------- 2.7 Кэнни ---------- */

function canny(buf, lowThresh, highThresh, sigma = 1.4) {
    const blurred = gaussianBlur(buf, sigma);
    const gray = blurred.toGray();
    const w = gray.width, h = gray.height;

    const mag = new Float32Array(w * h);
    const dir = new Float32Array(w * h);

    // Градиенты Собеля
    for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
            const i00 = ((y - 1) * w + (x - 1)) * 4,
                i01 = ((y - 1) * w + x) * 4,
                i02 = ((y - 1) * w + (x + 1)) * 4;
            const i10 = (y * w + (x - 1)) * 4,
                i12 = (y * w + (x + 1)) * 4;
            const i20 = ((y + 1) * w + (x - 1)) * 4,
                i21 = ((y + 1) * w + x) * 4,
                i22 = ((y + 1) * w + (x + 1)) * 4;
            const gx =
                -gray.data[i00] + gray.data[i02] -
                2 * gray.data[i10] + 2 * gray.data[i12] -
                gray.data[i20] + gray.data[i22];
            const gy =
                -gray.data[i00] - 2 * gray.data[i01] - gray.data[i02] +
                gray.data[i20] + 2 * gray.data[i21] + gray.data[i22];
            mag[y * w + x] = Math.sqrt(gx * gx + gy * gy);
            dir[y * w + x] = Math.atan2(gy, gx);
        }
    }

    // Подавление немаксимумов
    const nms = new Float32Array(w * h);
    for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
            const angle = (dir[y * w + x] * 180) / Math.PI;
            const a = ((angle % 180) + 180) % 180;
            let dx = 0, dy = 0;
            if (a < 22.5 || a >= 157.5) { dx = 1; dy = 0; }
            else if (a < 67.5) { dx = 1; dy = 1; }
            else if (a < 112.5) { dx = 0; dy = 1; }
            else { dx = -1; dy = 1; }
            const m = mag[y * w + x];
            const m1 = mag[(y + dy) * w + (x + dx)];
            const m2 = mag[(y - dy) * w + (x - dx)];
            nms[y * w + x] = m >= m1 && m >= m2 ? m : 0;
        }
    }

    // Двойной порог + гистерезис
    const strong = new Uint8Array(w * h);
    const weak = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
        if (nms[i] >= highThresh) strong[i] = 1;
        else if (nms[i] >= lowThresh) weak[i] = 1;
    }
    const edges = new Uint8Array(w * h);
    const stack = [];
    for (let i = 0; i < w * h; i++)
        if (strong[i]) {
            edges[i] = 1;
            stack.push(i);
        }
    while (stack.length) {
        const idx = stack.pop();
        const y = Math.floor(idx / w), x = idx % w;
        for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
                const nx = x + dx, ny = y + dy;
                if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
                const ni = ny * w + nx;
                if (weak[ni] && !edges[ni]) {
                    edges[ni] = 1;
                    stack.push(ni);
                }
            }
    }

    const out = new ImageBuffer(w, h);
    for (let i = 0; i < w * h; i++) {
        const v = edges[i] ? 255 : 0;
        const j = i * 4;
        out.data[j] = out.data[j + 1] = out.data[j + 2] = v;
        out.data[j + 3] = 255;
    }
    return out;
}

/* ---------- 2.8 Хаф ---------- */

function houghLines(edgeBuf, minLen, maxGap, voteThresh) {
    const w = edgeBuf.width, h = edgeBuf.height;
    const diag = Math.ceil(Math.sqrt(w * w + h * h));
    const numTheta = 180;
    const numRho = diag * 2;
    const acc = new Int32Array(numTheta * numRho);

    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            if (edgeBuf.data[i] < 128) continue;
            for (let t = 0; t < numTheta; t++) {
                const theta = (t * Math.PI) / numTheta;
                const rho = Math.round(x * Math.cos(theta) + y * Math.sin(theta)) + diag;
                if (rho >= 0 && rho < numRho) acc[t * numRho + rho]++;
            }
        }
    }

    const lines = [];
    for (let t = 0; t < numTheta; t++) {
        for (let r = 1; r < numRho - 1; r++) {
            const v = acc[t * numRho + r];
            if (v < voteThresh) continue;
            if (v > acc[t * numRho + r - 1] && v > acc[t * numRho + r + 1]) {
                const theta = (t * Math.PI) / numTheta;
                const rho = r - diag;
                lines.push({ theta, rho, votes: v });
            }
        }
    }
    lines.sort((a, b) => b.votes - a.votes);
    const top = lines.slice(0, 20);

    const out = new ImageBuffer(w, h);
    for (let i = 0; i < out.data.length; i += 4) {
        out.data[i] = out.data[i + 1] = out.data[i + 2] = 0;
        out.data[i + 3] = 255;
    }
    for (const { theta, rho } of top) {
        const cosT = Math.cos(theta), sinT = Math.sin(theta);
        const x0 = cosT * rho, y0 = sinT * rho;
        const x1 = Math.round(x0 + 1000 * -sinT);
        const y1 = Math.round(y0 + 1000 * cosT);
        const x2 = Math.round(x0 - 1000 * -sinT);
        const y2 = Math.round(y0 - 1000 * cosT);
        drawLine(out, x1, y1, x2, y2, [0, 255, 0]);
    }
    return out;
}

function drawLine(buf, x0, y0, x1, y1, color) {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
        buf.setPixel(x0, y0, color[0], color[1], color[2]);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x0 += sx; }
        if (e2 < dx) { err += dx; y0 += sy; }
    }
}