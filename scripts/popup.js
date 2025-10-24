// Load saved toggle state
chrome.storage.sync.get(['autoClipboardEnabled'], function(result) {
  const toggle = document.getElementById('toggleAutoClipboard');
  toggle.checked = result.autoClipboardEnabled !== false; // Default to true
});

// Save toggle state when changed
document.getElementById('toggleAutoClipboard').addEventListener('change', function(e) {
  chrome.storage.sync.set({ autoClipboardEnabled: e.target.checked });
  showStatus(e.target.checked ? 'Auto-copy enabled' : 'Auto-copy disabled');
});

// Copy UUID button functionality
document.getElementById('copyUuidButton').addEventListener('click', async function() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const url = tab.url;
    
    // UUID regex pattern (8-4-4-4-12 format)
    const uuidRegex = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
    const match = url.match(uuidRegex);
    
    if (match) {
      const uuid = match[0];
      await navigator.clipboard.writeText(uuid);
      showStatus('UUID copied!');
    } else {
      showStatus('No UUID found in URL', true);
    }
  } catch (error) {
    console.error('Error copying UUID:', error);
    showStatus('Failed to copy UUID', true);
  }
});

function showStatus(message, isError = false) {
  const statusEl = document.getElementById('statusMessage');
  statusEl.textContent = message;
  statusEl.classList.toggle('error', isError);
  statusEl.classList.add('show');
  
  setTimeout(() => {
    statusEl.classList.remove('show');
  }, 2000);
}