import { hlsToRgb, clamp } from "../model/colorConversions.js";

const canvas = document.querySelector("#palette");
const ctx = canvas.getContext("2d");

export function drawPalette(hue) {
    const width = canvas.width;
    const height = canvas.height;

    const image = ctx.createImageData(width, height);

    let index = 0;

    for (let y = 0; y < height; y++) {

        const lightness =
            (1 - y / (height - 1)) * 100;

        for (let x = 0; x < width; x++) {

            const saturation =
                x / (width - 1) * 100;

            const rgb = hlsToRgb({
                h: hue,
                l: lightness,
                s: saturation
            });

            image.data[index++] = Math.round(rgb.r);
            image.data[index++] = Math.round(rgb.g);
            image.data[index++] = Math.round(rgb.b);
            image.data[index++] = 255;
        }
    }

    ctx.putImageData(image, 0, 0);
}


export function positionCursor(hls) {
    const x =
        hls.s / 100 * canvas.clientWidth;

    const y =
        (1 - hls.l / 100) * canvas.clientHeight;

    const cursor =
        document.querySelector("#paletteCursor");

    cursor.style.left = `${x}px`;
    cursor.style.top = `${y}px`;
}


export function getPaletteElement() {
    return canvas;
}


export function getPaletteCoordinates(event) {

    const rect = canvas.getBoundingClientRect();

    const x = clamp(
        event.clientX - rect.left,
        0,
        rect.width
    );

    const y = clamp(
        event.clientY - rect.top,
        0,
        rect.height
    );

    return {
        s: x / rect.width * 100,
        l: (1 - y / rect.height) * 100
    };
}