import { VirtualGrid } from './virtualGrid.js';
import { RasterEngine } from './RasterEngine.js';
import { GridPainter } from './GridPainter.js';

const virtualGrid = new VirtualGrid(200, 200);
const canvas = document.getElementById('gridCanvas');
const painter = new GridPainter(canvas, virtualGrid);

const algoSelect = document.getElementById('algoSelect');
const x0Input = document.getElementById('x0');
const y0Input = document.getElementById('y0');
const x1Input = document.getElementById('x1');
const y1Input = document.getElementById('y1');
const radiusInput = document.getElementById('radius');
const scaleRange = document.getElementById('scaleRange');
const statusBar = document.getElementById('statusBar');

function updateInputsVisibility() {
  const algo = algoSelect.value;
  const isCircle = algo === 'circle';
  document.getElementById('endPointRow').style.display = isCircle ? 'none' : 'flex';
  document.getElementById('radiusRow').style.display = isCircle ? 'flex' : 'none';
  document.getElementById('wuExplanation').style.display = algo === 'wu' ? 'block' : 'none';
  document.getElementById('lblX0').textContent = isCircle ? 'Xc (Центр)' : 'X0 (Начало)';
  document.getElementById('lblY0').textContent = isCircle ? 'Yc (Центр)' : 'Y0 (Начало)';
}

function renderScene() {
  const algo = algoSelect.value;
  const x0 = parseInt(x0Input.value, 10) || 0;
  const y0 = parseInt(y0Input.value, 10) || 0;
  const x1 = parseInt(x1Input.value, 10) || 0;
  const y1 = parseInt(y1Input.value, 10) || 0;
  const r  = parseInt(radiusInput.value, 10) || 0;
  painter.scale = parseInt(scaleRange.value, 10) || 18;

  virtualGrid.clear();

  const t0 = performance.now();
  switch (algo) {
    case 'step':      RasterEngine.stepByStepLine(virtualGrid, x0, y0, x1, y1); break;
    case 'dda':       RasterEngine.ddaLine(virtualGrid, x0, y0, x1, y1); break;
    case 'bresenham': RasterEngine.bresenhamLine(virtualGrid, x0, y0, x1, y1); break;
    case 'circle':    RasterEngine.bresenhamCircle(virtualGrid, x0, y0, r); break;
    case 'wu':        RasterEngine.wuLine(virtualGrid, x0, y0, x1, y1); break;
    case 'castle':    RasterEngine.castlePitewayArc(virtualGrid, x0, y0, x1, y1); break;
  }
  const dt = (performance.now() - t0).toFixed(4);

  painter.draw(algo, { x: x0, y: y0 }, { x: x1, y: y1 }, r);
  statusBar.textContent = `Алгоритм выполнен за ${dt} мс. Красный пунктир — идеальный контур.`;
}

// События UI редактора
algoSelect.addEventListener('change', () => {
  updateInputsVisibility();
  renderScene();
});

[x0Input, y0Input, x1Input, y1Input, radiusInput].forEach((el) => {
  el.addEventListener('change', renderScene);
});

scaleRange.addEventListener('input', () => {
  document.getElementById('scaleVal').textContent = scaleRange.value;
  renderScene();
});

document.getElementById('renderBtn').addEventListener('click', renderScene);

document.getElementById('resetBtn').addEventListener('click', () => {
  x0Input.value = -10;
  y0Input.value = -6;
  x1Input.value = 12;
  y1Input.value = 8;
  renderScene();
});

// Выбор точек мышью на сетке
canvas.addEventListener('mousemove', (e) => {
  const pt = painter.screenToGrid(e.clientX, e.clientY);
  const inten = virtualGrid.getIntensity(pt.x, pt.y);
  statusBar.textContent = `Ячейка сетки: (${pt.x}, ${pt.y}) | Интенсивность пикселя: ${(inten * 100).toFixed(0)}% | ЛКМ — точка 1, Shift+ЛКМ — точка 2`;
});

