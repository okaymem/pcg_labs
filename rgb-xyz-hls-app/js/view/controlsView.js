export function getElement(selector) {
    return document.querySelector(selector);
}

export function setModelUI(model, values) {
    document
        .querySelectorAll(`.control[data-model="${model}"]`)
        .forEach(element => {

            const key = element.dataset.key;
            const value = values[key];

            const numberInput = element.querySelector(".number");
            const rangeInput = element.querySelector(".range");
            const output = element.querySelector("output");

            if (model === "rgb") {
                numberInput.value = Math.round(value);
                output.textContent = Math.round(value);
            }
            else if (key === "h") {
                numberInput.value = Math.round(value);
                output.textContent = `${Math.round(value)}°`;
            }
            else {
                numberInput.value = Number(value).toFixed(2);
                output.textContent = `${Number(value).toFixed(2)}%`;
            }

            rangeInput.value = value;
        });
}


export function setResult(rgb, hex) {
    getElement("#hexValue").textContent = hex;
    getElement("#resultHex").textContent = hex;

    getElement("#resultRgb").textContent =
        `RGB(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)})`;

    getElement("#resultColor").style.background = hex;

    getElement("#colorPicker").value = hex;
    getElement("#hexInput").value = hex;
}


export function setHue(hue) {
    getElement("#hueSlider").value = hue;
    getElement("#hueValue").textContent =
        `${Math.round(hue)}°`;
}


export function showWarning(message) {
    const warning = getElement("#warning");

    warning.hidden = !message;
    warning.textContent = message || "";
}