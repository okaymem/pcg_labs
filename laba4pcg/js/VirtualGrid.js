export class VirtualGrid {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.buffer = new Float64Array(width * height);
  }

  clear() {
    this.buffer.fill(0.0);
  }

  setPixel(x, y, intensity = 1.0) {
    const gx = x + (this.width >> 1);
    const gy = (this.height >> 1) - y;
    if (gx >= 0 && gx < this.width && gy >= 0 && gy < this.height) {
      const idx = gy * this.width + gx;
      if (intensity > this.buffer[idx]) {
        this.buffer[idx] = intensity;
      }
    }
  }

  getIntensity(x, y) {
    const gx = x + (this.width >> 1);
    const gy = (this.height >> 1) - y;
    if (gx >= 0 && gx < this.width && gy >= 0 && gy < this.height) {
      return this.buffer[gy * this.width + gx];
    }
    return 0.0;
  }
}
