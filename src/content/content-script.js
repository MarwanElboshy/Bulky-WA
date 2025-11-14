// WhatsApp Bulk Sender Content Script
class WhatsAppBulkSender {
  constructor() {
    this.init();
  }

  init() {
    // Wait for page to load completely
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.setup());
    } else {
      this.setup();
    }
  }

  async setup() {
    this.setupMessageListener();
    console.log('WhatsApp content script initialized');
    
    // Wait for WhatsApp interface to be ready, then notify background
    await this.waitForWhatsAppReady();
    this.notifyBackgroundReady();
  }



  setupMessageListener() {
    // Listen for messages from sidePanel and background
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep message channel open for async responses
    });
  }

  handleMessage(message, sender, sendResponse) {
    console.log('Content script received message:', message.type, message);
    
    try {
      switch (message.type) {
        case 'CLICK_SEND_BUTTON':
          this.clickSendButton().then(result => {
            sendResponse({ success: result });
          }).catch(error => {
            sendResponse({ success: false, error: error.message });
          });
          return true; // Keep message channel open for async response
        
        case 'GET_PAGE_STATUS':
          sendResponse({ 
            success: true, 
            isWhatsApp: window.location.hostname === 'web.whatsapp.com',
            ready: this.isWhatsAppReady()
          });
          break;
        
        default:
          console.warn('Unknown message type received:', message.type, message);
          sendResponse({ success: true, warning: `Unknown message type: ${message.type}` });
      }
    } catch (error) {
      console.error('Error handling message:', error);
      sendResponse({ success: false, error: error.message });
    }
  }



  async waitForWhatsAppReady() {
    return new Promise((resolve) => {
      const checkReady = () => {
        if (this.isWhatsAppReady()) {
          console.log('WhatsApp interface is ready');
          resolve();
        } else {
          setTimeout(checkReady, 500);
        }
      };
      checkReady();
    });
  }

  isWhatsAppReady() {
    // Check if WhatsApp chat interface is ready
    const messageInput = document.querySelector('[contenteditable="true"][role="textbox"]');
    const sendButton = document.querySelector('[data-icon="wds-ic-send-filled"], [aria-label="Send"]');
    return messageInput && sendButton;
  }

  async notifyBackgroundReady() {
    try {
      await this.sendMessageToBackground({
        type: 'CONTENT_SCRIPT_READY'
      });
      console.log('Notified background script that content script is ready');
    } catch (error) {
      console.warn('Could not notify background script:', error);
    }
  }



  async clickSendButton() {
    // Wait a bit more for WhatsApp UI to be ready
    await this.sleep(1000);
    
    // Try multiple selectors for the send button, starting with the most specific
    const sendButtonSelectors = [
      // Target the exact button structure you provided
      'div[role="button"][aria-label="Send"][tabindex="0"]',
      'div[role="button"][aria-label="Send"]',
      // Alternative ways to find the same button
      'div[aria-label="Send"][class*="x1i10hfl"]',
      'div[tabindex="0"][aria-label="Send"]',
      // Fallback selectors
      '[data-icon="wds-ic-send-filled"]',
      '[aria-label="Send" i]',
      '[data-testid="send" i]',
      'button[aria-label*="Send" i]',
      'span[data-icon="send"]'
    ];

    for (const selector of sendButtonSelectors) {
      try {
        let sendButton = document.querySelector(selector);
        
        // If we found the icon, navigate to the clickable parent
        if (sendButton && selector === '[data-icon="wds-ic-send-filled"]') {
          // Navigate up to find the clickable parent div with role="button"
          let parent = sendButton.closest('div[role="button"][aria-label="Send"]');
          if (parent) {
            sendButton = parent;
          } else {
            // Fallback: navigate up manually
            parent = sendButton.parentElement;
            while (parent && parent !== document.body) {
              if (parent.getAttribute('role') === 'button' && 
                  parent.getAttribute('aria-label') === 'Send') {
                sendButton = parent;
                break;
              }
              parent = parent.parentElement;
            }
          }
        }
        
        if (sendButton) {
          console.log(`Found send button with selector: ${selector}`, sendButton);
          
          // Scroll into view and ensure it's visible
          sendButton.scrollIntoView({ behavior: 'smooth', block: 'center' });
          await this.sleep(500);
          
          // Check if button is actually clickable
          const rect = sendButton.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) {
            console.warn(`Send button not visible: ${selector}`);
            continue;
          }
          
          // Try multiple click methods
          try {
            // Method 1: Direct click
            sendButton.click();
            console.log(`Send button clicked using selector: ${selector}`);
            
            // Wait a moment to see if the click worked
            await this.sleep(500);
            
            // Check if message was sent (input should be empty now)
            const messageInput = document.querySelector('[contenteditable="true"][role="textbox"]');
            if (messageInput && messageInput.textContent.trim() === '') {
              console.log('Message appears to have been sent (input is now empty)');
              return true;
            }
            
            // Method 2: Mouse events as backup
            const clickEvent = new MouseEvent('click', {
              view: window,
              bubbles: true,
              cancelable: true,
              clientX: rect.left + rect.width / 2,
              clientY: rect.top + rect.height / 2
            });
            sendButton.dispatchEvent(clickEvent);
            
            // Method 3: Focus and keyboard event
            sendButton.focus();
            sendButton.dispatchEvent(new KeyboardEvent('keydown', {
              key: 'Enter',
              code: 'Enter',
              bubbles: true
            }));
            
            console.log(`Send button clicked with multiple methods using selector: ${selector}`);
            return true;
            
          } catch (clickError) {
            console.warn(`Click failed for selector ${selector}:`, clickError);
          }
        }
      } catch (error) {
        console.warn(`Failed to find/click send button with selector ${selector}:`, error);
      }
    }
    
    console.warn('Send button not found with any selector');
    
    // Final attempt: look for any button near a send icon
    try {
      const sendIcons = document.querySelectorAll('[data-icon*="send"], svg[title*="send" i]');
      for (const icon of sendIcons) {
        let clickableParent = icon.closest('[role="button"], button, [tabindex="0"]');
        if (clickableParent) {
          console.log('Found clickable parent of send icon, attempting click...');
          clickableParent.click();
          return true;
        }
      }
    } catch (finalError) {
      console.warn('Final send button attempt failed:', finalError);
    }
    
    return false;
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }



  async sendMessageToBackground(message) {
    return new Promise((resolve, reject) => {
      try {
        chrome.runtime.sendMessage(message, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve(response);
          }
        });
      } catch (error) {
        reject(error);
      }
    });
  }


}

// Initialize the extension when the page loads
if (window.location.hostname === 'web.whatsapp.com') {
  new WhatsAppBulkSender();
}