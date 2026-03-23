// DOM Elements
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const resetBtn = document.getElementById('resetBtn');
const statusEl = document.getElementById('status');
const searchCountEl = document.getElementById('searchCount');
const progressEl = document.getElementById('progress');
const logEl = document.getElementById('log');
const maxSearchesInput = document.getElementById('maxSearches');
const delayBetweenInput = document.getElementById('delayBetween');
const mobileModeInput = document.getElementById('mobileMode');

let isRunning = false;
let statusCheckInterval = null;

// Add log entry
function addLog(message, type = 'info') {
  const logEntry = document.createElement('div');
  logEntry.className = `log-entry ${type}`;
  const timestamp = new Date().toLocaleTimeString();
  logEntry.textContent = `[${timestamp}] ${message}`;
  logEl.insertBefore(logEntry, logEl.firstChild);
  
  // Keep only last 50 entries
  while (logEl.children.length > 50) {
    logEl.removeChild(logEl.lastChild);
  }
}

// Update UI
function updateUI(data) {
  if (data.status) {
    statusEl.textContent = data.status;
    if (data.status === 'Running' || data.status === 'Searching...') {
      statusEl.classList.add('running');
    } else {
      statusEl.classList.remove('running');
    }
  }
  
  if (data.searchCount !== undefined) {
    searchCountEl.textContent = data.searchCount;
    const maxSearches = parseInt(maxSearchesInput.value) || 30;
    const progress = Math.round((data.searchCount / maxSearches) * 100);
    progressEl.textContent = `${progress}%`;
  }
}

// Reset UI to initial state
function resetUI() {
  isRunning = false;
  startBtn.disabled = false;
  stopBtn.disabled = true;
  statusEl.textContent = 'Idle';
  statusEl.classList.remove('running');
  updateUI({ searchCount: 0 });
  addLog('System ready', 'success');
}

// Check status with background script
async function checkStatus() {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'getStatus' });
    if (response) {
      isRunning = response.isRunning;
      if (response.isRunning) {
        startBtn.disabled = true;
        stopBtn.disabled = false;
        statusEl.textContent = 'Running';
      } else {
        startBtn.disabled = false;
        stopBtn.disabled = true;
        if (statusEl.textContent === 'Running') {
          statusEl.textContent = 'Idle';
        }
      }
    }
  } catch (error) {
    console.log('Status check error:', error);
  }
}

// Load saved state
chrome.storage.local.get(['searchCount', 'isRunning', 'mobileMode'], (result) => {
  if (result.searchCount) {
    updateUI({ searchCount: result.searchCount });
  }
  if (result.mobileMode !== undefined) {
    mobileModeInput.checked = result.mobileMode;
  }
  if (result.isRunning) {
    isRunning = true;
    startBtn.disabled = true;
    stopBtn.disabled = false;
    statusEl.textContent = 'Running';
    addLog('Extension is currently running', 'info');
  } else {
    // Ensure clean state
    resetUI();
  }
});

// Periodically check status (every 2 seconds)
statusCheckInterval = setInterval(checkStatus, 2000);

// Listen for updates from background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Popup received message:', message.type);
  
  if (message.type === 'updateUI') {
    updateUI(message.data);
    if (message.log) {
      addLog(message.log, message.logType || 'info');
    }
  } else if (message.type === 'completed') {
    isRunning = false;
    startBtn.disabled = false;
    stopBtn.disabled = true;
    statusEl.textContent = 'Completed';
    addLog('All searches completed!', 'success');
    
    // Auto-reset after 3 seconds
    setTimeout(() => {
      chrome.storage.local.set({ searchCount: 0 });
      updateUI({ searchCount: 0 });
    }, 3000);
  } else if (message.type === 'stopped') {
    console.log('Stopped message received');
    isRunning = false;
    startBtn.disabled = false;
    stopBtn.disabled = true;
    statusEl.textContent = 'Stopped';
    addLog('Automation stopped by user', 'info');
  }
  
  sendResponse({ received: true });
  return true;
});

// Start button click
startBtn.addEventListener('click', async () => {
  const maxSearches = parseInt(maxSearchesInput.value);
  const delayBetween = parseInt(delayBetweenInput.value);
  const mobileMode = mobileModeInput.checked;
  
  if (maxSearches < 1 || maxSearches > 50) {
    addLog('Please enter a value between 1 and 50 searches', 'error');
    return;
  }
  
  if (delayBetween < 5 || delayBetween > 30) {
    addLog('Please enter a delay between 5 and 30 seconds', 'error');
    return;
  }
  
  // Force reset before starting
  console.log('Forcing reset before start');
  await chrome.runtime.sendMessage({ type: 'forceReset' });
  await chrome.storage.local.set({ searchCount: 0, isRunning: false });
  
  // Small delay to ensure reset completes
  await new Promise(resolve => setTimeout(resolve, 300));
  
  isRunning = true;
  startBtn.disabled = true;
  stopBtn.disabled = false;
  statusEl.textContent = 'Starting...';
  
  // Reset search count
  updateUI({ searchCount: 0 });
  
  addLog('Starting automation...', 'info');
  addLog(`Target: ${maxSearches} searches with ${delayBetween}s delay`, 'info');
  if (mobileMode) addLog('Mobile Mode simulation enabled', 'success');
  
  // Send message to background script to start
  try {
    await chrome.runtime.sendMessage({
      type: 'start',
      maxSearches: maxSearches,
      delayBetween: delayBetween,
      mobileMode: mobileMode
    });
  } catch (error) {
    addLog('Failed to start: ' + error.message, 'error');
    resetUI();
  }
});

// Stop button click
stopBtn.addEventListener('click', async () => {
  addLog('Stopping automation...', 'info');
  stopBtn.disabled = true; // Prevent multiple clicks
  
  try {
    await chrome.runtime.sendMessage({ type: 'stop' });
  } catch (error) {
    addLog('Error: ' + error.message, 'error');
    resetUI();
  }
});

// Reset button in footer
resetBtn.addEventListener('click', async () => {
  if (confirm('Reset completion progress?')) {
    chrome.runtime.sendMessage({ type: 'forceReset' });
    chrome.storage.local.set({ searchCount: 0, isRunning: false });
    resetUI();
    logEl.innerHTML = '';
    addLog('Progress reset', 'info');
  }
});

// Double-click on status still works as an emergency reset
statusEl.addEventListener('dblclick', async () => {
  if (confirm('Force reset the extension? This will stop any running automation.')) {
    addLog('Force resetting extension...', 'info');
    
    try {
      await chrome.runtime.sendMessage({ type: 'forceReset' });
      await chrome.storage.local.set({ searchCount: 0, isRunning: false });
      resetUI();
      logEl.innerHTML = '';
      addLog('Reset complete', 'success');
    } catch (error) {
      addLog('Reset error: ' + error.message, 'error');
    }
  }
});

// Clean up interval when popup closes
window.addEventListener('unload', () => {
  if (statusCheckInterval) {
    clearInterval(statusCheckInterval);
  }
});

// Initial log
addLog('Extension loaded and ready', 'success');
addLog('TIP: Double-click status to force reset if stuck', 'info');