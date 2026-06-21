// ==========================================
// CONFIGURATION & SELECTORS
// ==========================================
const CONFIG = {
    TARGET_HOUR: 10,
    TARGET_MINUTE: 0,
    TARGET_SECOND: 0,
    DELAY_CLOUDFLARE_MS: 2500,
    REFRESH_INTERVAL_MS: 500,
    CAPTCHA_POLL_INTERVAL_MS: 200,
    DROPDOWN_POLL_RETRIES: 50
};

const SELECTORS = {
    DROPDOWN_LOKASI: "#tanggal",
    BTN_SUBMIT_FORM: "#btn_submit_pendaftaran",
    IMG_CAPTCHA: "#captcha_image",
    INPUT_CAPTCHA: "#captcha_input",
    BTN_VERIFY_CAPTCHA: "#btn_verify_captcha"
};

// Global state variables
let targetKeyword = "student center"; // Default fallback
let isFallbackEnabled = true;

// ==========================================
// CORE LOGIC
// ==========================================

/**
 * Initializes the bot loop. Checks current time and determines whether to 
 * refresh the page or proceed with the automated form submission.
 */
function initializeBotProcess() {
    const now = new Date();

    const isBeforeTargetTime = 
        now.getHours() < CONFIG.TARGET_HOUR ||
        (now.getHours() === CONFIG.TARGET_HOUR && now.getMinutes() < CONFIG.TARGET_MINUTE);

    if (isBeforeTargetTime) {
        console.log(`[BOT] Target time not reached. Refreshing page in ${CONFIG.REFRESH_INTERVAL_MS}ms...`);
        setTimeout(() => {
            window.location.reload();
        }, CONFIG.REFRESH_INTERVAL_MS);
        return;
    }

    console.log("[BOT] Target time reached. Initiating automated form submission sequence.");
    executeFormSequence();
}

/**
 * Executes the main form sequence:
 * 1. Waits for the location dropdown to populate.
 * 2. Selects the appropriate valid location.
 * 3. Waits for automated Cloudflare verification.
 * 4. Triggers the submit button to load the CAPTCHA modal.
 */
async function executeFormSequence() {
    console.log("[BOT] Scanning for location dropdown...");
    
    let locationDropdown = document.querySelector(SELECTORS.DROPDOWN_LOKASI);
    let attempts = 0;
    
    // Poll until dropdown is populated (handles delayed AJAX rendering)
    while ((!locationDropdown || locationDropdown.options.length <= 1) && attempts < CONFIG.DROPDOWN_POLL_RETRIES) {
        await new Promise(resolve => setTimeout(resolve, 100));
        locationDropdown = document.querySelector(SELECTORS.DROPDOWN_LOKASI);
        attempts++;
    }

    if (!locationDropdown || locationDropdown.options.length <= 1) {
        console.error("[BOT] Error: Location dropdown not found or contains no options.");
        return;
    }

    const isOptionValid = (optionText) => {
        const lowerText = optionText.toLowerCase();
        return !lowerText.includes("sudah lewat jadwal") && !lowerText.includes("sisa kuota 0");
    };

    let optionSelected = false;

    // Phase 1: Attempt to select based on user-defined keyword
    if (targetKeyword !== "") {
        for (let i = 1; i < locationDropdown.options.length; i++) {
            const optionText = locationDropdown.options[i].text;
            if (optionText.toLowerCase().includes(targetKeyword.toLowerCase()) && isOptionValid(optionText)) {
                locationDropdown.selectedIndex = i;
                optionSelected = true;
                console.log(`[BOT] Target location successfully selected: ${optionText}`);
                break;
            }
        }
    } 

    // Phase 2: Fallback to the first available valid option if keyword match fails
    if (!optionSelected && isFallbackEnabled) {
        for (let i = 1; i < locationDropdown.options.length; i++) {
            const optionText = locationDropdown.options[i].text;
            if (isOptionValid(optionText)) {
                locationDropdown.selectedIndex = i;
                optionSelected = true;
                console.warn(`[BOT] Preferred target unavailable. Fallback location selected: ${optionText}`);
                break;
            }
        }
    }

    if (optionSelected) {
        locationDropdown.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
        console.error("[BOT] Critical Failure: No valid or available locations found in the dropdown.");
        return;
    }

    // Await Cloudflare background verification
    console.log(`[BOT] Awaiting Cloudflare verification for ${CONFIG.DELAY_CLOUDFLARE_MS}ms...`);
    await new Promise(resolve => setTimeout(resolve, CONFIG.DELAY_CLOUDFLARE_MS));

    console.log("[BOT] Triggering form submission...");
    const form = document.querySelector("#reg_ddart_covid");
    
    if (form) {
        console.log("[BOT] Bypassing CAPTCHA modal and submitting directly...");
        form.submit();
        console.log("[BOT] Sequence completed successfully.");
    } else {
        console.error("[BOT] Error: Form not found. Fallback to button click.");
        const submitBtn = document.querySelector(SELECTORS.BTN_SUBMIT_FORM);
        if (submitBtn) {
            submitBtn.click();
            console.log("[BOT] Monitoring DOM for CAPTCHA modal appearance...");
            monitorCaptchaModal();
        }
    }
}

