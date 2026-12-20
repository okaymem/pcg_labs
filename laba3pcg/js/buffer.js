
class ImageBuffer {
    /**
     * @param {number} width
     * @param {number} height
     */
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.data = new Uint8ClampedArray(width * height * 4);
    }

    static fromImageData(imgData) {
        const buf = new ImageBuffer(imgData.width, imgData.height);
        buf.data.set(imgData.data);
        return buf;
    }

    toImageData() {
        return new ImageData(new Uint8ClampedArray(this.data), this.width, this.height);
    }

   
    getPixel(x, y) {
        x = Math.max(0, Math.min(this.width - 1, x));
        y = Math.max(0, Math.min(this.height - 1, y));
        const i = (y * this.width + x) * 4;
        return [this.data[i], this.data[i + 1], this.data[i + 2], this.data[i + 3]];
    }

    setPixel(x, y, r, g, b, a = 255) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
        const i = (y * this.width + x) * 4;
        this.data[i] = r;
        this.data[i + 1] = g;
        this.data[i + 2] = b;
        this.data[i + 3] = a;
    }

    clone() {
        const buf = new ImageBuffer(this.width, this.height);
        buf.data.set(this.data);
        return buf;
    }

    toGray() {
        const g = new ImageBuffer(this.width, this.height);
        for (let i = 0; i < this.data.length; i += 4) {
            const v = Math.round(
                0.299 * this.data[i] +
                0.587 * this.data[i + 1] +
                0.114 * this.data[i + 2]
            );
            g.data[i] = g.data[i + 1] = g.data[i + 2] = v;
            g.data[i + 3] = 255;
        }
        return g;
    }
}