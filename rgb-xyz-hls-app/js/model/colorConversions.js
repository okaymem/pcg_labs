
export function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

export function srgbToLinear(c) {
    c /= 255;

    if (c <= 0.04045) {
        return c / 12.92;
    }

    return Math.pow((c + 0.055) / 1.055, 2.4);
}

export function linearToSrgb(c) {
    if (c <= 0.0031308) {
        return 12.92 * c;
    }

    return 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}



export function rgbToXyz({ r, g, b }) {
    const R = srgbToLinear(r);
    const G = srgbToLinear(g);
    const B = srgbToLinear(b);

    return {
        x: (
            0.4124564 * R +
            0.3575761 * G +
            0.1804375 * B
        ) * 100,

        y: (
            0.2126729 * R +
            0.7151522 * G +
            0.0721750 * B
        ) * 100,

        z: (
            0.0193339 * R +
            0.1191920 * G +
            0.9503041 * B
        ) * 100
    };
}



export function xyzToRgb({ x, y, z }) {
    const X = x / 100;
    const Y = y / 100;
    const Z = z / 100;

    const R =
        3.2404542 * X -
        1.5371385 * Y -
        0.4985314 * Z;

    const G =
        -0.9692660 * X +
        1.8760108 * Y +
        0.0415560 * Z;

    const B =
        0.0556434 * X -
        0.2040259 * Y +
        1.0572252 * Z;

    const raw = {
        r: linearToSrgb(R) * 255,
        g: linearToSrgb(G) * 255,
        b: linearToSrgb(B) * 255
    };

    const clippedAny =
        raw.r < 0 || raw.r > 255 ||
        raw.g < 0 || raw.g > 255 ||
        raw.b < 0 || raw.b > 255;

    return {
        rgb: {
            r: clamp(raw.r, 0, 255),
            g: clamp(raw.g, 0, 255),
            b: clamp(raw.b, 0, 255)
        },
        clippedAny
    };
}



export function rgbToHls({ r, g, b }) {
    const R = r / 255;
    const G = g / 255;
    const B = b / 255;

    const max = Math.max(R, G, B);
    const min = Math.min(R, G, B);

    const l = (max + min) / 2;

    let h = 0;
    let s = 0;

    if (max !== min) {
        const d = max - min;

        s = l > 0.5
            ? d / (2 - max - min)
            : d / (max + min);

        if (max === R) {
            h = (G - B) / d + (G < B ? 6 : 0);
        } else if (max === G) {
            h = (B - R) / d + 2;
        } else {
            h = (R - G) / d + 4;
        }

        h *= 60;
    }

    return {
        h,
        l: l * 100,
        s: s * 100
    };
}


function hueToRgb(p, q, t) {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;

    if (t < 1 / 6) {
        return p + (q - p) * 6 * t;
    }

    if (t < 1 / 2) {
        return q;
    }

    if (t < 2 / 3) {
        return p + (q - p) * (2 / 3 - t) * 6;
    }

    return p;
}



export function hlsToRgb({ h, l, s }) {
    h = ((h % 360) + 360) % 360 / 360;
    l /= 100;
    s /= 100;

    if (s === 0) {
        return {
            r: l * 255,
            g: l * 255,
            b: l * 255
        };
    }

    const q = l < 0.5
        ? l * (1 + s)
        : l + s - l * s;

    const p = 2 * l - q;

    return {
        r: hueToRgb(p, q, h + 1 / 3) * 255,
        g: hueToRgb(p, q, h) * 255,
        b: hueToRgb(p, q, h - 1 / 3) * 255
    };
}



export function rgbToHex({ r, g, b }) {
    return "#" + [r, g, b]
        .map(value =>
            Math.round(value)
                .toString(16)
                .padStart(2, "0")
        )
        .join("")
        .toUpperCase();
}


export function hexToRgb(hex) {
    const value = hex.trim().replace("#", "");

    if (!/^[0-9a-fA-F]{6}$/.test(value)) {
        return null;
    }

    return {
        r: parseInt(value.slice(0, 2), 16),
        g: parseInt(value.slice(2, 4), 16),
        b: parseInt(value.slice(4, 6), 16)
    };
}