# How to Load the Extension

## IMPORTANT: Load the DIST folder, not the root folder!

1. Open Chrome and go to: `chrome://extensions/`
2. Enable "Developer mode" (toggle in top-right)
3. Click "Load unpacked"
4. Navigate to: `C:\Users\Kondal Rao\kiro\ext\dist`
5. Select the `dist` folder (NOT the `ext` folder)
6. Click "Select Folder"

## The extension files are in the DIST folder:
- `dist/manifest.json` ✓
- `dist/content.js` ✓
- `dist/background.js` ✓
- `dist/overlay.css` ✓
- `dist/icons/` ✓

## If you see "Could not load manifest":
- You're loading from the wrong folder
- Load from `C:\Users\Kondal Rao\kiro\ext\dist` instead

## After loading:
1. Click the extension icon in the toolbar
2. The cursor should change to crosshair
3. You should see a red "Exit" button in top-right
4. Hover over elements to see BRIGHT RED borders
5. Open console (F12) to see debug messages starting with "VRA:"
