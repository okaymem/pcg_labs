export function parseInput(text) {
  const lines = text.split(/\r?\n/).map(s => s.trim()).filter(s => s.length > 0);
  if (lines.length < 2) throw new Error("Недостаточно данных");

  const n = parseInt(lines[0], 10);
  if (isNaN(n) || n < 0) throw new Error("Неверное число отрезков");

  const segs = [];
  for (let i = 1; i <= n; i++) {
    const p = lines[i].split(/\s+/).map(Number);
    if (p.length !== 4 || p.some(isNaN)) {
      throw new Error("Неверная строка отрезка: " + lines[i]);
    }
    segs.push({ x1: p[0], y1: p[1], x2: p[2], y2: p[3] });
  }

  const win = lines[n + 1].split(/\s+/).map(Number);
  if (win.length !== 4 || win.some(isNaN)) throw new Error("Неверная строка окна");

  return {
    segments: segs,
    window: { xmin: win[0], ymin: win[1], xmax: win[2], ymax: win[3] }
  };
}

export function parsePolygon(str) {
  if (!str || !str.trim()) return null;
  return str.split(";").map(s => s.trim()).filter(Boolean).map(s => {
    const p = s.split(",").map(Number);
    if (p.length !== 2 || p.some(isNaN)) throw new Error("Неверная вершина: " + s);
    return { x: p[0], y: p[1] };
  });
}