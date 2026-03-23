// Comprehensive search terms database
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
  "world history timeline", "famous inventors", "geographic wonders",
  "DNA sequencing technology", "particle physics discoveries", "ocean conservation efforts",
  "wildlife preservation", "astronomical phenomena", "geological formations",
  "meteorology basics", "sleep hygiene tips", "stress management techniques",
  "yoga poses for flexibility", "nutrition guide", "mental health awareness",
  "cardio exercises", "strength training tips", "cultural experiences",
  "adventure tourism", "eco-friendly travel", "solo travel safety",
  "luxury resorts", "backpacking essentials", "world heritage sites",
  "meal prep ideas", "cooking gadgets review", "vegetarian recipes",
  "dessert recipes", "grilling techniques", "food photography",
  "kitchen organization tips", "language learning apps", "STEM education",
  "critical thinking skills", "time management for students", "research methods",
  "academic writing tips", "distance learning benefits", "leadership qualities",
  "business analytics", "startup funding options", "remote work productivity",
  "customer service excellence", "brand building strategies", "financial planning basics",
  "book reviews", "podcast recommendations", "streaming platforms",
  "concert venues", "art exhibitions", "theater performances",
  "documentary films", "football tactics", "basketball training",
  "tennis techniques", "swimming benefits", "cycling routes",
  "marathon training", "extreme sports", "woodworking projects",
  "knitting patterns", "model building", "stamp collecting",
  "bird watching guide", "astronomy hobby", "DIY home projects",
  "cultural traditions", "architectural styles", "philosophical concepts",
  "economic theories", "political systems", "social movements",
  "environmental issues"
];

let isRunning = false;
let shouldStop = false;
let currentSearchTab = null;
let searchTimeoutId = null;
let searchConfig = {
  maxSearches: 30,
  delayBetween: 8,
  currentCount: 0,
  mobileMode: false
};

// Get random search term
function getRandomSearchTerm() {
  return SEARCH_TERMS[Math.floor(Math.random() * SEARCH_TERMS.length)];
}

// Get randomized delay (±2 seconds)
function getRandomDelay(baseDelay) {
  const variation = (Math.random() * 4) - 2; // -2 to +2
  return Math.max(5, baseDelay + variation); // Ensure at least 5s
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

//// Handle alarm for background execution
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'nextSearch') {
    // Reload state if worker was restarted
    chrome.storage.local.get(['isRunning', 'searchCount', 'maxSearches', 'delayBetween', 'mobileMode'], (result) => {
      if (result.isRunning && result.searchCount < result.maxSearches) {
        isRunning = true;
        searchConfig.currentCount = result.searchCount || 0;
        searchConfig.maxSearches = result.maxSearches || 30;
        searchConfig.delayBetween = result.delayBetween || 8;
        searchConfig.mobileMode = result.mobileMode || false;
        performSearch();
      }
    });
  }
});

// Perform a single search
async function performSearch() {
  if (shouldStop || !isRunning) {
    completeStop();
    return;
  }

  try {
    const searchTerm = getRandomSearchTerm();
    const searchParams = new URLSearchParams({
      q: searchTerm,
      form: searchConfig.mobileMode ? 'MBSR' : 'QBLH',
      sp: '-1'
    });
    
    // Add mobile flag if requested
    if (searchConfig.mobileMode) {
      searchParams.set('mob', '1');
    }

    const searchUrl = `https://www.bing.com/search?${searchParams.toString()}`;
    
    updatePopup(
      { status: 'Searching...', searchCount: searchConfig.currentCount },
      `Search ${searchConfig.currentCount + 1}/${searchConfig.maxSearches}: "${searchTerm}"`,
      'info'
    );

    if (currentSearchTab) {
      try {
        await chrome.tabs.get(currentSearchTab.id);
        await chrome.tabs.update(currentSearchTab.id, {
          url: searchUrl,
          active: false // Do not steal focus from the user's current work
        });
      } catch (error) {
        currentSearchTab = await chrome.tabs.create({ url: searchUrl, active: false });
      }
    } else {
      currentSearchTab = await chrome.tabs.create({ url: searchUrl, active: false });
    }

    // Typing simulation after load
    setTimeout(() => {
      if (!shouldStop && isRunning) {
        chrome.tabs.sendMessage(currentSearchTab.id, {
          type: 'startTyping',
          searchTerm: searchTerm
        }).catch(() => {});
      }
    }, 1500);

    searchConfig.currentCount++;
    await chrome.storage.local.set({ searchCount: searchConfig.currentCount });

    if (shouldStop || !isRunning) {
      completeStop();
      return;
    }

    if (searchConfig.currentCount < searchConfig.maxSearches) {
      const waitTime = getRandomDelay(searchConfig.delayBetween);
      updatePopup(
        { searchCount: searchConfig.currentCount },
        `Waiting ${Math.round(waitTime)} seconds... (Background Safe)`,
        'info'
      );
      
      // Schedule next search using Alarm for background reliability
      // Note: chrome.alarms is the most reliable way when minimized
      chrome.alarms.create('nextSearch', { when: Date.now() + (waitTime * 1000) });
    } else {
      completeAutomation();
    }
  } catch (error) {
    console.error('Search error:', error);
    updatePopup({ status: 'Error' }, `Error: ${error.message}`, 'error');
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
  resetState();
  
  isRunning = true;
  shouldStop = false;
  searchConfig.maxSearches = message.maxSearches;
  searchConfig.delayBetween = message.delayBetween;
  searchConfig.currentCount = 0;
  searchConfig.mobileMode = message.mobileMode || false;
  
  chrome.storage.local.set({ 
    isRunning: true,
    searchCount: 0,
    maxSearches: searchConfig.maxSearches,
    delayBetween: searchConfig.delayBetween,
    mobileMode: searchConfig.mobileMode
  });
  
  updatePopup(
    { status: 'Running', searchCount: 0 },
    'Automation started - Browser can be minimized',
    'success'
  );
  
  performSearch();
}

// Restore state on worker wakeup
function restoreState() {
  chrome.storage.local.get(['isRunning', 'searchCount', 'maxSearches', 'delayBetween', 'mobileMode'], (result) => {
    if (result.isRunning) {
      isRunning = true;
      searchConfig.currentCount = result.searchCount || 0;
      searchConfig.maxSearches = result.maxSearches || 30;
      searchConfig.delayBetween = result.delayBetween || 8;
      searchConfig.mobileMode = result.mobileMode || false;
      console.log('Restored state after background wake');
    }
  });
}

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

// Call restore on script start
restoreState();