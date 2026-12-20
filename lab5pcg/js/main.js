import { parseInput, parsePolygon } from "./parser.js";
import { EPS, eq, sutherlandCohen, cyrusBeck } from "./algorithms.js";

// ---------- Модель ----------
const model = {
  segments: [],
  window: null,
  convex: null,
  resultsWindow: null,   // результаты Сазерленда–Коэна
  resultsConvex: null    // результаты Сайруса–Бека
};

// ---------- Canvas ----------
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
  const wrap = canvas.parentElement;
  const dpr = window.devicePixelRatio || 1;
  const w = wrap.clientWidth, h = wrap.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

function computeTransform() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const pad = 30;
  let minX = -10, maxX = 10, minY = -10, maxY = 10;

  const pts = [];
  if (model.window) {
    pts.push([model.window.xmin, model.window.ymin]);
    pts.push([model.window.xmax, model.window.ymax]);
  }
  for (const s of model.segments) {
    pts.push([s.x1, s.y1], [s.x2, s.y2]);
  }
  if (model.convex) for (const p of model.convex) pts.push([p.x, p.y]);

  if (pts.length) {
    minX = Math.min(...pts.map(p => p[0]));
    maxX = Math.max(...pts.map(p => p[0]));
    minY = Math.min(...pts.map(p => p[1]));
    maxY = Math.max(...pts.map(p => p[1]));
  }
  if (eq(minX, maxX)) { minX -= 1; maxX += 1; }
  if (eq(minY, maxY)) { minY -= 1; maxY += 1; }

  const sx = (w - 2 * pad) / (maxX - minX);
  const sy = (h - 2 * pad) / (maxY - minY);
  const s = Math.min(sx, sy);
  const ox = (w - s * (maxX - minX)) / 2 - s * minX;
  const oy = (h - s * (maxY - minY)) / 2 + s * maxY;

  return {
    toScreen: (x, y) => [ox + s * x, oy - s * y],
    scale: s,
    bounds: { minX, maxX, minY, maxY }
  };
}

function niceStep(range) {
  const raw = range / 10;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / pow;
  let m;
  if (n < 1.5) m = 1;
  else if (n < 3) m = 2;
  else if (n < 7) m = 5;
  else m = 10;
  return m * pow;
}

