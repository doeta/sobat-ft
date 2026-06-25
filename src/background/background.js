// ==========================================
// BACKGROUND SERVICE WORKER
// Shows badge notification when CAPTCHA needs solving
// ==========================================

chrome.storage.onChanged.addListener((changes) => {
  if (changes.CAPTCHA_STATUS) {
    const status = changes.CAPTCHA_STATUS.newValue;

    if (status === "WAITING") {
      // CAPTCHA needs user input — red badge with "!"
      chrome.action.setBadgeText({ text: "!" });
      chrome.action.setBadgeBackgroundColor({ color: "#ef4444" });
    } else if (status === "WRONG") {
      // Wrong answer — red badge with "X"
      chrome.action.setBadgeText({ text: "X" });
      chrome.action.setBadgeBackgroundColor({ color: "#ef4444" });
    } else if (status === "VERIFIED") {
      // Success — green badge with checkmark
      chrome.action.setBadgeText({ text: "\u2713" });
      chrome.action.setBadgeBackgroundColor({ color: "#10b981" });
      // Clear after 5 seconds
      setTimeout(() => chrome.action.setBadgeText({ text: "" }), 5000);
    } else {
      chrome.action.setBadgeText({ text: "" });
    }
  }
});
