document.addEventListener("DOMContentLoaded", () => {
  const selectLokasi = document.getElementById("lokasi");
  const saveBtn = document.getElementById("saveBtn");
  const statusMsg = document.getElementById("status");
  const botToggle = document.getElementById("botToggle");
  const statusLabel = document.getElementById("statusLabel");

  // Captcha elements
  const captchaPreview = document.getElementById("captchaPreview");
  const captchaAnswer = document.getElementById("captchaAnswer");
  const captchaSubmitBtn = document.getElementById("captchaSubmitBtn");
  const captchaStatus = document.getElementById("captchaStatus");
  const captchaBadge = document.getElementById("captchaBadge");
  const captchaRefreshBtn = document.getElementById("captchaRefreshBtn");

  // ==========================================
  // SETTINGS
  // ==========================================

  chrome.storage.local.get(["KEYWORD_LOKASI", "BOT_STATUS"], (result) => {
    if (result.KEYWORD_LOKASI !== undefined) {
      selectLokasi.value = result.KEYWORD_LOKASI;
    } else {
      selectLokasi.value = "student center";
    }

    if (result.BOT_STATUS === "ON") {
      botToggle.checked = true;
      statusLabel.innerText = "Status: ON";
    }
  });

  botToggle.addEventListener("change", (e) => {
    const isON = e.target.checked;
    const status = isON ? "ON" : "OFF";
    statusLabel.innerText = isON ? "Status: ON" : "Status: OFF";

    chrome.storage.local.set({ BOT_STATUS: status }, () => {
      chrome.tabs.query(
        { active: true, currentWindow: true },
        function (tabs) {
          if (tabs[0]) chrome.tabs.reload(tabs[0].id);
        },
      );
    });
  });

  saveBtn.addEventListener("click", () => {
    const selectedLokasi = selectLokasi.value;
    chrome.storage.local.set({ KEYWORD_LOKASI: selectedLokasi }, () => {
      statusMsg.classList.add("show");
      setTimeout(() => statusMsg.classList.remove("show"), 2000);
    });
  });

  // ==========================================
  // CAPTCHA
  // ==========================================

  /**
   * Resets the input/status to default "waiting" state.
   */
  function resetCaptchaInput() {
    captchaAnswer.value = "";
    captchaAnswer.disabled = false;
    captchaSubmitBtn.disabled = false;
    captchaStatus.textContent = "Awaiting user input...";
    captchaStatus.className = "captcha-status waiting";
    captchaBadge.textContent = "PENDING";
    captchaBadge.style.borderColor = "var(--primary)";
    captchaBadge.style.color = "var(--primary)";
    captchaBadge.classList.add("pulse");
  }

  /**
   * Updates the UI based on CAPTCHA_STATUS from the content script.
   */
  function updateStatusUI(status) {
    if (status === "VERIFIED") {
      captchaBadge.textContent = "VERIFIED";
      captchaBadge.style.borderColor = "var(--primary)";
      captchaBadge.style.color = "var(--primary)";
      captchaBadge.classList.remove("pulse");
      captchaStatus.textContent = "Captcha verified. Submitting form...";
      captchaStatus.className = "captcha-status verified";
      captchaAnswer.disabled = true;
      captchaSubmitBtn.disabled = true;
    } else if (status === "WRONG") {
      captchaBadge.textContent = "INCORRECT";
      captchaBadge.style.borderColor = "#d32f2f";
      captchaBadge.style.color = "#d32f2f";
      captchaBadge.classList.add("pulse");
      captchaStatus.textContent = "Incorrect code. Please reload and try again.";
      captchaStatus.className = "captcha-status wrong";
      captchaAnswer.disabled = false;
      captchaSubmitBtn.disabled = false;
      captchaAnswer.value = "";
      captchaAnswer.focus();
    } else if (status === "WAITING") {
      resetCaptchaInput();
      captchaAnswer.focus();
    }
  }

  /**
   * Load captcha display from chrome.storage.
   * Content script extracts from the page and stores it there.
   */
  function loadCaptchaFromStorage() {
    chrome.storage.local.get(
      ["CAPTCHA_IMG_DATA", "CAPTCHA_STATUS"],
      (result) => {
        if (result.CAPTCHA_IMG_DATA) {
          captchaPreview.src = result.CAPTCHA_IMG_DATA;
          captchaPreview.alt = "CAPTCHA";
          if (result.CAPTCHA_STATUS) {
            updateStatusUI(result.CAPTCHA_STATUS);
          } else {
            resetCaptchaInput();
          }
        } else {
          // No captcha yet — show message
          captchaPreview.alt = "Please open the registration page...";
          captchaPreview.removeAttribute("src");
          captchaStatus.textContent = "Open form.undip.ac.id to load captcha.";
          captchaStatus.className = "captcha-status waiting";
          captchaBadge.textContent = "STANDBY";
          captchaBadge.style.borderColor = "var(--text-muted)";
          captchaBadge.style.color = "var(--text-muted)";
          captchaBadge.classList.remove("pulse");
        }
      },
    );
  }

  // Initial render
  loadCaptchaFromStorage();

  // Listen for real-time updates from content script
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.CAPTCHA_IMG_DATA && changes.CAPTCHA_IMG_DATA.newValue) {
      captchaPreview.src = changes.CAPTCHA_IMG_DATA.newValue;
      captchaAnswer.value = "";
      captchaAnswer.focus();
    }
    if (changes.CAPTCHA_STATUS && changes.CAPTCHA_STATUS.newValue) {
      updateStatusUI(changes.CAPTCHA_STATUS.newValue);
    }
  });

  // ---- Refresh button: tell content script to refresh captcha on the page ----
  captchaRefreshBtn.addEventListener("click", () => {
    captchaStatus.textContent = "Loading new captcha...";
    captchaStatus.className = "captcha-status validating";
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(
          tabs[0].id,
          { action: "REFRESH_CAPTCHA" },
        ).catch(() => {
          captchaStatus.textContent = "Please navigate to the registration page first.";
          captchaStatus.className = "captcha-status wrong";
        });
      }
    });
  });

  // ---- Submit captcha answer ----
  function submitCaptchaAnswer() {
    const answer = captchaAnswer.value.trim().toUpperCase();
    if (!answer) {
      captchaStatus.textContent = "Input is required.";
      captchaStatus.className = "captcha-status wrong";
      captchaAnswer.focus();
      return;
    }

    // Store answer for content script to pick up
    chrome.storage.local.set({ CAPTCHA_ANSWER: answer });

    // Show validating state
    captchaStatus.textContent = "Validating...";
    captchaStatus.className = "captcha-status validating";
    captchaSubmitBtn.disabled = true;
    captchaBadge.textContent = "VALIDATING";
    captchaBadge.style.borderColor = "var(--text-main)";
    captchaBadge.style.color = "var(--text-main)";
    captchaBadge.classList.remove("pulse");
  }

  captchaSubmitBtn.addEventListener("click", submitCaptchaAnswer);

  captchaAnswer.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submitCaptchaAnswer();
    }
  });
});
