import {
    rgbToXyz,
    xyzToRgb,
    rgbToHls,
    hlsToRgb
} from "./js/model/colorConversions.js";

function assert(condition, message) {
    if (!condition) {
        throw new Error("❌ " + message);
    }

    console.log("✅ " + message);
}

function closeTo(actual, expected, epsilon = 0.01) {
    return Math.abs(actual - expected) < epsilon;
}

{
    const result = rgbToXyz({ r: 255, g: 0, b: 0 });

    assert(closeTo(result.x, 41.24564), "RGB(255,0,0) → X");
    assert(closeTo(result.y, 21.26729), "RGB(255,0,0) → Y");
    assert(closeTo(result.z, 1.93339), "RGB(255,0,0) → Z");
}
{
    const result = rgbToXyz({ r: 0, g: 255, b: 0 });

    assert(closeTo(result.x, 35.75761), "RGB(0,255,0) → X");
    assert(closeTo(result.y, 71.51520), "RGB(0,255,0) → Y");
    assert(closeTo(result.z, 11.91920), "RGB(0,255,0) → Z");
}

{
    const result = rgbToXyz({ r: 0, g: 0, b: 255 });

    assert(closeTo(result.x, 18.04375), "RGB(0,0,255) → X");
    assert(closeTo(result.y, 7.21750), "RGB(0,0,255) → Y");
    assert(closeTo(result.z, 95.03041), "RGB(0,0,255) → Z");
}

{
    const result = xyzToRgb({
        x: 41.24564,
        y: 21.26729,
        z: 1.93339
    });

    assert(closeTo(result.rgb.r, 255, 0.1), "XYZ красного → R");
    assert(closeTo(result.rgb.g, 0, 0.1), "XYZ красного → G");
    assert(closeTo(result.rgb.b, 0, 0.1), "XYZ красного → B");
}

{
    const result = xyzToRgb({
        x: 35.75761,
        y: 71.51520,
        z: 11.91920
    });

    assert(closeTo(result.rgb.r, 0, 0.1), "XYZ зелёного → R");
    assert(closeTo(result.rgb.g, 255, 0.1), "XYZ зелёного → G");
    assert(closeTo(result.rgb.b, 0, 0.1), "XYZ зелёного → B");
}

{
    const result = rgbToHls({ r: 255, g: 0, b: 0 });

    assert(closeTo(result.h, 0), "Красный → H");
    assert(closeTo(result.l, 50), "Красный → L");
    assert(closeTo(result.s, 100), "Красный → S");
}

{
    const result = rgbToHls({ r: 0, g: 255, b: 0 });

    assert(closeTo(result.h, 120), "Зелёный → H");
    assert(closeTo(result.l, 50), "Зелёный → L");
    assert(closeTo(result.s, 100), "Зелёный → S");
}

{
    const result = rgbToHls({ r: 0, g: 0, b: 255 });

    assert(closeTo(result.h, 240), "Синий → H");
    assert(closeTo(result.l, 50), "Синий → L");
    assert(closeTo(result.s, 100), "Синий → S");
}

{
    const result = hlsToRgb({
        h: 0,
        l: 50,
        s: 100
    });

    assert(closeTo(result.r, 255), "HLS красного → R");
    assert(closeTo(result.g, 0), "HLS красного → G");
    assert(closeTo(result.b, 0), "HLS красного → B");
}

{
    const result = hlsToRgb({
        h: 120,
        l: 50,
        s: 100
    });

    assert(closeTo(result.r, 0), "HLS зелёного → R");
    assert(closeTo(result.g, 255), "HLS зелёного → G");
    assert(closeTo(result.b, 0), "HLS зелёного → B");
}

console.log("\n Все тесты пройдены!");