// ===========================================================
// Skill Gap Scanner — frontend logic
// Talks to the Flask backend at API_BASE_URL via fetch().
// ===========================================================

// Set this to your deployed Render backend URL once you have it,
// e.g. "https://skill-gap-scanner-backend.onrender.com"
// Leave as-is to keep testing against your local Flask server.
const API_BASE_URL = "https://skill-gap-prediction.onrender.com";

const resumeInput = document.getElementById("resumeInput");
const dropzone = document.getElementById("dropzone");
const dropzoneContent = document.getElementById("dropzoneContent");
const dropzoneFile = document.getElementById("dropzoneFile");
const fileNameEl = document.getElementById("fileName");
const clearFileBtn = document.getElementById("clearFile");

const jdInput = document.getElementById("jdInput");
const scanBtn = document.getElementById("scanBtn");
const errorMsg = document.getElementById("errorMsg");

const inputCard = document.getElementById("inputCard");
const loading = document.getElementById("loading");
const loadingText = document.getElementById("loadingText");
const results = document.getElementById("results");

const resultBanner = document.getElementById("resultBanner");
const resultBannerText = document.getElementById("resultBannerText");
const resumeChips = document.getElementById("resumeChips");
const matchedChips = document.getElementById("matchedChips");
const missingChips = document.getElementById("missingChips");
const resetBtn = document.getElementById("resetBtn");

let selectedFile = null;

// ---------- File selection (click + drag/drop) ----------

dropzone.addEventListener("click", () => resumeInput.click());

resumeInput.addEventListener("change", (e) => {
  if (e.target.files.length > 0) setSelectedFile(e.target.files[0]);
});

["dragenter", "dragover"].forEach((evt) => {
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropzone.classList.add("dragover");
  });
});

["dragleave", "drop"].forEach((evt) => {
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
  });
});

dropzone.addEventListener("drop", (e) => {
  const file = e.dataTransfer.files[0];
  if (file) setSelectedFile(file);
});

clearFileBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  selectedFile = null;
  resumeInput.value = "";
  dropzoneContent.hidden = false;
  dropzoneFile.hidden = true;
});

function setSelectedFile(file) {
  const ext = file.name.split(".").pop().toLowerCase();
  if (ext !== "pdf" && ext !== "docx") {
    showError("Please upload a .pdf or .docx file.");
    return;
  }
  hideError();
  selectedFile = file;
  fileNameEl.textContent = file.name;
  dropzoneContent.hidden = true;
  dropzoneFile.hidden = false;
}

// ---------- Error display ----------

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.hidden = false;
}

function hideError() {
  errorMsg.hidden = true;
}

// ---------- Scan action ----------

scanBtn.addEventListener("click", async () => {
  hideError();

  if (!selectedFile) {
    showError("Please upload a resume first (.pdf or .docx).");
    return;
  }
  const jobDescription = jdInput.value.trim();
  if (!jobDescription) {
    showError("Please paste a job description.");
    return;
  }

  const formData = new FormData();
  formData.append("resume", selectedFile);
  formData.append("job_description", jobDescription);

  setLoading(true);

  // Render's free tier spins down idle backends; the first request after a
  // period of inactivity can take 30-60s to wake it back up. Swap the loading
  // text after a few seconds so this doesn't look like the app is frozen.
  const wakeUpTimer = setTimeout(() => {
    loadingText.textContent = "Waking up the server (free hosting naps when idle)…";
  }, 4000);

  try {
    const response = await fetch(`${API_BASE_URL}/analyze`, {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      showError(data.error || "Something went wrong. Please try again.");
      setLoading(false);
      return;
    }

    renderResults(data);
    setLoading(false);
  } catch (err) {
    showError(
      "Couldn't reach the analysis server. Make sure the Flask backend is running on " +
        API_BASE_URL +
        "."
    );
    setLoading(false);
  } finally {
    clearTimeout(wakeUpTimer);
    loadingText.textContent = "Extracting skills…";
  }
});

function setLoading(isLoading) {
  scanBtn.disabled = isLoading;
  loading.hidden = !isLoading;
  if (isLoading) {
    results.hidden = true;
  }
}

// ---------- Render results ----------

function renderResults(data) {
  resultBannerText.textContent = data.message;
  resultBanner.classList.remove("is-match", "is-gap");
  resultBanner.classList.add(data.exact_match ? "is-match" : "is-gap");

  renderChipList(resumeChips, data.resume_skills, "default");
  renderChipList(matchedChips, data.matched_skills, "matched");
  renderChipList(missingChips, data.missing_skills, "missing");

  inputCard.style.display = "none";
  results.hidden = false;
}

function renderChipList(container, skills, variant) {
  container.innerHTML = "";

  if (!skills || skills.length === 0) {
    const empty = document.createElement("span");
    empty.className = "chip-empty";
    empty.textContent = variant === "missing" ? "None — fully covered" : "None found";
    container.appendChild(empty);
    return;
  }

  skills.forEach((skill) => {
    const chip = document.createElement("span");
    chip.className =
      variant === "matched" ? "chip chip-matched" : variant === "missing" ? "chip chip-missing" : "chip";
    chip.textContent = skill;
    container.appendChild(chip);
  });
}

// ---------- Reset ----------

resetBtn.addEventListener("click", () => {
  selectedFile = null;
  resumeInput.value = "";
  jdInput.value = "";
  dropzoneContent.hidden = false;
  dropzoneFile.hidden = true;
  hideError();

  results.hidden = true;
  inputCard.style.display = "block";
});
