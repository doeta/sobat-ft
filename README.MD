<div align="center">
  <img src="icon.png" alt="Question Mark Cat Icon" width="128" height="128">
  <h2>What is this?</h2>
  <h1>Food Truck War Bot</h1>
</div>

A Google Chrome Extension designed to automate the registration process for the Food Truck War event. The bot automates page refreshing, intelligent location selection, Cloudflare verification handling, and CAPTCHA solving using local OCR (Tesseract.js).

## Features

- **Automated Execution**: Executes form submission automatically at the designated target time.
- **Intelligent Location Selection**: Automatically selects the preferred location while filtering out expired or full schedules. Includes a fallback mechanism.
- **Cloudflare Handling**: Integrates specific delays to allow background Cloudflare verification to complete naturally.
- **CAPTCHA Solver**: Utilizes Tesseract.js for fast, local optical character recognition to bypass image CAPTCHAs.
- **Extension UI**: Includes a popup interface for easy target configuration and state toggling.

## Installation

1. Clone or download this repository to your local machine.
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** in the top right corner.
4. Click **Load unpacked** and select the directory containing this project.

## Usage

1. Open the event registration page a few minutes before the target time.
2. Click the extension icon in the Chrome toolbar to open the popup.
3. Select your preferred target location from the dropdown menu.
4. Toggle the bot status to **ACTIVE**.
5. Leave the browser window open; the bot will automatically refresh the page and execute the form sequence at exactly 10:00 AM.

## Configuration

Advanced timing configurations can be modified directly within `content.js` under the `CONFIG` object.

## License

MIT License

Copyright (c) 2026 dutaadips

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
