const form = document.querySelector("#calculator-form");
const inputs = {
  count: document.querySelector("#pizza-count"),
  doughWeight: document.querySelector("#dough-weight"),
  hydration: document.querySelector("#hydration"),
  salt: document.querySelector("#salt"),
  yeast: document.querySelector("#yeast"),
  yeastType: document.querySelector("#yeast-type"),
  prefermentType: document.querySelector("#preferment-type"),
  prefermentFlour: document.querySelector("#preferment-flour-input"),
  prefermentHydration: document.querySelector("#preferment-hydration"),
};
const prefermentPresets = {
  biga: { hydration: 50 },
  poolish: { hydration: 100 },
};
const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
let previousYeastType = inputs.yeastType.value;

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

function update() {
  const error = document.querySelector("#form-error");
  try {
    const count = readNumber(inputs.count, "Number of pizzas", 1, 100, true);
    const doughWeight = readNumber(inputs.doughWeight, "Dough per pizza", 50, 1000);
    const hydration = readNumber(inputs.hydration, "Hydration", 0, 200);
    const saltPercent = readNumber(inputs.salt, "Salt", 0, 10);
    const yeastPercent = readNumber(inputs.yeast, "Yeast", 0, 10);
    const prefermentType = inputs.prefermentType.value;
    const prefermentFlour = prefermentType === "none"
      ? 0
      : readNumber(inputs.prefermentFlour, "Pre-ferment flour", 0, 100000, true);
    const prefermentHydration = prefermentType === "none"
      ? 0
      : readNumber(inputs.prefermentHydration, "Pre-ferment hydration", 0, 200);

    const targetWeight = count * doughWeight;
    const flour = targetWeight / (1 + hydration / 100 + saltPercent / 100 + yeastPercent / 100);
    const water = flour * hydration / 100;
    const salt = flour * saltPercent / 100;
    const yeast = flour * yeastPercent / 100;
    if (prefermentFlour > flour) {
      throw new Error("Pre-ferment flour cannot exceed total flour.");
    }
    const prefermentWater = prefermentFlour * prefermentHydration / 100;
    if (prefermentWater > water) {
      throw new Error("Pre-ferment water cannot exceed total water. Reduce its flour share or hydration, or increase dough hydration.");
    }

    setText("#batch-total", grams(targetWeight));
    setText("#yield-label", `${count} ${count === 1 ? "pizza" : "pizzas"}`);
    setText("#batch-flour-total", grams(flour));
    setText("#batch-water-total", grams(water));
    setText("#batch-salt-total", grams(salt));
    setText("#batch-yeast-label", inputs.yeastType.value === "dry" ? "Dry yeast" : "Fresh yeast");
    setText("#batch-yeast-total", grams(yeast));
    const flourPrefermentPart = document.querySelector("#flour-preferment-part");
    const waterPrefermentPart = document.querySelector("#water-preferment-part");
    const flourFinalMix = document.querySelector("#flour-final-mix");
    const waterFinalMix = document.querySelector("#water-final-mix");
    flourPrefermentPart.textContent = grams(prefermentFlour);
    waterPrefermentPart.textContent = grams(prefermentWater);
    flourFinalMix.textContent = grams(flour - prefermentFlour);
    waterFinalMix.textContent = grams(water - prefermentWater);
    setText("#salt-total", grams(salt));
    setText("#yeast-label", inputs.yeastType.value === "dry" ? "Dry yeast" : "Fresh yeast");
    setText("#yeast-total", grams(yeast));
    setText("#yeast-amount", grams(yeast));
    setText("#dough-total", grams(targetWeight));

    error.hidden = true;
    error.textContent = "";
  } catch (validationError) {
    error.textContent = validationError.message;
    error.hidden = false;
  }
}

function updatePrefermentFields() {
  const type = inputs.prefermentType.value;
  const isEnabled = type !== "none";
  const accordion = document.querySelector("#preferment-accordion");
  accordion.open = isEnabled;
  setText("#preferment-summary-type", inputs.prefermentType.selectedOptions[0].textContent.split("·")[0].trim());
  document.querySelector("#preferment-options").hidden = !isEnabled;
  if (prefermentPresets[type]) {
    inputs.prefermentHydration.value = prefermentPresets[type].hydration;
    const count = inputs.count.valueAsNumber;
    const doughWeight = inputs.doughWeight.valueAsNumber;
    const hydration = inputs.hydration.valueAsNumber;
    const salt = inputs.salt.valueAsNumber;
    const yeast = inputs.yeast.valueAsNumber;
    if ([count, doughWeight, hydration, salt, yeast].every(Number.isFinite)) {
      const targetWeight = count * doughWeight;
      const flour = targetWeight / (1 + hydration / 100 + salt / 100 + yeast / 100);
      inputs.prefermentFlour.value = Math.round(flour * 0.2);
    }
  }
  update();
}

function updateYeastDefault() {
  const yeastType = inputs.yeastType.value;
  if (yeastType !== previousYeastType) {
    const currentValue = Number(inputs.yeast.value);
    const isDefault = previousYeastType === "dry" ? currentValue === 0.5 : currentValue === 1;
    if (isDefault) inputs.yeast.value = yeastType === "dry" ? "0.5" : "1";
    previousYeastType = yeastType;
  }
  document.querySelector("#yeast-hint").textContent =
    `Of total flour weight · spreadsheet reference: ${yeastType === "dry" ? "0.5%" : "1%"}`;
  update();
}

form.addEventListener("input", update);
inputs.prefermentType.addEventListener("change", updatePrefermentFields);
inputs.yeastType.addEventListener("change", updateYeastDefault);
updatePrefermentFields();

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
