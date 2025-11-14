// SidePanel functionality for WhatsApp Bulk Sender
class SidebarController {
  constructor() {
    this.isProcessing = false;
    this.phoneNumbers = [];
    this.currentIndex = 0;
    this.init();
  }

  init() {
    this.attachEventListeners();
    this.setupBackgroundCommunication();
    this.loadSettings();
    console.log('SidePanel initialized');
  }

  attachEventListeners() {
    // Close sidebar (minimize sidePanel)
    const closeBtn = document.getElementById('close-sidebar');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        window.close(); // This minimizes the sidePanel
      });
    }

    // Phone numbers validation
    document.getElementById('phone-numbers').addEventListener('input', (e) => {
      this.validatePhoneNumbers(e.target.value);
    });

    // Message character count
    document.getElementById('message-text').addEventListener('input', (e) => {
      this.updateCharCount(e.target.value);
    });

    // Delay slider
    const delaySlider = document.getElementById('delay-slider');
    const delayValue = document.getElementById('delay-value');
    delaySlider.addEventListener('input', (e) => {
      delayValue.textContent = `${e.target.value}s`;
    });

    // Send messages button
    document.getElementById('send-messages').addEventListener('click', () => {
      this.startBulkSending();
    });
  }

  setupBackgroundCommunication() {
    // Listen for messages from background script and content script
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleBackgroundMessage(message, sender, sendResponse);
      return true; // Keep message channel open for async responses
    });

    // Listen for storage changes to get progress updates
    chrome.storage.onChanged.addListener((changes, namespace) => {
      if (namespace === 'local' && changes.bulkSendProgress) {
        const progressData = changes.bulkSendProgress.newValue;
        if (progressData) {
          this.handleProgressUpdate(progressData);
        }
      }
    });
  }

  sendToBackground(data) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(data, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  handleBackgroundMessage(message, sender, sendResponse) {
    console.log('SidePanel received message:', message.type, message);
    
    try {
      switch (message.type) {
        case 'PROGRESS_UPDATE':
          this.handleProgressUpdate(message.data);
          sendResponse({ success: true });
          break;
        
        case 'BULK_SEND_DATA':
          this.populateFromData(message.data);
          sendResponse({ success: true });
          break;
          
        default:
          console.warn('Unknown message type received in sidePanel:', message.type, message);
          sendResponse({ success: true, warning: `Unknown message type: ${message.type}` });
      }
    } catch (error) {
      console.error('Error handling message in sidePanel:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  populateFromData(data) {
    if (data.phoneNumbers) {
      document.getElementById('phone-numbers').value = data.phoneNumbers.join('\n');
      this.validatePhoneNumbers(data.phoneNumbers.join('\n'));
    }
    
    if (data.message) {
      document.getElementById('message-text').value = data.message;
      this.updateCharCount(data.message);
    }
    
    if (data.delay) {
      document.getElementById('delay-slider').value = data.delay;
      document.getElementById('delay-value').textContent = `${data.delay}s`;
    }
  }

  validatePhoneNumbers(input) {
    const lines = input.split('\n').filter(line => line.trim());
    const phoneRegex = /^[+]?[1-9]\d{1,14}$/;
    const validNumbers = lines.filter(line => 
      phoneRegex.test(line.trim().replace(/[\s()-]/g, ''))
    );
    
    const phoneCount = document.getElementById('phone-count');
    const sendButton = document.getElementById('send-messages');
    const buttonTextSpan = document.querySelector('#button-text span:last-child');
    
    phoneCount.textContent = `${validNumbers.length} number${validNumbers.length !== 1 ? 's' : ''}`;
    
    if (validNumbers.length > 0) {
      buttonTextSpan.textContent = `Send to ${validNumbers.length} number${validNumbers.length > 1 ? 's' : ''}`;
      sendButton.disabled = false;
      sendButton.classList.remove('ios-button-disabled');
      sendButton.classList.add('ios-button-primary');
      phoneCount.className = 'count-badge count-badge-active';
    } else {
      buttonTextSpan.textContent = 'Send to WhatsApp';
      sendButton.disabled = true;
      sendButton.classList.remove('ios-button-primary');
      sendButton.classList.add('ios-button-disabled');
      phoneCount.className = 'count-badge';
    }
  }

  updateCharCount(text) {
    const charCount = document.getElementById('char-count');
    const length = text.length;
    charCount.textContent = `${length}/1000 chars`;
    
    if (length > 1000) {
      charCount.className = 'text-xs text-red-500';
    } else if (length > 800) {
      charCount.className = 'text-xs text-yellow-500';
    } else {
      charCount.className = 'text-xs text-gray-400';
    }
  }

  async startBulkSending() {
    if (this.isProcessing) return;

    const phoneNumbersText = document.getElementById('phone-numbers').value.trim();
    const messageText = document.getElementById('message-text').value.trim();
    const delay = parseInt(document.getElementById('delay-slider').value);

    if (!phoneNumbersText) {
      this.updateStatusBanner('Please enter at least one phone number', 'error');
      return;
    }

    // Parse and validate phone numbers
    this.phoneNumbers = phoneNumbersText
      .split('\n')
      .map(num => num.trim())
      .filter(num => num)
      .map(num => num.replace(/[\s()-]/g, ''));

    const phoneRegex = /^[+]?[1-9]\d{1,14}$/;
    const validNumbers = this.phoneNumbers.filter(num => phoneRegex.test(num));
    const invalidNumbers = this.phoneNumbers.filter(num => !phoneRegex.test(num));

    if (invalidNumbers.length > 0) {
      this.logMessage(`⚠ Found ${invalidNumbers.length} invalid numbers: ${invalidNumbers.join(', ')}`, 'error');
    }

    if (validNumbers.length === 0) {
      this.updateStatusBanner('No valid phone numbers found', 'error');
      return;
    }

    this.phoneNumbers = validNumbers;
    this.isProcessing = true;
    
    // Update UI
    this.updateUI(true);
    this.showProgressSection();
    this.updateStatusBanner('Starting bulk message sending...', 'info');
    this.logMessage(`Starting bulk send to ${validNumbers.length} numbers...`, 'info');

    try {
      // Get current active tab to verify WhatsApp Web is open
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const currentTab = tabs[0];
      
      if (!currentTab || !currentTab.url || !currentTab.url.includes('web.whatsapp.com')) {
        throw new Error('Please make sure you are on WhatsApp Web');
      }

      // Send bulk send request to background script
      const response = await this.sendToBackground({
        type: 'START_BULK_SEND',
        data: {
          phoneNumbers: validNumbers,
          message: messageText,
          delay: delay
        }
      });

      if (response && response.success) {
        this.updateStatusBanner('Bulk sending initiated...', 'info');
        this.logMessage(`Sent bulk send request to background script`, 'info');
      } else {
        throw new Error(response?.error || 'Failed to start bulk sending');
      }
    } catch (error) {
      this.isProcessing = false;
      this.updateUI(false);
      this.updateStatusBanner(`Error: ${error.message}`, 'error');
      this.logMessage(`Error starting bulk send: ${error.message}`, 'error');
    }
  }

  handleProgressUpdate(data) {
    try {
      console.log('Progress update received:', data);
      
      if (data.status === 'processing') {
        this.updateProgress(data.current, data.total);
        this.updateCurrentNumber(`Processing: ${data.currentNumber}`);
        this.logMessage(`📱 Processing: ${data.currentNumber}`, 'info');
      } else if (data.status === 'success') {
        this.logMessage(`✅ Success: ${data.currentNumber}`, 'success');
      } else if (data.status === 'error') {
        this.logMessage(`❌ Error: ${data.currentNumber} - ${data.error || 'Unknown error'}`, 'error');
      } else if (data.status === 'completed') {
        this.isProcessing = false;
        this.updateUI(false);
        this.updateStatusBanner(`Completed! Success: ${data.successCount || 0}, Failed: ${data.errorCount || 0}`, 'success');
        this.updateCurrentNumber('Process completed');
        this.logMessage(`🎉 Bulk sending completed! Success: ${data.successCount || 0}, Errors: ${data.errorCount || 0}`, 'success');
      } else if (data.status === 'failed') {
        this.isProcessing = false;
        this.updateUI(false);
        this.updateStatusBanner(`Process failed: ${data.error || 'Unknown error'}`, 'error');
        this.logMessage(`💥 Process failed: ${data.error || 'Unknown error'}`, 'error');
      } else {
        console.warn('Unknown progress status:', data.status);
      }
    } catch (error) {
      console.error('Error handling progress update:', error);
      this.logMessage(`Error in progress update: ${error.message}`, 'error');
    }
  }

  updateUI(processing = false) {
    const button = document.getElementById('send-messages');
    const buttonText = document.querySelector('#button-text span:last-child');
    const buttonSpinner = document.getElementById('button-spinner');

    if (processing) {
      button.disabled = true;
      buttonText.textContent = 'Processing...';
      buttonSpinner.style.display = 'block';
    } else {
      const phoneCount = this.phoneNumbers.length;
      if (phoneCount > 0) {
        button.disabled = false;
        buttonText.textContent = `Send to ${phoneCount} number${phoneCount > 1 ? 's' : ''}`;
      } else {
        button.disabled = true;
        buttonText.textContent = 'Send to WhatsApp';
      }
      buttonSpinner.style.display = 'none';
    }
  }

  showProgressSection() {
    const progressSection = document.getElementById('progress-section');
    const statusLog = document.getElementById('status-log');
    if (progressSection) progressSection.style.display = 'block';
    if (statusLog) statusLog.style.display = 'block';
  }

  updateProgress(current, total) {
    const progressText = document.getElementById('progress-text');
    const progressFill = document.getElementById('progress-fill');
    
    if (progressText && progressFill) {
      const progress = (current / total) * 100;
      progressText.textContent = `${current}/${total}`;
      progressFill.style.width = `${progress}%`;
    }
  }

  updateCurrentNumber(text) {
    const currentNumber = document.getElementById('current-number');
    if (currentNumber) {
      currentNumber.textContent = text;
    }
  }

  updateStatusBanner(message, type) {
    const banner = document.getElementById('status-banner');
    if (banner) {
      const colors = {
        success: 'var(--ios-green)',
        warning: 'var(--ios-orange)', 
        error: 'var(--ios-red)',
        info: 'var(--ios-blue)'
      };
      
      banner.innerHTML = `
        <div class="ios-card-content">
          <div style="display: flex; align-items: center; gap: 12px;">
            <div style="width: 8px; height: 8px; background: ${colors[type] || colors.info}; border-radius: 50%; animation: pulse 2s infinite;"></div>
            <span style="font-weight: 500; color: ${colors[type] || colors.info};">${message}</span>
          </div>
        </div>
      `;
    }
  }

  logMessage(message, type = 'info') {
    const logContent = document.getElementById('log-content');
    if (logContent) {
      const timestamp = new Date().toLocaleTimeString();
      const logEntry = document.createElement('div');
      logEntry.className = `log-entry ${type}`;
      logEntry.textContent = `[${timestamp}] ${message}`;
      
      logContent.appendChild(logEntry);
      logContent.scrollTop = logContent.scrollHeight;
    }
  }

  async loadSettings() {
    try {
      const response = await this.sendToBackground({ type: 'GET_SETTINGS' });
      if (response && response.success) {
        const settings = response.settings;
        
        // Apply settings to UI
        document.getElementById('delay-slider').value = settings.defaultDelay;
        document.getElementById('delay-value').textContent = `${settings.defaultDelay}s`;
        
        return settings;
      }
    } catch (error) {
      console.warn('Could not load settings:', error);
    }
    
    // Default settings
    const defaultSettings = {
      defaultDelay: 3,
      autoOpenSidebar: true,
      maxRetries: 3
    };
    
    // Apply default settings to UI
    document.getElementById('delay-slider').value = defaultSettings.defaultDelay;
    document.getElementById('delay-value').textContent = `${defaultSettings.defaultDelay}s`;
    
    return defaultSettings;
  }
}

// Initialize sidePanel when DOM is loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new SidebarController());
} else {
  new SidebarController();
}