# WhatsApp Bulk Sender Chrome Extension

A Chrome extension that enables bulk message sending to multiple phone numbers directly through WhatsApp Web. Features a clean, Tailwind CSS-designed sidebar interface that integrates seamlessly with the WhatsApp Web interface.

## 🚀 Features

- **Bulk Messaging**: Send messages to multiple phone numbers sequentially
- **Clean UI**: Modern sidebar interface built with Tailwind CSS
- **Smart Validation**: Automatic phone number validation and formatting
- **Progress Tracking**: Real-time progress bar and status logging
- **Customizable Delays**: Adjustable delay between messages (1-10 seconds)
- **Error Handling**: Comprehensive error handling and retry mechanisms
- **No New Tabs**: Works within the current WhatsApp Web session

## 📋 Requirements

- Google Chrome or Chromium-based browser
- Active WhatsApp Web session (https://web.whatsapp.com)
- Valid phone numbers with country codes

## 🛠️ Installation

### Method 1: Load Unpacked Extension (Development)

1. **Download or Clone** this repository to your local machine
2. **Open Chrome** and navigate to `chrome://extensions/`
3. **Enable Developer Mode** by toggling the switch in the top-right corner
4. **Click "Load unpacked"** and select the extension folder
5. **Navigate to WhatsApp Web** (https://web.whatsapp.com)
6. **Look for the floating chat button** (💬) on the right side of the screen

### Method 2: Create CRX Package (Production)

1. In Chrome extensions page (`chrome://extensions/`)
2. Click **"Pack extension"**
3. Select the extension folder as the "Extension root directory"
4. Click **"Pack Extension"** to create a `.crx` file
5. Install the `.crx` file by dragging it to the extensions page

## 🎯 Usage

### Step 1: Open WhatsApp Web
- Navigate to https://web.whatsapp.com
- Make sure you're logged in to your WhatsApp account
- The extension will automatically detect the page and show a floating chat button

### Step 2: Open the Sidebar
- Click the **green floating chat button** (💬) on the right side
- The sidebar will slide in from the right

### Step 3: Add Phone Numbers
- **Enter phone numbers** in the text area (one per line)
- **Include country codes** (e.g., +1234567890 or 1234567890)
- The extension will validate numbers automatically

### Step 4: Configure Settings
- **Add an optional message** in the message field
- **Adjust the delay** between messages using the slider (1-10 seconds)
- Leave message empty to open chats without pre-filled text

### Step 5: Send Messages
- Click **"Send to WhatsApp"** to start the bulk sending process
- Monitor progress in the **progress bar** and **status log**
- The extension will navigate through each number sequentially

## 📱 Phone Number Format

The extension accepts various phone number formats:

```
✅ Valid formats:
+1234567890
1234567890
+44 123 456 7890
+91-98765-43210

❌ Invalid formats:
123 (too short)
abc123def (contains letters)
+0123456789 (starts with 0 after country code)
```

## 🎛️ Settings & Configuration

### Delay Settings
- **Minimum**: 1 second (fast but may trigger rate limits)
- **Recommended**: 3-5 seconds (balanced speed and reliability)
- **Maximum**: 10 seconds (safest for large lists)

### Message Options
- **With Message**: Pre-fills the chat with your message
- **Without Message**: Opens empty chat for manual typing
- **URL Encoding**: Messages are automatically encoded for URL safety

## 🔧 Troubleshooting

### Common Issues

**🔴 Extension not appearing**
- Ensure you're on https://web.whatsapp.com
- Refresh the page after installing the extension
- Check if the extension is enabled in `chrome://extensions/`

**🔴 Phone numbers not working**
- Verify country codes are included
- Remove spaces, dashes, and parentheses
- Check if numbers are valid WhatsApp numbers

**🔴 Messages failing to send**
- Reduce the delay between messages
- Check your internet connection
- Ensure WhatsApp Web is fully loaded before starting
- Try with a smaller batch of numbers first

**🔴 Page not loading properly**
- Clear browser cache and cookies
- Disable other WhatsApp-related extensions temporarily
- Try refreshing WhatsApp Web before starting bulk send

### Debug Mode
1. Open Chrome DevTools (F12)
2. Go to the Console tab
3. Look for extension logs starting with "WhatsApp Bulk Sender"
4. Report any errors with the console output

## ⚠️ Important Notes

### Rate Limiting
- WhatsApp may rate-limit bulk messaging
- Use reasonable delays (3+ seconds recommended)
- Test with small batches first (5-10 numbers)
- Monitor for any WhatsApp warnings

### Privacy & Security
- The extension only works on WhatsApp Web
- No data is sent to external servers
- Phone numbers are processed locally in your browser
- Messages are sent through your WhatsApp account

### Compliance
- Use responsibly and in compliance with WhatsApp's Terms of Service
- Only send messages to numbers that have consented
- Avoid spam or unsolicited messages
- Respect local regulations regarding bulk messaging

## 🗂️ File Structure

```
WhatsApp-Bulk-Sender/
├── manifest.json              # Extension configuration
├── icons/                     # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── src/
│   ├── content/
│   │   ├── content-script.js  # Main functionality
│   │   └── sidebar.css        # Tailwind CSS styles
│   ├── background/
│   │   └── background.js      # Background service worker
│   └── assets/               # Additional resources
├── README.md                 # This file
└── .github/
    └── instructions/
        └── Runner.instructions.md
```

## 🚀 Development

### Local Development
```bash
# Clone the repository
git clone <repository-url>
cd whatsapp-bulk-sender

# Load in Chrome
# 1. Go to chrome://extensions/
# 2. Enable Developer Mode
# 3. Click "Load unpacked"
# 4. Select the project folder
```

### Making Changes
1. Edit the source files
2. Go to `chrome://extensions/`
3. Click the refresh button on the extension card
4. Reload WhatsApp Web to see changes

### Build for Production
1. Test thoroughly in development mode
2. Update version in `manifest.json`
3. Create CRX package or submit to Chrome Web Store

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📞 Support

For issues, questions, or feature requests:
- Create an issue in the GitHub repository
- Include browser version, extension version, and error logs
- Provide steps to reproduce any bugs

---

**⚡ Quick Start**: Install extension → Open WhatsApp Web → Click chat button → Add numbers → Send!

**🔒 Safe & Secure**: Works entirely within your browser, no external servers involved.