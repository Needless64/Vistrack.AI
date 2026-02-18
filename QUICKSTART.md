# Quick Start Guide

## Installation (2 minutes)

1. **Open Chrome Extensions**
   - Navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top-right)

2. **Load the Extension**
   - Click "Load unpacked"
   - Select the `dist` folder from this project
   - The extension icon should appear in your toolbar

## Usage

### Step 1: Activate Overlay
- Click the extension icon in Chrome toolbar
- The page will enter "inspect mode" (crosshair cursor)

### Step 2: Select Element
- Hover over any element (it will highlight in blue)
- Click to select it

### Step 3: Describe Your Change
- A toolbar appears near the selected element
- Type what you want to change (e.g., "make the text blue", "increase padding", "change background color to red")

### Step 4: Generate Prompt
- Click "Generate Prompt"
- A modal shows the structured refactor prompt

### Step 5: Copy & Use
- Click "Copy to Clipboard"
- Paste into Cursor, Copilot, v0, or any AI code editor
- The prompt includes:
  - Target selector
  - Current state
  - Requested modifications
  - Implementation constraints

## Example Prompts to Try

- "change the color to blue"
- "make the text bigger"
- "add more padding"
- "change background to red"
- "make the border rounded"
- "hide this element"

## Optional: Add LLM Provider

The extension works without any LLM (deterministic mode), but you can add providers for enhanced prompts:

```javascript
// Open browser console and run:
chrome.runtime.sendMessage({
  type: 'ADD_PROVIDER',
  payload: {
    name: 'OpenAI',
    type: 'apikey',
    apiKey: 'your-api-key',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-3.5-turbo'
  }
});
```

## Troubleshooting

**Extension not activating?**
- Refresh the page after loading the extension
- Check that you clicked the extension icon

**Elements not highlighting?**
- Make sure you're in inspect mode (crosshair cursor)
- Try clicking the extension icon again

**Prompt not generating?**
- Check browser console for errors
- Ensure you typed something in the input field

## Development

To rebuild after changes:
```bash
npm run build
```

Then reload the extension in `chrome://extensions/`
