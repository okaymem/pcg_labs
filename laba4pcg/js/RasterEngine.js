export class RasterEngine {
  // 1. Пошаговый алгоритм (y = kx + b)
  static stepByStepLine(target, x0, y0, x1, y1) {
    if (x0 === x1 && y0 === y1) {
      target.setPixel(x0, y0, 1.0);
      return;
    }
    const dx = x1 - x0;
    const dy = y1 - y0;

    if (Math.abs(dx) >= Math.abs(dy)) {
      if (x0 > x1) { [x0, x1] = [x1, x0]; [y0, y1] = [y1, y0]; }
      const k = (y1 - y0) / (x1 - x0);
      const b = y0 - k * x0;
      for (let x = x0; x <= x1; x++) {
        target.setPixel(x, Math.round(k * x + b), 1.0);
      }
    } else {
      if (y0 > y1) { [x0, x1] = [x1, x0]; [y0, y1] = [y1, y0]; }
      const kInv = (x1 - x0) / (y1 - y0);
      const bInv = x0 - kInv * y0;
      for (let y = y0; y <= y1; y++) {
        target.setPixel(Math.round(kInv * y + bInv), y, 1.0);
      }
    }
  }

  // 2. Алгоритм ЦДА (Digital Differential Analyzer)
  static ddaLine(target, x0, y0, x1, y1) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    if (steps === 0) {
      target.setPixel(x0, y0, 1.0);
      return;
    }
    const xInc = dx / steps;
    const yInc = dy / steps;
    let x = x0;
    let y = y0;
    for (let i = 0; i <= steps; i++) {
      target.setPixel(Math.round(x), Math.round(y), 1.0);
      x += xInc;
      y += yInc;
    }
  }

  // 3. Обобщенный целочисленный алгоритм Брезенхема (все 8 октантов)
  static bresenhamLine(target, x0, y0, x1, y1) {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      target.setPixel(x0, y0, 1.0);
      if (x0 === x1 && y0 === y1) break;
      const e2 = err << 1;
      if (e2 > -dy) {
        err -= dy;
        x0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  // 4. Алгоритм Брезенхема для окружности (8-кратная симметрия)
  static bresenhamCircle(target, xc, yc, r) {
    if (r < 0) return;
    let x = 0;
    let y = r;
    let d = 3 - 2 * r;

    while (y >= x) {
      target.setPixel(xc + x, yc + y, 1.0);
      target.setPixel(xc - x, yc + y, 1.0);
      target.setPixel(xc + x, yc - y, 1.0);
      target.setPixel(xc - x, yc - y, 1.0);
      target.setPixel(xc + y, yc + x, 1.0);
      target.setPixel(xc - y, yc + x, 1.0);
      target.setPixel(xc + y, yc - x, 1.0);
      target.setPixel(xc - y, yc - x, 1.0);

      x++;
      if (d > 0) {
        y--;
        d = d + 4 * (x - y) + 10;
      } else {
        d = d + 4 * x + 6;
      }
    }
  }

  // 5. Алгоритм Ву (Wu's Anti-Aliasing) — честный расчет интенсивности
  static wuLine(target, x0, y0, x1, y1) {
    const steep = Math.abs(y1 - y0) > Math.abs(x1 - x0);
    if (steep) { [x0, y0] = [y0, x0]; [x1, y1] = [y1, x1]; }
    if (x0 > x1) { [x0, x1] = [x1, x0]; [y0, y1] = [y1, y0]; }

    const dx = x1 - x0;
    const dy = y1 - y0;
    const gradient = dx === 0 ? 1.0 : dy / dx;

    let y = y0;
    for (let x = x0; x <= x1; x++) {
      const yInt = Math.floor(y);
      const frac = y - yInt;
      if (steep) {
        target.setPixel(yInt, x, 1.0 - frac);
        target.setPixel(yInt + 1, x, frac);
      } else {
        target.setPixel(x, yInt, 1.0 - frac);
        target.setPixel(x, yInt + 1, frac);
      }
      y += gradient;
    }
  }

  // 6. Целочисленный алгоритм Кастла-Питвея (квадратичная дуга через алгоритм Евклида)
    // 6. Целочисленный алгоритм Кастла-Питвея / Брезенхема для квадратичной дуги
  // Строит параболу от (x0, y0) с контрольной точкой (x1, y0) в конечную точку (x1, y1)
  static castlePitewayArc(target, x0, y0, x1, y1) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const sx = dx >= 0 ? 1 : -1;
    const sy = dy >= 0 ? 1 : -1;
    const a = Math.abs(dx);
    const b = Math.abs(dy);

    if (a === 0 && b === 0) {
      target.setPixel(x0, y0, 1.0);
      return;
    }
    if (a === 0 || b === 0) {
      this.bresenhamLine(target, x0, y0, x1, y1);
      return;
    }

    let X = 0;
    let Y = 0;

    // Участок 1: наклон пологий (шагаем по X, проверяем середину Y + 0.5)
    while (X < a && b * (b * X + a * Y) <= a * (2 * a * b - b * X - a * Y)) {
      target.setPixel(x0 + X * sx, y0 + Y * sy, 1.0);
      const t = 2 * b * (X + 1) + a * (2 * Y + 1);
      const fMid = t * t - 8 * a * a * b * (2 * Y + 1);
      X++;
      if (fMid >= 0) {
        Y++;
      }
    }

    // Участок 2: наклон крутой (шагаем по Y, проверяем середину X + 0.5)
    while (Y <= b) {
      target.setPixel(x0 + X * sx, y0 + Y * sy, 1.0);
      if (Y === b) break;
      const t = b * (2 * X + 1) + 2 * a * (Y + 1);
      const fMid = t * t - 16 * a * a * b * (Y + 1);
      Y++;
      if (fMid <= 0 && X < a) {
        X++;
      }
    }
  }

}