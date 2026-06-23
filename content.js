// ==========================================
// CONFIGURATION & SELECTORS
// ==========================================
const CONFIG = {
  TARGET_HOUR: 10,
  TARGET_MINUTE: 0,
  DELAY_CLOUDFLARE_MS: 2500,
  REFRESH_INTERVAL_MS: 500,
  DROPDOWN_POLL_RETRIES: 50,
  RETRY_REFRESH_MS: 1000,
  CAPTCHA_VALIDATE_URL:
    "https://form.undip.ac.id/makanansehat/pendaftaran/ajax_/validate_captcha",
  CAPTCHA_IMAGE_BASE_URL:
    "https://form.undip.ac.id/makanansehat/pendaftaran/captcha_image",
};

const SELECTORS = {
  DROPDOWN_LOKASI: "#tanggal",
  IMG_CAPTCHA: "#captcha_image",
  FORM: "#reg_ddart_covid",
};

// Global state variables
let targetKeyword = "student center"; // Default fallback
let isFallbackEnabled = true;

// ==========================================
// CAPTCHA UTILITIES
// ==========================================

/**
 * Waits for the captcha image element to fully load,
 * then converts it to a base64 data URL via canvas.
 * This avoids making a separate request (which would generate a new captcha).
 */
async function extractCaptchaDataUrl() {
  const img = document.querySelector(SELECTORS.IMG_CAPTCHA);
  if (!img) {
    console.warn("[BOT] Captcha image element not found on page.");
    return null;
  }

  // Wait for image to finish loading
  if (!img.complete || img.naturalHeight === 0) {
    await new Promise((resolve) => {
      img.onload = resolve;
      img.onerror = resolve;
      setTimeout(resolve, 5000);
    });
  }

  if (img.naturalWidth === 0 || img.naturalHeight === 0) {
    console.warn("[BOT] Captcha image failed to load.");
    return null;
  }

  try {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL("image/png");
  } catch (error) {
    console.error("[BOT] Canvas export failed:", error);
    return null;
  }
}

/**
 * Refreshes the captcha image on the page (new timestamp = new captcha from server).
 * Waits for the new image to load, then extracts as data URL.
 */
async function refreshAndExtractCaptcha() {
  const img = document.querySelector(SELECTORS.IMG_CAPTCHA);
  if (!img) return null;

  return new Promise((resolve) => {
    const timestamp = Date.now();
    img.onload = async () => {
      const dataUrl = await extractCaptchaDataUrl();
      resolve(dataUrl);
    };
    img.onerror = () => resolve(null);
    setTimeout(() => resolve(null), 5000);
    img.src = `${CONFIG.CAPTCHA_IMAGE_BASE_URL}?t=${timestamp}`;
  });
}

/**
 * Sends the captcha image data to the popup via chrome.storage.
 * Returns a Promise that resolves when storage is updated.
 */
function sendCaptchaToPopup(dataUrl) {
  return new Promise((resolve) => {
    chrome.storage.local.set(
      {
        CAPTCHA_IMG_DATA: dataUrl,
        CAPTCHA_STATUS: "WAITING",
        CAPTCHA_ANSWER: "",
        CAPTCHA_TIMESTAMP: Date.now(),
      },
      resolve,
    );
  });
}

/**
 * Waits for the user to submit a captcha answer via the popup.
 * First checks if answer already exists, then listens for changes.
 */
function waitForCaptchaAnswer() {
  return new Promise((resolve) => {
    // Check if answer is already available
    chrome.storage.local.get("CAPTCHA_ANSWER", (result) => {
      if (result.CAPTCHA_ANSWER && result.CAPTCHA_ANSWER !== "") {
        resolve(result.CAPTCHA_ANSWER);
        return;
      }

      // Otherwise, listen for storage changes
      const listener = (changes) => {
        if (
          changes.CAPTCHA_ANSWER &&
          changes.CAPTCHA_ANSWER.newValue &&
          changes.CAPTCHA_ANSWER.newValue !== ""
        ) {
          chrome.storage.onChanged.removeListener(listener);
          resolve(changes.CAPTCHA_ANSWER.newValue);
        }
      };
      chrome.storage.onChanged.addListener(listener);
    });
  });
}

/**
 * Validates the captcha answer via AJAX POST to the server.
 * Uses the same session as the page (same cookies).
 */
async function validateCaptchaViaAjax(answer) {
  try {
    const response = await fetch(CONFIG.CAPTCHA_VALIDATE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: `captcha_input=${encodeURIComponent(answer)}&ci_csrf_token=`,
    });
    return await response.json();
  } catch (error) {
    console.error("[BOT] AJAX validation request failed:", error);
    return { status: "error", message: "Network error" };
  }
}

// ==========================================
// CORE LOGIC
// ==========================================

/**
 * Initializes the bot. Checks if current time has reached the target.
 * Before target: Wait quietly until the target time, then refresh ONCE.
 * At/after target: Start form submission sequence.
 */
