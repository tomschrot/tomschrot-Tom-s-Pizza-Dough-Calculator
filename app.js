const form = document.querySelector("#calculator-form");
const inputs = {
  count: document.querySelector("#pizza-count"),
  doughWeight: document.querySelector("#dough-weight"),
  hydration: document.querySelector("#hydration"),
  salt: document.querySelector("#salt"),
  yeast: document.querySelector("#yeast"),
  yeastType: document.querySelector("#yeast-type"),
  prefermentYeast: document.querySelector("#preferment-yeast"),
  prefermentYeastType: document.querySelector("#preferment-yeast-type"),
  prefermentType: document.querySelector("#preferment-type"),
  prefermentFlour: document.querySelector("#preferment-flour-input"),
  prefermentHydration: document.querySelector("#preferment-hydration"),
};
const prefermentPresets = {
  biga: { hydration: 50 },
  poolish: { hydration: 100 },
};
const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
let finalYeastRateIsCustom = false;
let prefermentYeastRateIsCustom = false;
let calculatorWasm;

function readNumber(input, label, min, max, integer = false) {
  const value = input.valueAsNumber;
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    throw new Error(`${label} must be ${integer ? "a whole number" : "a number"} from ${min} to ${max}.`);
  }
  return value;
}

function grams(value) {
  return `${numberFormat.format(value)} g`;
}

function setText(selector, value) {
  document.querySelector(selector).textContent = value;
}

function defaultFinalYeastPercent() {
  if (inputs.prefermentType.value !== "none") return 0;
  return inputs.yeastType.value === "dry" ? 0.5 : 1;
}

function defaultPrefermentYeastPercent() {
  return inputs.prefermentYeastType.value === "dry" ? 1.5 : 1;
}

function update() {
  const error = document.querySelector("#form-error");
  try {
    const count = readNumber(inputs.count, "Number of pizzas", 1, 100, true);
    const doughWeight = readNumber(inputs.doughWeight, "Dough per pizza", 50, 1000);
    const hydration = readNumber(inputs.hydration, "Hydration", 0, 200);
    const saltPercent = readNumber(inputs.salt, "Salt", 0, 10);
    const prefermentType = inputs.prefermentType.value;
    const finalYeastPercent = readNumber(inputs.yeast, "Final mix yeast", 0, 10);
    const prefermentFlour = prefermentType === "none"
      ? 0
      : readNumber(inputs.prefermentFlour, "Pre-ferment flour", 0, 100000, true);
    const prefermentHydration = prefermentType === "none"
      ? 0
      : readNumber(inputs.prefermentHydration, "Pre-ferment hydration", 0, 200);
    const prefermentYeastPercent = prefermentType === "none"
      ? 0
      : readNumber(inputs.prefermentYeast, "Pre-ferment yeast", 0, 10);

    const resultPointer = calculatorWasm.calculate(
      count,
      doughWeight,
      hydration,
      saltPercent,
      prefermentFlour,
      prefermentHydration,
      prefermentYeastPercent,
      finalYeastPercent,
      prefermentType === "none" ? 0 : 1,
    );
    const [
      targetWeight,
      flour,
      water,
      salt,
      prefermentWater,
      prefermentYeast,
      finalMixYeast,
      totalYeast,
      calculationError,
    ] = new Float64Array(calculatorWasm.memory.buffer, resultPointer, 9);
    if (calculationError === 1) {
      throw new Error("The ingredient percentages produce an invalid flour amount.");
    }
    if (calculationError === 2) {
      throw new Error("Pre-ferment flour cannot exceed total flour.");
    }
    if (calculationError === 3) {
      throw new Error("Pre-ferment water cannot exceed total water. Reduce its flour share or hydration, or increase dough hydration.");
    }

    setText("#batch-total", grams(targetWeight));
    setText("#yield-label", `${count} ${count === 1 ? "pizza" : "pizzas"}`);
    setText("#batch-flour-total", grams(flour));
    setText("#batch-water-total", grams(water));
    setText("#batch-salt-total", grams(salt));
    setText("#batch-yeast-label", "Total yeast");
    setText("#batch-yeast-total", grams(totalYeast));
    const flourPrefermentPart = document.querySelector("#flour-preferment-part");
    const waterPrefermentPart = document.querySelector("#water-preferment-part");
    const flourFinalMix = document.querySelector("#flour-final-mix");
    const waterFinalMix = document.querySelector("#water-final-mix");
    const prefermentYeastTotal = document.querySelector("#preferment-yeast-total");
    flourPrefermentPart.textContent = grams(prefermentFlour);
    waterPrefermentPart.textContent = grams(prefermentWater);
    flourFinalMix.textContent = grams(flour - prefermentFlour);
    waterFinalMix.textContent = grams(water - prefermentWater);
    prefermentYeastTotal.textContent = grams(prefermentYeast);
    setText("#salt-total", grams(salt));
    setText("#yeast-total", grams(finalMixYeast));
    setText("#dough-total", grams(targetWeight));

    error.hidden = true;
    error.textContent = "";
  } catch (validationError) {
    error.textContent = validationError.message;
    error.hidden = false;
  }
}

