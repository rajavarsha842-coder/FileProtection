const state = {
  mode: "protect",
  step: 1,
  file: null,
};

const fileInput = document.querySelector("#fileInput");
const dropzone = document.querySelector("#dropzone");
const fileCard = document.querySelector("#fileCard");
const fileName = document.querySelector("#fileName");
const fileSize = document.querySelector("#fileSize");
const fileSymbol = document.querySelector("#fileSymbol");
const password = document.querySelector("#password");
const confirmPassword = document.querySelector("#confirmPassword");
const nextButton = document.querySelector("#nextButton");
const backButton = document.querySelector("#backButton");
const toast = document.querySelector("#toast");

function formatBytes(bytes) {
  if (!bytes) return "0 bytes";
  const units = ["bytes", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / (1024 ** index);
  return `${value >= 10 || index === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[index]}`;
}

function extensionName(name) {
  const extension = name.split(".").pop();
  return extension && extension !== name ? extension.slice(0, 4).toUpperCase() : "FILE";
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 3000);
}

function setSelectedFile(file) {
  state.file = file;
  fileName.textContent = file.name;
  fileSize.textContent = formatBytes(file.size);
  fileSymbol.textContent = extensionName(file.name);
  document.querySelector("#summaryName").textContent = file.name;
  document.querySelector("#summaryDetail").textContent = `${formatBytes(file.size)} · Ready`;
  document.querySelector("#summaryIcon").textContent = extensionName(file.name);
  dropzone.classList.add("hidden");
  fileCard.classList.remove("hidden");
  validateStep();
}

function clearFile() {
  state.file = null;
  fileInput.value = "";
  dropzone.classList.remove("hidden");
  fileCard.classList.add("hidden");
  document.querySelector("#summaryName").textContent = "No file selected";
  document.querySelector("#summaryDetail").textContent = "Ready for protection";
  validateStep();
}

function passwordScore(value) {
  let score = 0;
  if (value.length >= 8) score++;
  if (value.length >= 12) score++;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;
  return score;
}

function updatePasswordStrength() {
  const value = password.value;
  const score = passwordScore(value);
  const bar = document.querySelector("#strengthBar");
  const labels = ["Not set", "Weak", "Fair", "Good", "Strong", "Excellent"];
  const colors = ["#dfe3ec", "#e25d73", "#ed9a58", "#d8b84e", "#63b68e", "#31b69a"];
  bar.style.width = value ? `${score * 20}%` : "0";
  bar.style.background = colors[score];
  document.querySelector("#strengthText").innerHTML =
    `Password strength: <strong style="color:${colors[score]}">${labels[score]}</strong>`;
  validateStep();
}

function validateStep() {
  let valid = false;
  if (state.step === 1) valid = Boolean(state.file);
  if (state.step === 2) {
    valid = password.value.length >= 8 && password.value === confirmPassword.value;
  }
  if (state.step === 3) valid = Boolean(state.file);
  nextButton.disabled = !valid;
}

function showStep(step) {
  state.step = step;
  document.querySelectorAll(".step-panel").forEach((panel, index) => {
    panel.classList.toggle("active", index + 1 === step);
  });
  document.querySelectorAll(".step").forEach((item, index) => {
    item.classList.toggle("active", index + 1 === step);
    item.classList.toggle("complete", index + 1 < step);
  });
  backButton.classList.toggle("hidden", step === 1);
  if (step === 1) nextButton.textContent = "Continue";
  if (step === 2) nextButton.textContent = "Continue";
  if (step === 3) nextButton.textContent = state.mode === "protect" ? "Protect & download" : "Restore & download";
  validateStep();
}

function setMode(mode) {
  state.mode = mode;
  state.file = null;
  password.value = "";
  confirmPassword.value = "";
  document.querySelectorAll(".tab").forEach(tab => tab.classList.toggle("active", tab.dataset.mode === mode));
  document.querySelector("#selectTitle").textContent = mode === "protect" ? "Select a file to protect" : "Select a protected file";
  document.querySelector("#selectSubtitle").textContent = mode === "protect"
    ? "Your file never leaves this device."
    : "Choose a .protected file to restore.";
  document.querySelector("#passwordTitle").textContent = mode === "protect"
    ? "Set an encryption password"
    : "Enter the original password";
  document.querySelector("#actionTitle").textContent = mode === "protect" ? "Protect your file" : "Restore your file";
  document.querySelector("#actionSubtitle").textContent = mode === "protect"
    ? "The protected copy will download automatically."
    : "The original file will be reconstructed and downloaded.";
  document.querySelector("#stepOneTitle").textContent = mode === "protect" ? "Choose a file" : "Choose protected file";
  document.querySelector("#stepThreeTitle").textContent = mode === "protect" ? "Protect file" : "Restore file";
  clearFile();
  updatePasswordStrength();
  showStep(1);
}