function initializeBotProcess() {
  const now = new Date();
  
  // Calculate exact target time for today
  const targetTime = new Date();
  targetTime.setHours(CONFIG.TARGET_HOUR, CONFIG.TARGET_MINUTE, 0, 0);

  const timeUntilTarget = targetTime.getTime() - now.getTime();

  if (timeUntilTarget > 0) {
    const secondsLeft = Math.floor(timeUntilTarget / 1000);
    console.log(`[BOT] Belum jam ${CONFIG.TARGET_HOUR}:00. Menunggu dengan tenang selama ${secondsLeft} detik...`);
    
    // Set timer to refresh EXACTLY at 10:00:00
    setTimeout(() => {
      console.log("[BOT] ⏰ Waktu tiba! Me-refresh halaman...");
      window.location.reload();
    }, timeUntilTarget);
    return;
  }

  console.log("[BOT] ⏰ Target time reached! Starting sequence...");
  executeFormSequence();
}

/**
 * Main form submission sequence:
 * 1. Extract captcha image → send to popup for user to solve
 * 2. Select location from dropdown
 * 3. Wait for Cloudflare verification (user types captcha during this!)
 * 4. Wait for captcha answer from popup
 * 5. Validate captcha via AJAX → submit form
 */
async function executeFormSequence() {
  // ---- Step 1: Extract captcha and send to popup ----
  console.log("[BOT] 📸 Extracting CAPTCHA image...");
  const captchaDataUrl = await extractCaptchaDataUrl();
  if (captchaDataUrl) {
    await sendCaptchaToPopup(captchaDataUrl);
    console.log("[BOT] CAPTCHA sent to popup. Buka popup dan ketik jawabannya!");
  } else {
    console.warn("[BOT] Captcha image not available on this page.");
  }

  // ---- Step 2: Select location (parallel with user solving captcha) ----
  console.log("[BOT] Scanning for location dropdown...");
  let locationDropdown = document.querySelector(SELECTORS.DROPDOWN_LOKASI);
  let attempts = 0;

  while (
    (!locationDropdown || locationDropdown.options.length <= 1) &&
    attempts < CONFIG.DROPDOWN_POLL_RETRIES
  ) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    locationDropdown = document.querySelector(SELECTORS.DROPDOWN_LOKASI);
    attempts++;
  }

  if (!locationDropdown || locationDropdown.options.length <= 1) {
    console.log("[BOT] Dropdown lokasi belum tersedia. Me-refresh halaman...");
    setTimeout(() => window.location.reload(), CONFIG.REFRESH_INTERVAL_MS);
    return;
  }

  const isOptionValid = (text) => {
    const lower = text.toLowerCase();
    return (
      !lower.includes("sudah lewat jadwal") &&
      !lower.includes("sisa kuota 0")
    );
  };

  let optionSelected = false;

  // Phase 1: Match by user-defined keyword
  if (targetKeyword && targetKeyword !== "") {
    for (let i = 1; i < locationDropdown.options.length; i++) {
      const text = locationDropdown.options[i].text;
      if (
        text.toLowerCase().includes(targetKeyword.toLowerCase()) &&
        isOptionValid(text)
      ) {
        locationDropdown.selectedIndex = i;
        optionSelected = true;
        console.log(`[BOT] ✅ Location selected: ${text}`);
        break;
      }
    }
  }

  // Phase 2: Fallback to first valid option
  if (!optionSelected && isFallbackEnabled) {
    for (let i = 1; i < locationDropdown.options.length; i++) {
      const text = locationDropdown.options[i].text;
      if (isOptionValid(text)) {
        locationDropdown.selectedIndex = i;
        optionSelected = true;
        console.log(`[BOT] ✅ Fallback location selected: ${text}`);
        break;
      }
    }
  }

  if (optionSelected) {
    locationDropdown.dispatchEvent(new Event("change", { bubbles: true }));
  } else {
    console.log("[BOT] Semua lokasi penuh atau jadwal sudah lewat. Menghentikan bot agar bisa dicek manual.");
    alert("[BOT Makan Sehat] Semua lokasi penuh atau jadwal sudah terlewat! Silakan cek secara manual.");
    return;
  }

  // ---- Step 3: Wait for Cloudflare ----
  // User should be typing the CAPTCHA answer during this time!
  console.log(
    `[BOT] ⏳ Cloudflare wait (${CONFIG.DELAY_CLOUDFLARE_MS}ms)... KETIK CAPTCHA SEKARANG!`,
  );
  await new Promise((resolve) =>
    setTimeout(resolve, CONFIG.DELAY_CLOUDFLARE_MS),
  );

  // ---- Step 4: Wait for captcha answer from popup ----
  if (captchaDataUrl) {
    console.log("[BOT] 📝 Menunggu jawaban CAPTCHA dari popup...");
    const answer = await waitForCaptchaAnswer();
    console.log(`[BOT] Jawaban diterima: "${answer}"`);

    // ---- Step 5: Validate and submit ----
    await validateAndSubmitLoop(answer);
  } else {
    // No captcha on this page, try submitting directly
    console.log("[BOT] No captcha found. Submitting form directly...");
    const form = document.querySelector(SELECTORS.FORM);
    if (form) {
      form.submit();
      console.log("[BOT] Form submitted.");
    } else {
      console.error("[BOT] Form not found!");
    }
  }
}