function updatePrefermentFields(recalculatePresetFlour = true) {
  const type = inputs.prefermentType.value;
  const isEnabled = type !== "none";
  const accordion = document.querySelector("#preferment-accordion");
  accordion.open = isEnabled;
  setText("#preferment-summary-type", inputs.prefermentType.selectedOptions[0].textContent.split("·")[0].trim());
  document.querySelector("#preferment-options").hidden = !isEnabled;
  if (!finalYeastRateIsCustom) inputs.yeast.value = defaultFinalYeastPercent();
  if (!prefermentYeastRateIsCustom) inputs.prefermentYeast.value = defaultPrefermentYeastPercent();
  if (prefermentPresets[type]) {
    inputs.prefermentHydration.value = prefermentPresets[type].hydration;
    const count = inputs.count.valueAsNumber;
    const doughWeight = inputs.doughWeight.valueAsNumber;
    const hydration = inputs.hydration.valueAsNumber;
    const salt = inputs.salt.valueAsNumber;
    const finalYeast = inputs.yeast.valueAsNumber;
    const prefermentYeast = inputs.prefermentYeast.valueAsNumber;
    if (recalculatePresetFlour && [count, doughWeight, hydration, salt, finalYeast, prefermentYeast].every(Number.isFinite)) {
      inputs.prefermentFlour.value = calculatorWasm.estimate_preferment_flour(
        count,
        doughWeight,
        hydration,
        salt,
        prefermentYeast,
        finalYeast,
      );
    }
  }
  update();
}

function updateYeastDefault() {
  if (!finalYeastRateIsCustom) inputs.yeast.value = defaultFinalYeastPercent();
  update();
}

function updatePrefermentYeastDefault() {
  if (!prefermentYeastRateIsCustom) {
    inputs.prefermentYeast.value = defaultPrefermentYeastPercent();
  }
  update();
}

async function initializeCalculator() {
  try {
    const response = await fetch("./WASM/calculator.wasm");
    if (!response.ok) {
      throw new Error(`Could not load the WebAssembly calculator (${response.status}).`);
    }
    const { instance } = await WebAssembly.instantiate(await response.arrayBuffer());
    calculatorWasm = instance.exports;
    if (!calculatorWasm.memory || !calculatorWasm.calculate || !calculatorWasm.estimate_preferment_flour) {
      throw new Error("The WebAssembly calculator is missing required exports.");
    }

    form.addEventListener("input", update);
    inputs.yeast.addEventListener("input", () => {
      finalYeastRateIsCustom = Number(inputs.yeast.value) !== defaultFinalYeastPercent();
    });
    inputs.prefermentYeast.addEventListener("input", () => {
      prefermentYeastRateIsCustom = Number(inputs.prefermentYeast.value) !== defaultPrefermentYeastPercent();
    });
    inputs.prefermentType.addEventListener("change", updatePrefermentFields);
    inputs.yeastType.addEventListener("change", updateYeastDefault);
    inputs.prefermentYeastType.addEventListener("change", updatePrefermentYeastDefault);
    updatePrefermentFields(false);
  } catch (error) {
    const formError = document.querySelector("#form-error");
    formError.textContent = `Unable to start the WebAssembly calculator: ${error.message}`;
    formError.hidden = false;
    console.error("WebAssembly calculator initialization failed:", error);
  }
}

initializeCalculator();

let installPrompt;
const installButton = document.querySelector("#install-button");
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});
installButton.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = undefined;
  installButton.hidden = true;
});
window.addEventListener("appinstalled", () => {
  installPrompt = undefined;
  installButton.hidden = true;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("Service worker registration failed:", error);
    });
  });
}
