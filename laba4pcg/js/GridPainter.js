export class GridPainter {
  constructor(canvas, virtualGrid) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.grid = virtualGrid;
    this.scale = 18;
  }

  draw(algo, p0, p1, radius) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const s = this.scale;

    ctx.clearRect(0, 0, w, h);

    const originX = Math.floor(w / 2);
    const originY = Math.floor(h / 2);

    const minCol = Math.floor(-originX / s) - 1;
    const maxCol = Math.ceil((w - originX) / s) + 1;
    const minRow = Math.floor(-(h - originY) / s) - 1;
    const maxRow = Math.ceil(originY / s) + 1;

    // 1. Отрисовка пикселей из VirtualGrid
    for (let gx = minCol; gx <= maxCol; gx++) {
      for (let gy = minRow; gy <= maxRow; gy++) {
        const intensity = this.grid.getIntensity(gx, gy);
        if (intensity > 0) {
          const px = originX + gx * s - s / 2;
          const py = originY - gy * s - s / 2;
          ctx.fillStyle = `rgba(14, 165, 233, ${intensity.toFixed(3)})`;
          ctx.fillRect(px, py, s, s);
        }
      }
    }

    // 2. Линии сетки
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx = minCol; gx <= maxCol; gx++) {
      const xPos = originX + gx * s - s / 2;
      ctx.moveTo(xPos, 0);
      ctx.lineTo(xPos, h);
    }
    for (let gy = minRow; gy <= maxRow; gy++) {
      const yPos = originY - gy * s - s / 2;
      ctx.moveTo(0, yPos);
      ctx.lineTo(w, yPos);
    }
    ctx.stroke();

    // 3. Главные оси координат X и Y
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, originY);
    ctx.lineTo(w, originY);
    ctx.moveTo(originX, 0);
    ctx.lineTo(originX, h);
    ctx.stroke();

    // 4. Подписи координат
    ctx.fillStyle = '#475569';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const stepLabel = s < 14 ? 5 : (s < 22 ? 2 : 1);

    for (let gx = minCol; gx <= maxCol; gx++) {
      if (gx !== 0 && gx % stepLabel === 0) {
        ctx.fillText(gx, originX + gx * s, originY + 4);
      }
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let gy = minRow; gy <= maxRow; gy++) {
      if (gy !== 0 && gy % stepLabel === 0) {
        ctx.fillText(gy, originX - 5, originY - gy * s);
      }
    }
    ctx.fillText('0', originX - 5, originY + 10);

    // 5. Идеальный математический контур (красный пунктир для визуального контроля)
    ctx.save();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
    ctx.lineWidth = 1.5;
ctx.setLineDash([5, 5]);
    ctx.beginPath();
    const sx0 = originX + p0.x * s;
    const sy0 = originY - p0.y * s;
    if (algo === 'circle') {
      ctx.arc(sx0, sy0, radius * s, 0, Math.PI * 2);
    } else if (algo === 'castle') {
      const sx1 = originX + p1.x * s;
      const sy1 = originY - p1.y * s;
      ctx.moveTo(sx0, sy0);
      ctx.quadraticCurveTo(sx1, sy0, sx1, sy1);
    } else {
      const sx1 = originX + p1.x * s;
      const sy1 = originY - p1.y * s;
      ctx.moveTo(sx0, sy0);
      ctx.lineTo(sx1, sy1);
    }
    ctx.stroke();
    ctx.restore();
  }

  screenToGrid(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const originX = Math.floor(this.canvas.width / 2);
    const originY = Math.floor(this.canvas.height / 2);
    const gx = Math.round((mx - originX) / this.scale);
    const gy = Math.round((originY - my) / this.scale);
    return { x: gx, y: gy };
  }
}