function draw() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);

  const tr = computeTransform();
  const { toScreen, bounds } = tr;

  // Сетка
  ctx.strokeStyle = "#e6e6e6";
  ctx.lineWidth = 1;
  const step = niceStep(bounds.maxX - bounds.minX);
  for (let x = Math.ceil(bounds.minX / step) * step; x <= bounds.maxX; x += step) {
    const [px] = toScreen(x, 0);
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, h);
    ctx.stroke();
  }
  for (let y = Math.ceil(bounds.minY / step) * step; y <= bounds.maxY; y += step) {
    const [, py] = toScreen(0, y);
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(w, py);
    ctx.stroke();
  }

  // Оси
  ctx.strokeStyle = "#999";
  ctx.lineWidth = 1;
  {
    const [px0] = toScreen(0, 0);
    const [, py0] = toScreen(0, 0);
    ctx.beginPath();
    ctx.moveTo(px0, 0); ctx.lineTo(px0, h);
    ctx.moveTo(0, py0); ctx.lineTo(w, py0);
    ctx.stroke();
  }

  // Отсекающее окно
  if (model.window) {
    const { xmin, ymin, xmax, ymax } = model.window;
    const [ax, ay] = toScreen(xmin, ymin);
    const [bx, by] = toScreen(xmax, ymax);
    ctx.strokeStyle = "#2c3e50";
    ctx.lineWidth = 2;
    ctx.strokeRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay));
    ctx.fillStyle = "rgba(44,62,80,0.06)";
    ctx.fillRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay));
  }

  // Исходные отрезки
  ctx.strokeStyle = "#c0392b";
  ctx.lineWidth = 1.5;
  for (const s of model.segments) {
    const [ax, ay] = toScreen(s.x1, s.y1);
    const [bx, by] = toScreen(s.x2, s.y2);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }

  // Видимые части (Сазерленд–Коэн, окно)
  if (model.resultsWindow) {
    ctx.strokeStyle = "#27ae60";
    ctx.lineWidth = 2.5;
    for (const r of model.resultsWindow) {
      if (r.visible) {
        const [ax, ay] = toScreen(r.x1, r.y1);
        const [bx, by] = toScreen(r.x2, r.y2);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    }
  }

  // Выпуклый многоугольник (отсекатель)
  if (model.convex && model.convex.length >= 3) {
    ctx.strokeStyle = "#2c3e50";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    model.convex.forEach((p, i) => {
      const [px, py] = toScreen(p.x, p.y);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Видимые части (Сайрус–Бек, многоугольник)
  if (model.resultsConvex) {
    ctx.strokeStyle = "#e67e22";
    ctx.lineWidth = 2.5;
    for (const r of model.resultsConvex) {
      if (r.visible) {
        const [ax, ay] = toScreen(r.x1, r.y1);
        const [bx, by] = toScreen(r.x2, r.y2);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    }
  }
}

// ---------- Запуск ----------
function run() {
  const text = document.getElementById("dataInput").value;

  let data;
  try {
    data = parseInput(text);
  } catch (e) {
    alert("Ошибка входных данных: " + e.message);
    return;
  }

  model.segments = data.segments;
  model.window = data.window;

  try {
    model.convex = parsePolygon(document.getElementById("convexInput").value);
  } catch (e) {
    alert("Ошибка многоугольника: " + e.message);
    return;
  }

  // Сазерленд–Коэн (прямоугольное окно)
  const resWindow = [];
  let opsS = 0, visS = 0;
  for (const seg of model.segments) {
    const r = sutherlandCohen(seg, model.window);
    opsS += r.ops;
    if (r.visible) visS++;
    resWindow.push(r);
  }
  model.resultsWindow = resWindow;

  // Сайрус–Бек (выпуклый многоугольник)
  let opsC = 0, visC = 0;
  model.resultsConvex = null;
  if (model.convex && model.convex.length >= 3) {
    const resConvex = [];
    for (const seg of model.segments) {
      const r = cyrusBeck(seg, model.convex);
      opsC += r.ops;
      if (r.visible) visC++;
      resConvex.push(r);
    }
    model.resultsConvex = resConvex;
  }

  let stats = `Отрезков: ${model.segments.length}\n`;
  stats += `Сазерленд–Коэн (окно): видимых ${visS}, умножений/делений ${opsS}\n`;
  if (model.resultsConvex) {
    stats += `Сайрус–Бек (многоугольник): видимых ${visC}, умножений/делений ${opsC}\n`;
  } else {
    stats += `Сайрус–Бек: многоугольник не задан\n`;
  }
  document.getElementById("stats").textContent = stats;

  draw();
}

// ---------- Демо ----------
function fillDemo() {
  const demo = `8
-3 2 5 4
-4 -2 4 3
0 -1 0 1
2 2 2 2
-5 0 5 0
0 5 0 -5
1 1 1 1
-2 -2 -1 -1
-4 -4 4 4`;
  document.getElementById("dataInput").value = demo;
  document.getElementById("convexInput").value = "-1,-1; 3,-1; 3,3; -1,3";
}

// ---------- События ----------
document.getElementById("runBtn").addEventListener("click", run);
document.getElementById("demoBtn").addEventListener("click", () => {
  fillDemo();
  run();
});

document.getElementById("fileInput").addEventListener("change", (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const reader = new FileReader();
  reader.onload = () => {
    document.getElementById("dataInput").value = reader.result;
    run();
  };
  reader.readAsText(f);
});

window.addEventListener("resize", resizeCanvas);

// Инициализация
fillDemo();
resizeCanvas();
run();