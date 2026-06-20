document.addEventListener('DOMContentLoaded', () => {
  const selectLokasi = document.getElementById('lokasi');
  const saveBtn = document.getElementById('saveBtn');
  const statusMsg = document.getElementById('status');
  const botToggle = document.getElementById('botToggle');
  const statusLabel = document.getElementById('statusLabel');

  chrome.storage.local.get(['KEYWORD_LOKASI', 'BOT_STATUS'], (result) => {
    if (result.KEYWORD_LOKASI !== undefined) {
      selectLokasi.value = result.KEYWORD_LOKASI;
    } else {
      selectLokasi.value = "student center"; 
    }
    
    if (result.BOT_STATUS === 'ON') {
      botToggle.checked = true;
      statusLabel.innerText = "Bot: AKTIF 🚀";
    }
  });

  // Toggle Bot ON/OFF
  botToggle.addEventListener('change', (e) => {
    const isON = e.target.checked;
    const status = isON ? 'ON' : 'OFF';
    statusLabel.innerText = isON ? "Bot: AKTIF 🚀" : "Bot: NONAKTIF";
    
    chrome.storage.local.set({ BOT_STATUS: status }, () => {
      // Refresh halaman web saat bot dinyalakan/dimatikan
      chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        if(tabs[0]) chrome.tabs.reload(tabs[0].id);
      });
    });
  });


  saveBtn.addEventListener('click', () => {
    const selectedLokasi = selectLokasi.value;
    chrome.storage.local.set({ KEYWORD_LOKASI: selectedLokasi }, () => {
      statusMsg.classList.add('show');
      setTimeout(() => {
        statusMsg.classList.remove('show');
      }, 2000);
    });
  });
});
