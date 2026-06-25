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