fileInput.addEventListener("change", event => {
  if (event.target.files[0]) setSelectedFile(event.target.files[0]);
});

["dragenter", "dragover"].forEach(type => dropzone.addEventListener(type, event => {
  event.preventEvent?.();
  event.preventDefault();
  dropzone.classList.add("dragover");
}));

["dragleave", "drop"].forEach(type => dropzone.addEventListener(type, event => {
  event.preventDefault();
  dropzone.classList.remove("dragover");
}));

dropzone.addEventListener("drop", event => {
  if (event.dataTransfer.files[0]) setSelectedFile(event.dataTransfer.files[0]);
});

document.querySelector("#removeFile").addEventListener("click", clearFile);
password.addEventListener("input", updatePasswordStrength);
confirmPassword.addEventListener("input", validateStep);

document.querySelector("#togglePassword").addEventListener("click", event => {
  const visible = password.type === "text";
  password.type = visible ? "password" : "text";
  confirmPassword.type = visible ? "password" : "text";
  event.currentTarget.textContent = visible ? "Show" : "Hide";
});

document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => setMode(tab.dataset.mode));
});

backButton.addEventListener("click", () => showStep(state.step - 1));

nextButton.addEventListener("click", async () => {
  if (state.step < 3) {
    showStep(state.step + 1);
    return;
  }
  if (!state.file) return;

  nextButton.disabled = true;
  nextButton.textContent = "Working...";
  try {
    if (state.mode === "protect") await protectFile(state.file, password.value);
    else await restoreFile(state.file, password.value);
  } catch (error) {
    showToast(error.message || "The operation could not be completed.");
  } finally {
    validateStep();
  }
});

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

async function deriveKey(passwordValue, salt) {
  const baseKey = await crypto.subtle.importKey("raw", textEncoder.encode(passwordValue), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 250000, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

function concat(...arrays) {
  const length = arrays.reduce((total, array) => total + array.byteLength, 0);
  const result = new Uint8Array(length);
  let offset = 0;
  arrays.forEach(array => {
    result.set(array, offset);
    offset += array.byteLength;
  });
  return result;
}

async function protectFile(file, passwordValue) {
  if (passwordValue.length < 8) throw new Error("Password must be at least 8 characters.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passwordValue, salt);
  const metadata = textEncoder.encode(JSON.stringify({ name: file.name, type: file.type }));
  const metadataLength = new Uint32Array([metadata.byteLength]);
  const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytes));
  const output = concat(textEncoder.encode("FPU1"), new Uint8Array(metadataLength.buffer), salt, iv, new Uint8Array(metadata), encrypted);
  downloadBlob(new Blob([output], { type: "application/octet-stream" }), `${file.name}.protected`);
  showToast("File protected successfully.");
  nextButton.textContent = "Protected";
}

async function restoreFile(file, passwordValue) {
  const output = new Uint8Array(await file.arrayBuffer());
  if (output.byteLength < 4 + 4 + 16 + 12 || textDecoder.decode(output.slice(0, 4)) !== "FPU1") {
    throw new Error("This is not a valid protected file.");
  }
  const metadataLength = new Uint32Array(output.slice(4, 8).buffer)[0];
  const salt = output.slice(8, 24);
  const iv = output.slice(24, 36);
  const metadataBytes = output.slice(36, 36 + metadataLength);
  const encrypted = output.slice(36 + metadataLength);

  let metadata;
  try {
    metadata = JSON.parse(textDecoder.decode(metadataBytes));
  } catch {
    throw new Error("The protected file metadata is damaged.");
  }

  const key = await deriveKey(passwordValue, salt);
  let decrypted;
  try {
    decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, encrypted);
  } catch {
    throw new Error("Incorrect password or damaged file.");
  }
  downloadBlob(new Blob([decrypted], { type: metadata.type || "application/octet-stream" }), metadata.name || "restored-file");
  showToast("File restored successfully.");
  nextButton.textContent = "Restored";
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

setMode("protect");