/**
 * Validates the captcha answer via AJAX.
 * If wrong: refreshes captcha image, sends to popup, waits for new answer, retries.
 * If correct: submits the form.
 */
async function validateAndSubmitLoop(answer) {
  console.log("[BOT] Validating CAPTCHA via AJAX...");
  const result = await validateCaptchaViaAjax(answer);
  console.log("[BOT] Server response:", JSON.stringify(result));

  if (result.status === "ok") {
    // ✅ SUCCESS — Submit the form!
    console.log("[BOT] ✅ CAPTCHA VERIFIED!");
    chrome.storage.local.set({ CAPTCHA_STATUS: "VERIFIED" });

    const form = document.querySelector(SELECTORS.FORM);
    if (form) {
      form.submit();
      console.log("[BOT] 🎉 Form submitted successfully!");
    } else {
      console.error("[BOT] Form element not found after verification!");
    }
  } else {
    // ❌ WRONG — Refresh captcha and try again
    console.warn(`[BOT] ❌ Wrong answer: ${result.message || "Unknown error"}`);
    chrome.storage.local.set({ CAPTCHA_STATUS: "WRONG" });

    // Get a fresh captcha image
    console.log("[BOT] Refreshing captcha image...");
    const newDataUrl = await refreshAndExtractCaptcha();
    if (newDataUrl) {
      await sendCaptchaToPopup(newDataUrl);
      console.log("[BOT] New captcha sent to popup.");
    }

    // Wait for new answer from user
    console.log("[BOT] 📝 Menunggu jawaban baru...");
    const newAnswer = await waitForCaptchaAnswer();
    console.log(`[BOT] Jawaban baru: "${newAnswer}"`);

    return validateAndSubmitLoop(newAnswer);
  }
}

// ==========================================
// INITIALIZATION
// ==========================================

/**
 * Extracts the captcha image from the current page and stores it
 * in chrome.storage for the popup to display.
 * Runs on every page load (not just at 10:00).
 */
async function extractAndStoreCaptcha() {
  const img = document.querySelector(SELECTORS.IMG_CAPTCHA);
  if (!img) return; // No captcha on this page

  // Wait for image to load if needed
  if (!img.complete || img.naturalHeight === 0) {
    await new Promise((resolve) => {
      img.onload = resolve;
      img.onerror = resolve;
      setTimeout(resolve, 5000);
    });
  }

  const dataUrl = await extractCaptchaDataUrl();
  if (dataUrl) {
    chrome.storage.local.set({
      CAPTCHA_IMG_DATA: dataUrl,
      CAPTCHA_TIMESTAMP: Date.now(),
    });
    console.log("[BOT] 📸 Captcha image extracted and sent to popup.");
  }
}

/**
 * Listens for messages from the popup (e.g., refresh captcha request).
 */
chrome.runtime.onMessage.addListener((message) => {
  if (message.action === "REFRESH_CAPTCHA") {
    console.log("[BOT] Refresh captcha requested from popup.");
    refreshCaptchaAndStore();
  }
});

/**
 * Refreshes the captcha image on the page (new timestamp = new server captcha),
 * then extracts the new image and stores it for the popup.
 */
async function refreshCaptchaAndStore() {
  const img = document.querySelector(SELECTORS.IMG_CAPTCHA);
  if (!img) return;

  const timestamp = Date.now();

  await new Promise((resolve) => {
    img.onload = resolve;
    img.onerror = resolve;
    setTimeout(resolve, 5000);
    img.src = `${CONFIG.CAPTCHA_IMAGE_BASE_URL}?t=${timestamp}`;
  });

  const dataUrl = await extractCaptchaDataUrl();
  if (dataUrl) {
    chrome.storage.local.set({
      CAPTCHA_IMG_DATA: dataUrl,
      CAPTCHA_STATUS: "WAITING",
      CAPTCHA_ANSWER: "",
      CAPTCHA_TIMESTAMP: Date.now(),
    });
    console.log("[BOT] 📸 New captcha extracted and sent to popup.");
  }
}

/**
 * Entry point. Extracts captcha on every page load, then starts bot if ON.
 */
chrome.storage.local.get(["KEYWORD_LOKASI", "BOT_STATUS"], async (result) => {
  if (result.KEYWORD_LOKASI !== undefined) {
    targetKeyword = result.KEYWORD_LOKASI;
  }

  // Always extract captcha from the page (if available)
  await extractAndStoreCaptcha();

  if (result.BOT_STATUS === "ON") {
    const desc =
      targetKeyword === "" ? "Auto-Select" : targetKeyword.toUpperCase();
    console.log(`[BOT] ACTIVE | Target: ${desc}`);
    initializeBotProcess();
  } else {
    console.log("[BOT] Offline.");
  }
});
