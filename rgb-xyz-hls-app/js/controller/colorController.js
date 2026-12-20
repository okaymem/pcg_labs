
import {
    clamp,
    rgbToXyz,
    xyzToRgb,
    rgbToHls,
    hlsToRgb,
    rgbToHex,
    hexToRgb
} from "../model/colorConversions.js";

import {
    setModelUI,
    setResult,
    setHue,
    showWarning
} from "../view/controlsView.js";

import {
    drawPalette,
    positionCursor,
    getPaletteElement,
    getPaletteCoordinates
} from "../view/paletteView.js";


const state = {
    rgb: {
        r: 51,
        g: 102,
        b: 204
    },

    xyz: {
        x: 0,
        y: 0,
        z: 0
    },

    hls: {
        h: 0,
        l: 0,
        s: 0
    }
};


function updateView() {
    const hex = rgbToHex(state.rgb);

    setModelUI("rgb", state.rgb);
    setModelUI("xyz", state.xyz);
    setModelUI("hls", state.hls);

    setResult(state.rgb, hex);
    setHue(state.hls.h);

    drawPalette(state.hls.h);
    positionCursor(state.hls);
}



function updateFromRgb(rgb) {

    state.rgb = {
        r: clamp(rgb.r, 0, 255),
        g: clamp(rgb.g, 0, 255),
        b: clamp(rgb.b, 0, 255)
    };

    state.xyz = rgbToXyz(state.rgb);
    state.hls = rgbToHls(state.rgb);

    showWarning("");
    updateView();
}


function updateFromXyz(xyz) {

    const converted = xyzToRgb(xyz);

    state.rgb = converted.rgb;

    state.xyz = {
        x: clamp(xyz.x, 0, 100),
        y: clamp(xyz.y, 0, 100),
        z: clamp(xyz.z, 0, 100)
    };

    state.hls = rgbToHls(state.rgb);

    updateView();

    if (converted.clippedAny) {
        showWarning(
            "При переводе XYZ -> RGB часть значения вышла за диапазон 0...255. Значение было ограничено."
        );
    } else {
        showWarning("");
    }
}


function updateFromHls(hls) {

    state.hls = {
        h: clamp(hls.h, 0, 360),
        l: clamp(hls.l, 0, 100),
        s: clamp(hls.s, 0, 100)
    };

    state.rgb = hlsToRgb(state.hls);
    state.xyz = rgbToXyz(state.rgb);

    showWarning("");
    updateView();
}


function changeComponent(model, key, value) {

    const limits = {
        rgb: {
            r: [0, 255],
            g: [0, 255],
            b: [0, 255]
        },

        xyz: {
            x: [0, 100],
            y: [0, 100],
            z: [0, 100]
        },

        hls: {
            h: [0, 360],
            l: [0, 100],
            s: [0, 100]
        }
    };

    const [min, max] = limits[model][key];

    value = clamp(Number(value) || 0, min, max);

    const values = {
        ...state[model],
        [key]: value
    };

    if (model === "rgb") {
        updateFromRgb(values);
    }

    if (model === "xyz") {
        updateFromXyz(values);
    }

    if (model === "hls") {
        updateFromHls(values);
    }
}


export function initController() {

    document.querySelectorAll(".control").forEach(control => {

        const model = control.dataset.model;
        const key = control.dataset.key;

        const number =
            control.querySelector(".number");

        const range =
            control.querySelector(".range");


        range.addEventListener("input", event => {
            changeComponent(
                model,
                key,
                event.target.value
            );
        });


        number.addEventListener("change", event => {
            changeComponent(
                model,
                key,
                event.target.value
            );
        });


        number.addEventListener("keydown", event => {

            if (event.key === "Enter") {
                changeComponent(
                    model,
                    key,
                    event.target.value
                );
            }
        });
    });

    document
        .querySelector("#hueSlider")
        .addEventListener("input", event => {

            updateFromHls({
                h: Number(event.target.value),
                l: state.hls.l,
                s: state.hls.s
            });
        });

    document
        .querySelector("#colorPicker")
        .addEventListener("input", event => {

            const rgb = hexToRgb(event.target.value);

            if (rgb) {
                updateFromRgb(rgb);
            }
        });

    document
        .querySelector("#hexInput")
        .addEventListener("change", event => {

            const rgb = hexToRgb(event.target.value);

            if (rgb) {
                updateFromRgb(rgb);
            } else {
                showWarning(
                    "HEX должен иметь формат #RRGGBB."
                );

                event.target.value =
                    rgbToHex(state.rgb);
            }
        });


    const palette = getPaletteElement();

    palette.addEventListener("pointerdown", event => {

        palette.setPointerCapture?.(
            event.pointerId
        );

        pickPaletteColor(event);
    });


    palette.addEventListener("pointermove", event => {

        if (event.buttons) {
            pickPaletteColor(event);
        }
    });



    document
        .querySelector("#resetBtn")
        .addEventListener("click", () => {

            updateFromRgb({
                r: 51,
                g: 102,
                b: 204
            });
        });


    window.addEventListener(
        "resize",
        () => positionCursor(state.hls)
    );


    updateFromRgb(state.rgb);
}


function pickPaletteColor(event) {

    const coordinates =
        getPaletteCoordinates(event);

    updateFromHls({
        h: state.hls.h,
        l: coordinates.l,
        s: coordinates.s
    });
}