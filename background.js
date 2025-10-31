// Search terms database
const SEARCH_TERMS = [
  "latest smartphone features", "artificial intelligence trends", "cloud computing benefits",
  "cybersecurity tips", "machine learning basics", "quantum computing explained",
  "blockchain technology", "5G network advantages", "virtual reality applications",
  "space exploration news", "climate change solutions", "renewable energy sources",
  "healthy eating habits", "workout routines for beginners", "meditation benefits",
  "best travel destinations", "travel photography tips", "budget travel hacks",
  "easy recipes for dinner", "baking techniques", "international cuisines",
  "online learning platforms", "study techniques", "educational technology",
  "entrepreneurship tips", "digital marketing strategies", "project management tools",
  "movie recommendations", "music streaming services", "gaming console comparison",
  "fitness tracker comparison", "sports nutrition guide", "Olympic events history",
  "photography tips for beginners", "gardening techniques", "painting tutorials",
  "world history timeline", "famous inventors", "geographic wonders"
];

let isRunning = false;
let shouldStop = false; // Flag to check if stop was requested
let currentSearchTab = null;
let searchTimeoutId = null; // Store timeout ID for cancellation
let searchConfig = {
  maxSearches: 30,
  delayBetween: 8,
  currentCount: 0
};

// Get random search term
function getRandomSearchTerm() {
  return SEARCH_TERMS[Math.floor(Math.random() * SEARCH_TERMS.length)];
}

// Send update to popup
function updatePopup(data, log = null, logType = 'info') {
  chrome.runtime.sendMessage({
    type: 'updateUI',
    data: data,
    log: log,
    logType: logType
  }).catch(() => {}); // Ignore errors if popup is closed
}

// Perform a single search
async function performSearch() {
  // Check if stop was requested
  if (shouldStop || !isRunning) {
    console.log('Stop detected, halting search');
    completeStop();
    return;
  }

  try {
    const searchTerm = getRandomSearchTerm();
    
    updatePopup(
      { status: 'Searching...', searchCount: searchConfig.currentCount },
      `Search ${searchConfig.currentCount + 1}/${searchConfig.maxSearches}: "${searchTerm}"`,
      'info'
    );

    if (currentSearchTab) {
      // Check if tab still exists before updating
      try {
        await chrome.tabs.get(currentSearchTab.id);
        await chrome.tabs.update(currentSearchTab.id, {
          url: `https://www.bing.com/search?q=${encodeURIComponent(searchTerm)}&form=QBLH&sp=-1`,
          active: true
        });
      } catch (error) {
        // Tab was closed, create new one
        currentSearchTab = await chrome.tabs.create({
          url: `https://www.bing.com/search?q=${encodeURIComponent(searchTerm)}&form=QBLH&sp=-1`,
          active: true
        });
      }
    } else {
      // Create new tab
      currentSearchTab = await chrome.tabs.create({
        url: `https://www.bing.com/search?q=${encodeURIComponent(searchTerm)}&form=QBLH&sp=-1`,
        active: true
      });
    }

    // Send message to content script to start typing simulation
    setTimeout(() => {
      if (!shouldStop && isRunning) {
        chrome.tabs.sendMessage(currentSearchTab.id, {
          type: 'startTyping',
          searchTerm: searchTerm
        }).catch(() => {});
      }
    }, 1000);

    searchConfig.currentCount++;
    await chrome.storage.local.set({ searchCount: searchConfig.currentCount });

    // Check again before scheduling next search
    if (shouldStop || !isRunning) {
      console.log('Stop detected after search completion');
      completeStop();
      return;
    }

    // Wait for delay before next search
    if (searchConfig.currentCount < searchConfig.maxSearches) {
      updatePopup(
        { searchCount: searchConfig.currentCount },
        `Waiting ${searchConfig.delayBetween} seconds...`,
        'info'
      );
      
      // Use a cancellable timeout
      searchTimeoutId = setTimeout(async () => {
        if (!shouldStop && isRunning) {
          await performSearch();
        } else {
          completeStop();
        }
      }, searchConfig.delayBetween * 1000);
    } else {
      // All searches completed
      completeAutomation();
    }
  } catch (error) {
    console.error('Search error:', error);
    updatePopup(
      { status: 'Error' },
      `Error: ${error.message}`,
      'error'
    );
    stopAutomation();
  }
}

