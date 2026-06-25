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
