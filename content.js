// Prevent the page from stealing focus (vital for background operation)
const originalFocus = HTMLElement.prototype.focus;
HTMLElement.prototype.focus = function(options) {
  // If the extension is typing or if it's the search box, ignore focus calls
  // This prevents Bing from forcing the tab to the front
  if (this.name === 'q' || this.id === 'sb_form_q') {
    // Console log for debugging if needed: console.log('Prevented focus stealing by search box');
    return;
  }
  return originalFocus.apply(this, arguments);
};

// Human-like typing simulation
let isTyping = false;

// Simulate human typing with random delays
function typeCharacter(element, character, callback) {
  // Random delay between 50-150ms per character (human-like)
  const delay = Math.floor(Math.random() * 100) + 50;
  
  setTimeout(() => {
    element.value += character;
    
    // Trigger input event to simulate real typing
    element.dispatchEvent(new Event('input', { bubbles: true }));
    
    if (callback) callback();
  }, delay);
}

// Type the entire search term character by character
function typeSearchTerm(searchTerm) {
  if (isTyping) return;
  isTyping = true;
  
  // Find the search input box
  const searchBox = document.querySelector('input[name="q"]') || 
                    document.querySelector('#sb_form_q') ||
                    document.querySelector('input[type="search"]');
  
  if (!searchBox) {
    console.log('Search box not found');
    isTyping = false;
    return;
  }
  
  // Clear existing value
  searchBox.value = '';
  // Removed focus() to stay in the background
  
  // Type each character
  let currentIndex = 0;
  
  function typeNext() {
    if (currentIndex < searchTerm.length) {
      typeCharacter(searchBox, searchTerm[currentIndex], () => {
        currentIndex++;
        typeNext();
      });
    } else {
      // Finished typing, wait a moment then submit
      setTimeout(() => {
        submitSearch(searchBox);
        isTyping = false;
      }, 500); // Wait 500ms before submitting
    }
  }
  
  // Start typing after a small initial delay
  setTimeout(typeNext, 300);
}

// Submit the search form
function submitSearch(searchBox) {
  // Try to find and click the search button
  const searchButton = document.querySelector('#search_icon') ||
                       document.querySelector('button[type="submit"]') ||
                       document.querySelector('.search-button');
  
  if (searchButton) {
    searchButton.click();
  } else {
    // If no button found, submit the form
    const form = searchBox.closest('form');
    if (form) {
      form.submit();
    } else {
      // Last resort: simulate Enter key press
      const enterEvent = new KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        keyCode: 13,
        which: 13,
        bubbles: true
      });
      searchBox.dispatchEvent(enterEvent);
    }
  }
}

// Simulate human-like page interaction
function simulateHumanBehavior() {
  // Random scroll to simulate reading
  const scrollAmount = Math.floor(Math.random() * 300) + 100;
  
  setTimeout(() => {
    window.scrollTo({
      top: scrollAmount,
      behavior: 'smooth'
    });
  }, 1000);
  
  // Another scroll after a delay
  setTimeout(() => {
    const scrollAmount2 = Math.floor(Math.random() * 200) + 200;
    window.scrollTo({
      top: scrollAmount2,
      behavior: 'smooth'
    });
  }, 2500);
  
  // Random mouse movement simulation (move cursor around)
  let mouseMoveCount = 0;
  const mouseMoveInterval = setInterval(() => {
    if (mouseMoveCount >= 3) {
      clearInterval(mouseMoveInterval);
      return;
    }
    
    const mouseEvent = new MouseEvent('mousemove', {
      clientX: Math.random() * window.innerWidth,
      clientY: Math.random() * window.innerHeight,
      bubbles: true
    });
    document.dispatchEvent(mouseEvent);
    mouseMoveCount++;
  }, 1000);
}

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'startTyping') {
    console.log('Starting typing simulation for:', message.searchTerm);
    
    // Check if we're on the Bing search page
    if (window.location.hostname.includes('bing.com')) {
      // Wait a moment for page to fully load
      setTimeout(() => {
        typeSearchTerm(message.searchTerm);
      }, 500);
    }
    
    sendResponse({ success: true });
  }
  
  return true; // Keep message channel open
});

// Simulate human behavior when page loads
window.addEventListener('load', () => {
  // Only simulate behavior on search results pages, not the home page
  if (window.location.search.includes('q=')) {
    simulateHumanBehavior();
  }
});

// Add some random mouse movements on page
document.addEventListener('DOMContentLoaded', () => {
  // Occasionally move mouse to simulate human presence
  setInterval(() => {
    if (Math.random() > 0.7) { // 30% chance every interval
      const mouseEvent = new MouseEvent('mousemove', {
        clientX: Math.random() * window.innerWidth,
        clientY: Math.random() * window.innerHeight,
        bubbles: true
      });
      document.dispatchEvent(mouseEvent);
    }
  }, 3000);
});