// Complete automation normally
function completeAutomation() {
  console.log('Completing automation normally');
  isRunning = false;
  shouldStop = false;
  
  // Clear any pending timeouts
  if (searchTimeoutId) {
    clearTimeout(searchTimeoutId);
    searchTimeoutId = null;
  }
  
  chrome.storage.local.set({ isRunning: false, searchCount: 0 });
  
  updatePopup(
    { status: 'Completed', searchCount: searchConfig.currentCount },
    'All searches completed successfully!',
    'success'
  );
  
  chrome.runtime.sendMessage({ type: 'completed' }).catch(() => {});
  
  // Close the search tab after completion
  if (currentSearchTab) {
    setTimeout(() => {
      chrome.tabs.remove(currentSearchTab.id).catch(() => {});
      currentSearchTab = null;
    }, 3000);
  }
  
  // Reset everything
  resetState();
}

// Complete stop process
function completeStop() {
  console.log('Completing stop process');
  isRunning = false;
  shouldStop = false;
  
  // Clear any pending timeouts
  if (searchTimeoutId) {
    clearTimeout(searchTimeoutId);
    searchTimeoutId = null;
  }
  
  chrome.storage.local.set({ isRunning: false });
  
  updatePopup(
    { status: 'Stopped' },
    'Automation stopped by user',
    'info'
  );
  
  chrome.runtime.sendMessage({ type: 'stopped' }).catch(() => {});
  
  // Keep the tab open but stop all activity
  console.log('Stop completed, ready for restart');
}

// Stop automation
function stopAutomation() {
  console.log('Stop automation called');
  shouldStop = true;
  isRunning = false;
  
  // Immediately clear any pending timeouts
  if (searchTimeoutId) {
    clearTimeout(searchTimeoutId);
    searchTimeoutId = null;
  }
  
  completeStop();
}

// Reset all state variables
function resetState() {
  isRunning = false;
  shouldStop = false;
  currentSearchTab = null;
  searchTimeoutId = null;
  searchConfig.currentCount = 0;
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background received message:', message.type);
  
  if (message.type === 'start') {
    // Force reset before starting
    if (isRunning || shouldStop) {
      console.log('Forcing reset before start');
      stopAutomation();
      
      // Wait a bit before starting
      setTimeout(() => {
        startAutomation(message);
      }, 500);
    } else {
      startAutomation(message);
    }
    sendResponse({ success: true });
  } else if (message.type === 'stop') {
    console.log('Stop requested');
    stopAutomation();
    sendResponse({ success: true });
  } else if (message.type === 'getStatus') {
    // Allow popup to check current status
    sendResponse({ 
      isRunning: isRunning,
      shouldStop: shouldStop,
      currentCount: searchConfig.currentCount
    });
  } else if (message.type === 'forceReset') {
    // Emergency reset
    console.log('Force reset requested');
    resetState();
    chrome.storage.local.set({ isRunning: false, searchCount: 0 });
    sendResponse({ success: true });
  }
  
  return true; // Keep message channel open
});

// Start automation function
function startAutomation(message) {
  console.log('Starting automation');
  
  // Reset all flags
  resetState();
  
  isRunning = true;
  shouldStop = false;
  searchConfig.maxSearches = message.maxSearches;
  searchConfig.delayBetween = message.delayBetween;
  searchConfig.currentCount = 0;
  
  chrome.storage.local.set({ 
    isRunning: true,
    searchCount: 0
  });
  
  updatePopup(
    { status: 'Running', searchCount: 0 },
    'Automation started',
    'success'
  );
  
  performSearch();
}

// Clean up on browser close or extension disable
chrome.runtime.onSuspend.addListener(() => {
  console.log('Extension suspending, cleaning up');
  if (searchTimeoutId) {
    clearTimeout(searchTimeoutId);
  }
  if (currentSearchTab) {
    chrome.tabs.remove(currentSearchTab.id).catch(() => {});
  }
  chrome.storage.local.set({ isRunning: false, searchCount: 0 });
});

// Listen for tab closure
chrome.tabs.onRemoved.addListener((tabId) => {
  if (currentSearchTab && currentSearchTab.id === tabId) {
    console.log('Search tab was closed');
    currentSearchTab = null;
  }
});

// Initialize on install
chrome.runtime.onInstalled.addListener(() => {
  console.log('Extension installed, resetting state');
  resetState();
  chrome.storage.local.set({ isRunning: false, searchCount: 0 });
});