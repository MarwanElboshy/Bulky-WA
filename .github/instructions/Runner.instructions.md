---
applyTo: '**'
---
Build a Chrome Extension that activates when the user opens Web WhatsApp (https://web.whatsapp.com).
The extension should display a Tailwind CSS–designed sidebar and enable bulk message sending to multiple phone numbers directly through the currently open WhatsApp Web tab.

🧱 Extension Requirements
1. Sidebar Interface

The sidebar should appear within the Web WhatsApp interface when the user opens the site.

Designed using Tailwind CSS for a clean, responsive, and modern layout.

The sidebar should include:

A text area or input field to paste or upload multiple phone numbers.

A message input field (optional for future use).

A “Send to WhatsApp” button to start the sending process.

2. Core Logic

The extension will use the current active WhatsApp Web tab — no new tabs should be opened.

For each phone number, it should navigate to the following URL pattern:

https://web.whatsapp.com/send/?phone=<PHONE_NUMBER>&text&type=phone_number&app_absent=0&utm_campaign=wa_api_send_v2


The logic should:

Send messages to all provided numbers sequentially or simultaneously (depending on WhatsApp performance).

Display a loading indicator while the process is running.

Wait for the WhatsApp UI to fully load before proceeding to the next number.

3. Workflow

User opens https://web.whatsapp.com/.

The Chrome Extension detects the site and injects the sidebar.

The user adds or pastes multiple phone numbers.

The user clicks “Send to WhatsApp.”

The extension processes the list of numbers and sends messages using the current WhatsApp Web session.

⚙️ Technical Notes

Use Manifest V3.

Use Content Scripts to inject the sidebar and manage DOM interactions.

Use a Background Service Worker for coordinating actions between tabs and the sidebar if needed.

Build the sidebar UI with Tailwind CSS, either as an injected component or via a shadow DOM.

Include smooth loading states and ensure the process runs efficiently within WhatsApp’s interface.