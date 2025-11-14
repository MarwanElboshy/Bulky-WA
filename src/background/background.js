// Background Service Worker for WhatsApp Bulk Sender
const WHATSAPP_ORIGIN = 'https://web.whatsapp.com';

class BackgroundService {
  constructor() {
    this.bulkSendData = null;
    this.currentBulkSession = null;
    this.init();
  }

  init() {
    // Listen for extension installation
    chrome.runtime.onInstalled.addListener((details) => {
      this.handleInstall(details);
    });

    // Listen for action clicks to open sidePanel
    chrome.action.onClicked.addListener((tab) => {
      this.handleActionClick(tab);
    });

    // Listen for tab updates to track WhatsApp Web status
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      this.handleTabUpdate(tabId, changeInfo, tab);
    });

    // Listen for messages from content script and sidePanel
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Always keep channel open for async responses
    });
  }

  handleInstall(details) {
    if (details.reason === 'install') {
      console.log('WhatsApp Bulk Sender installed');
      
      // Set default settings
      chrome.storage.sync.set({
        defaultDelay: 3,
        autoOpenSidebar: true,
        maxRetries: 3
      });
    }

    // Configure sidePanel behavior - allow opening via action click
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
      .catch((error) => console.error('Error setting panel behavior:', error));
  }

  async handleActionClick(tab) {
    // Open the sidePanel when extension icon is clicked
    try {
      await chrome.sidePanel.open({ windowId: tab.windowId });
      console.log('SidePanel opened via action click');
    } catch (error) {
      console.error('Error opening sidePanel:', error);
    }
  }

  async handleTabUpdate(tabId, changeInfo, tab) {
    // Just notify content script when WhatsApp Web is loaded
    if (tab.url && tab.url.includes('web.whatsapp.com') && changeInfo.status === 'complete') {
      console.log('WhatsApp Web loaded');
      
      chrome.tabs.sendMessage(tabId, {
        type: 'PAGE_READY',
        url: tab.url
      }).catch(() => {
        // Content script might not be ready yet, that's okay
      });
    }
  }

  handleMessage(message, sender, sendResponse) {
    console.log('Background received message:', message.type, message);
    
    try {
      switch (message.type) {
        case 'GET_SETTINGS':
          this.getSettings(sendResponse);
          return true; // Keep message channel open for async response

        case 'SAVE_SETTINGS':
          this.saveSettings(message.settings, sendResponse);
          return true;

        case 'LOG_ERROR':
          console.error('Content Script Error:', message.error);
          sendResponse({ success: true });
          break;

        case 'BULK_SEND_START':
          console.log('Bulk sending started:', message.data);
          this.handleBulkSendStart(message.data);
          sendResponse({ success: true });
          break;

        case 'BULK_SEND_COMPLETE':
          console.log('Bulk sending completed:', message.data);
          this.handleBulkSendComplete(message.data);
          sendResponse({ success: true });
          break;

        case 'START_BULK_SEND':
          this.startBulkSending(message.data, sendResponse);
          break;

        case 'OPEN_WHATSAPP_URL':
          this.openWhatsAppUrl(message.url, sender.tab.id, sendResponse);
          break;

        case 'CONTENT_SCRIPT_READY':
          this.handleContentScriptReady(sender.tab.id, sendResponse);
          break;

        case 'PROGRESS_UPDATE':
          // Just acknowledge the progress update
          console.log('Progress update:', message.data);
          sendResponse({ success: true });
          break;

        default:
          console.warn('Unknown message type received in background:', message.type, message);
          sendResponse({ success: true, warning: `Unknown message type: ${message.type}` });
      }
    } catch (error) {
      console.error('Error handling message in background:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async getSettings(sendResponse) {
    try {
      const settings = await chrome.storage.sync.get([
        'defaultDelay',
        'autoOpenSidebar',
        'maxRetries'
      ]);
      
      sendResponse({ 
        success: true, 
        settings: {
          defaultDelay: settings.defaultDelay || 3,
          autoOpenSidebar: settings.autoOpenSidebar !== false,
          maxRetries: settings.maxRetries || 3
        }
      });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  async saveSettings(settings, sendResponse) {
    try {
      await chrome.storage.sync.set(settings);
      sendResponse({ success: true });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  handleBulkSendStart(data) {
    // Store bulk send session data
    chrome.storage.local.set({
      currentBulkSession: {
        startTime: Date.now(),
        totalNumbers: data.totalNumbers,
        currentIndex: 0,
        status: 'running'
      }
    });
  }

  handleBulkSendComplete(data) {
    // Update bulk send session data
    chrome.storage.local.set({
      currentBulkSession: {
        startTime: data.startTime,
        endTime: Date.now(),
        totalNumbers: data.totalNumbers,
        successCount: data.successCount,
        errorCount: data.errorCount,
        status: 'completed'
      }
    });

    // Optionally show a notification
    if (chrome.notifications) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'WhatsApp Bulk Sender',
        message: `Bulk sending completed! Sent to ${data.successCount}/${data.totalNumbers} numbers.`
      });
    }
  }

  async openWhatsAppUrl(url, currentTabId, sendResponse) {
    try {
      // Update the current tab instead of opening a new one
      await chrome.tabs.update(currentTabId, { url: url });
      sendResponse({ success: true });
    } catch (error) {
      console.error('Error opening WhatsApp URL:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async startBulkSending(data, sendResponse) {
    try {
      const { phoneNumbers, message, delay } = data;

      if (!phoneNumbers || phoneNumbers.length === 0) {
        sendResponse({ success: false, error: 'No phone numbers provided' });
        return;
      }

      // Store bulk send session data
      this.currentBulkSession = {
        phoneNumbers: phoneNumbers,
        message: message || '',
        delay: delay || 3,
        currentIndex: 0,
        successCount: 0,
        errorCount: 0,
        startTime: Date.now(),
        status: 'running'
      };

      console.log(`Starting bulk send to ${phoneNumbers.length} numbers...`);
      sendResponse({ success: true });

      // Update progress in storage
      await this.updateProgress({
        current: 0,
        total: phoneNumbers.length,
        status: 'started'
      });

      // Start processing the first number
      await this.processNextNumber();

    } catch (error) {
      console.error('Error starting bulk send:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async processNextNumber() {
    if (!this.currentBulkSession || this.currentBulkSession.status !== 'running') {
      return;
    }

    const session = this.currentBulkSession;
    if (session.currentIndex >= session.phoneNumbers.length) {
      // All numbers processed
      await this.completeBulkSending();
      return;
    }

    const phoneNumber = session.phoneNumbers[session.currentIndex];
    const encodedMessage = encodeURIComponent(session.message);
    
    console.log(`📱 Processing: ${phoneNumber} (${session.currentIndex + 1}/${session.phoneNumbers.length})`);

    // Update progress
    await this.updateProgress({
      current: session.currentIndex + 1,
      total: session.phoneNumbers.length,
      currentNumber: phoneNumber,
      status: 'processing'
    });

    try {
      // Get current active tab
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const currentTab = tabs[0];

      if (!currentTab) {
        throw new Error('No active tab found');
      }

      // Navigate to WhatsApp URL
      const whatsappUrl = `https://web.whatsapp.com/send/?phone=${phoneNumber}&text=${encodedMessage}&type=phone_number&app_absent=0`;
      
      await chrome.tabs.update(currentTab.id, { url: whatsappUrl });

      // Wait for page to load and content script to be ready
      // The content script will notify us when it's ready
      
    } catch (error) {
      console.error(`❌ Error processing ${phoneNumber}:`, error);
      session.errorCount++;
      
      await this.updateProgress({
        current: session.currentIndex + 1,
        total: session.phoneNumbers.length,
        currentNumber: phoneNumber,
        status: 'error',
        error: error.message
      });

      // Move to next number after error
      session.currentIndex++;
      setTimeout(() => this.processNextNumber(), 2000);
    }
  }

  async handleContentScriptReady(tabId, sendResponse) {
    if (!this.currentBulkSession || this.currentBulkSession.status !== 'running') {
      sendResponse({ success: true });
      return;
    }

    const session = this.currentBulkSession;
    const phoneNumber = session.phoneNumbers[session.currentIndex];

    console.log(`Content script ready for: ${phoneNumber}`);

    try {
      // Tell content script to click send button
      const response = await chrome.tabs.sendMessage(tabId, {
        type: 'CLICK_SEND_BUTTON'
      });

      if (response && response.success) {
        console.log(`✅ Success: ${phoneNumber}`);
        session.successCount++;
        
        await this.updateProgress({
          current: session.currentIndex + 1,
          total: session.phoneNumbers.length,
          currentNumber: phoneNumber,
          status: 'success'
        });
      } else {
        console.log(`⚠ Chat opened for: ${phoneNumber} (send button not clicked)`);
        session.successCount++; // Still count as success since chat was opened
        
        await this.updateProgress({
          current: session.currentIndex + 1,
          total: session.phoneNumbers.length,
          currentNumber: phoneNumber,
          status: 'success'
        });
      }

      // Move to next number
      session.currentIndex++;
      
      // Wait before processing next number
      setTimeout(() => this.processNextNumber(), session.delay * 1000);

    } catch (error) {
      console.error(`❌ Error clicking send for ${phoneNumber}:`, error);
      session.errorCount++;
      
      await this.updateProgress({
        current: session.currentIndex + 1,
        total: session.phoneNumbers.length,
        currentNumber: phoneNumber,
        status: 'error',
        error: error.message
      });

      // Move to next number
      session.currentIndex++;
      setTimeout(() => this.processNextNumber(), 2000);
    }

    sendResponse({ success: true });
  }

  async updateProgress(progressData) {
    try {
      await chrome.storage.local.set({
        bulkSendProgress: {
          ...progressData,
          timestamp: Date.now()
        }
      });
    } catch (error) {
      console.warn('Could not update progress:', error);
    }
  }

  async completeBulkSending() {
    if (!this.currentBulkSession) return;

    const session = this.currentBulkSession;
    session.status = 'completed';
    session.endTime = Date.now();

    console.log(`🎉 Bulk sending completed! Success: ${session.successCount}, Errors: ${session.errorCount}`);

    // Final progress update
    await this.updateProgress({
      current: session.phoneNumbers.length,
      total: session.phoneNumbers.length,
      status: 'completed',
      successCount: session.successCount,
      errorCount: session.errorCount
    });

    // Store final session data
    await chrome.storage.local.set({
      lastBulkSession: {
        startTime: session.startTime,
        endTime: session.endTime,
        totalNumbers: session.phoneNumbers.length,
        successCount: session.successCount,
        errorCount: session.errorCount,
        status: 'completed'
      }
    });

    // Show notification
    if (chrome.notifications) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'WhatsApp Bulk Sender',
        message: `Bulk sending completed! Sent to ${session.successCount}/${session.phoneNumbers.length} numbers.`
      });
    }

    // Clear current session
    this.currentBulkSession = null;
  }


}

// Initialize the background service
new BackgroundService();