/**
 * Continuously polls the DOM to detect when the CAPTCHA image is fully loaded and visible.
 */
function monitorCaptchaModal() {
    const pollTimer = setInterval(async () => {
        const captchaImage = document.querySelector(SELECTORS.IMG_CAPTCHA);
        const captchaInput = document.querySelector(SELECTORS.INPUT_CAPTCHA);
        const verifyBtn = document.querySelector(SELECTORS.BTN_VERIFY_CAPTCHA);

        const isCaptchaReady = captchaImage && 
                               captchaInput && 
                               verifyBtn && 
                               captchaImage.offsetParent !== null && 
                               captchaImage.complete && 
                               captchaImage.naturalHeight !== 0;

        if (isCaptchaReady) {
            clearInterval(pollTimer);
            console.log("[BOT] CAPTCHA modal detected and image loaded. Initializing OCR process.");
            await executeCaptchaSolver(captchaImage, captchaInput, verifyBtn);
        }
    }, CONFIG.CAPTCHA_POLL_INTERVAL_MS);
}

/**
 * Extracts text from the CAPTCHA image using Tesseract.js, cleans the output,
 * populates the input field, and submits the final verification form.
 */
async function executeCaptchaSolver(captchaImageElement, inputElement, submitElement) {
    try {
        const { data: { text } } = await Tesseract.recognize(
            captchaImageElement,
            "eng",
            { logger: (info) => console.log(`[OCR] ${info.status} - ${(info.progress * 100).toFixed(2)}%`) }
        );

        // Sanitize OCR output: remove non-alphanumeric characters and convert to uppercase
        const sanitizedText = text.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
        console.log(`[BOT] OCR Extraction completed. Result: ${sanitizedText}`);

        inputElement.value = sanitizedText;
        inputElement.dispatchEvent(new Event("input", { bubbles: true }));
        inputElement.dispatchEvent(new Event("change", { bubbles: true }));

        console.log("[BOT] Submitting CAPTCHA verification form...");
        submitElement.click();
        console.log("[BOT] Sequence completed successfully.");
        
    } catch (error) {
        console.error("[BOT] OCR processing failed:", error);
    }
}

// ==========================================
// INITIALIZATION
// ==========================================

/**
 * Entry point. Fetches user configuration from Chrome Storage and starts the bot
 * if the status is set to 'ON'.
 */
chrome.storage.local.get(['KEYWORD_LOKASI', 'BOT_STATUS'], (result) => {
    if (result.KEYWORD_LOKASI !== undefined) {
        targetKeyword = result.KEYWORD_LOKASI;
    }
    
    if (result.BOT_STATUS === 'ON') {
        const targetDesc = targetKeyword === "" ? "Auto-Select (Top Valid Option)" : targetKeyword.toUpperCase();
        console.log(`[BOT] System initialized. Status: ACTIVE. Target: ${targetDesc}`);
        initializeBotProcess();
    } else {
        console.log("[BOT] System offline. Enable via extension popup to begin monitoring.");
    }
});