canvas.addEventListener('mousedown', (e) => {
  const pt = painter.screenToGrid(e.clientX, e.clientY);
  if (e.shiftKey || e.button === 2) {
    x1Input.value = pt.x;
    y1Input.value = pt.y;
  } else {
    x0Input.value = pt.x;
    y0Input.value = pt.y;
  }
  renderScene();
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Переключение вкладок
const tabEditorBtn = document.getElementById('tabEditorBtn');
const tabBenchBtn = document.getElementById('tabBenchBtn');

tabEditorBtn.addEventListener('click', () => {
  tabEditorBtn.classList.add('active');
  tabBenchBtn.classList.remove('active');
  document.getElementById('editorView').style.display = 'flex';
  document.getElementById('benchmarkView').style.display = 'none';
});

tabBenchBtn.addEventListener('click', () => {
  tabBenchBtn.classList.add('active');
  tabEditorBtn.classList.remove('active');
  document.getElementById('editorView').style.display = 'none';
  document.getElementById('benchmarkView').style.display = 'flex';
});

/**
 * ============================================================================
 * МОДУЛЬ БЕНЧМАРКА И ГРАФИКОВ
 * ============================================================================
 */
function generateRandomSegments(count, fixedLen = null) {
  const segs = new Array(count);
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.05;
    const len = fixedLen !== null ? fixedLen : 20 + Math.floor(Math.random() * 180);
    segs[i] = {
      x0: 0,
      y0: 0,
      x1: Math.round(Math.cos(angle) * len),
      y1: Math.round(Math.sin(angle) * len)
    };
  }
  return segs;
}

function runAlgoOnSegment(algoId, grid, s) {
  switch (algoId) {
    case 'step':      RasterEngine.stepByStepLine(grid, s.x0, s.y0, s.x1, s.y1); break;
    case 'dda':       RasterEngine.ddaLine(grid, s.x0, s.y0, s.x1, s.y1); break;
    case 'bresenham': RasterEngine.bresenhamLine(grid, s.x0, s.y0, s.x1, s.y1); break;
    case 'wu':        RasterEngine.wuLine(grid, s.x0, s.y0, s.x1, s.y1); break;
  }
}

document.getElementById('runBenchBtn').addEventListener('click', () => {
  const btn = document.getElementById('runBenchBtn');
  const benchStatus = document.getElementById('benchStatus');
  btn.disabled = true;
  benchStatus.textContent = 'Выполняется прогрев JIT и генерация 100 000 примитивов...';

  setTimeout(() => {
    const benchGrid = new VirtualGrid(500, 500);
    const algos = [
      { id: 'step',      name: 'Пошаговый (y=kx+b)', color: '#f87171', note: 'Деление и Math.round на каждом шаге' },
      { id: 'dda',       name: 'ЦДА (DDA)',          color: '#fbbf24', note: 'Сложение float + Math.round' },
      { id: 'bresenham', name: 'Брезенхем (линия)',  color: '#34d399', note: 'Только целые числа и битовый сдвиг' },
      { id: 'wu',        name: 'Сглаживание Ву',     color: '#38bdf8', note: '2 пикселя на шаг + расчет дробной части' }
    ];

    const counts = [20000, 40000, 60000, 80000, 100000];
    const maxSegments = generateRandomSegments(100000);
    const countResults = {};
    algos.forEach((a) => {
      countResults[a.id] = [];
    });

    // Прогрев JIT
    for (let i = 0; i < 2000; i++) {
      RasterEngine.bresenhamLine(benchGrid, 0, 0, 50, 30);
      RasterEngine.ddaLine(benchGrid, 0, 0, 50, 30);
    }

    // 1. Зависимость от количества отрезков
    for (const c of counts) {
      for (const a of algos) {
        benchGrid.clear();
        const t0 = performance.now();
        for (let i = 0; i < c; i++) {
          runAlgoOnSegment(a.id, benchGrid, maxSegments[i]);
        }
        countResults[a.id].push(performance.now() - t0);
      }
    }

    // 2. Окружности (50 000) и Кастл-Питвей (50 000)
    benchGrid.clear();
    const tCirc0 = performance.now();
    for (let i = 0; i < 50000; i++) {
      RasterEngine.bresenhamCircle(benchGrid, 0, 0, 10 + (i % 150));
    }
    const dtCircle = performance.now() - tCirc0;

    benchGrid.clear();
    const tCastle0 = performance.now();
    for (let i = 0; i < 50000; i++) {
      RasterEngine.castlePitewayArc(benchGrid, 0, 0, 40 + (i % 60), 20 + (i % 40));
    }
    const dtCastle = performance.now() - tCastle0;

    // 3. Зависимость от длины отрезка
    const lengths = [20, 60, 100, 140, 180];
    const lenResults = {};
    algos.forEach((a) => {
      lenResults[a.id] = [];
    });

    for (const L of lengths) {
      const segsL = generateRandomSegments(20000, L);
      for (const a of algos) {
        benchGrid.clear();
        const t0 = performance.now();
        for (let i = 0; i < 20000; i++) {
          runAlgoOnSegment(a.id, benchGrid, segsL[i]);
        }
        lenResults[a.id].push(performance.now() - t0);
      }
    }

    drawLineChart('chartCount', counts.map((v) => `${v / 1000}k`), algos, countResults);
    drawLineChart('chartLength', lengths.map((v) => `${v} px`), algos, lenResults);

    const tbody = document.querySelector('#benchTable tbody');
    tbody.innerHTML = '';
    algos.forEach((a) => {
      const time100k = countResults[a.id][countResults[a.id].length - 1];
      const speed = Math.round(100000 / (time100k / 1000)).toLocaleString('ru-RU');
      tbody.innerHTML += `<tr>
        <td style="color:${a.color}; font-weight:600;">${a.name}</td>
        <td>100 000 отрезков</td>
        <td><b>${time100k.toFixed(2)} мс</b></td>
        <td>${speed} / сек</td>
        <td>${a.note}</td>
      </tr>`;
    });

    tbody.innerHTML += `<tr>
      <td style="color:#c084fc; font-weight:600;">Брезенхем (окружность)</td>
      <td>50 000 окружностей</td>
      <td><b>${dtCircle.toFixed(2)} мс</b></td>
      <td>${Math.round(50000 / (dtCircle / 1000)).toLocaleString('ru-RU')} / сек</td>
      <td>8-кратная симметрия, целочисленный</td>
    </tr>`;

    tbody.innerHTML += `<tr>
      <td style="color:#f472b6; font-weight:600;">Кастл-Питвей (дуга)</td>
      <td>50 000 дуг</td>
      <td><b>${dtCastle.toFixed(2)} мс</b></td>
      <td>${Math.round(50000 / (dtCastle / 1000)).toLocaleString('ru-RU')} / сек</td>
      <td>Алгоритм Евклида + коды Фримена</td>
    </tr>`;

    btn.disabled = false;
    benchStatus.textContent = 'Тестирование завершено!';
  }, 50);
});

function drawLineChart(canvasId, xLabels, series, dataMap) {
  const c = document.getElementById(canvasId);
  const ctx = c.getContext('2d');
  const w = c.width;
  const h = c.height;
  ctx.clearRect(0, 0, w, h);

  const padL = 48;
  const padR = 20;
  const padT = 36;
  const padB = 32;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  let maxVal = 0;
  series.forEach((s) => {
    dataMap[s.id].forEach((v) => {
      if (v > maxVal) maxVal = v;
    });
  });
  maxVal = Math.ceil(maxVal * 1.15) || 10;

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  for (let i = 0; i <= 5; i++) {
    const val = (maxVal / 5) * i;
    const y = padT + plotH - (plotH * i) / 5;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
    ctx.fillText(val.toFixed(1), padL - 6, y);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  xLabels.forEach((lbl, idx) => {
    const x = padL + (plotW * idx) / (xLabels.length - 1);
    ctx.fillText(lbl, x, padT + plotH + 8);
  });

  series.forEach((s) => {
    const pts = dataMap[s.id];
    ctx.strokeStyle = s.color;
    ctx.fillStyle = s.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    pts.forEach((v, idx) => {
      const x = padL + (plotW * idx) / (xLabels.length - 1);
      const y = padT + plotH - (v / maxVal) * plotH;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    pts.forEach((v, idx) => {
      const x = padL + (plotW * idx) / (xLabels.length - 1);
      const y = padT + plotH - (v / maxVal) * plotH;
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  let lx = padL;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  series.forEach((s) => {
    ctx.fillStyle = s.color;
    ctx.fillRect(lx, 12, 10, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(s.name, lx + 14, 17);
    lx += ctx.measureText(s.name).width + 26;
  });
}

updateInputsVisibility();
renderScene();
