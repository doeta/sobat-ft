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
    console.log("[BOT] Semua lokasi penuh atau jadwal sudah lewat. Menunggu 1 menit sebelum me-refresh halaman...");
    setTimeout(() => window.location.reload(), 60000);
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

