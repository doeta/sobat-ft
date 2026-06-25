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

