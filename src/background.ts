import { ProviderManager, refinePromptWithModel } from './providers/provider-manager';
import { inferChangeType } from './tools/infer-change-type';
import { generateEditPrompt, formatPromptForDisplay } from './tools/generate-prompt';

const providerManager = new ProviderManager();

// Initialize provider manager
providerManager.initialize();

// Handle extension icon click
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;

  try {
    // Try to send message to existing content script
    await chrome.tabs.sendMessage(tab.id, { type: 'ACTIVATE_OVERLAY' });
    console.log('Overlay activated on existing content script');
  } catch (error) {
    // Content script not loaded, inject it
    console.log('Content script not found, injecting...');
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js']
      });
      
      await chrome.scripting.insertCSS({
        target: { tabId: tab.id },
        files: ['overlay.css']
      });
      
      console.log('Content script injected, waiting for initialization...');
      
      // Wait for content script to be ready with retries
      let retries = 10;
      let activated = false;
      
      while (retries > 0 && !activated) {
        await new Promise(resolve => setTimeout(resolve, 100));
        try {
          const response = await chrome.tabs.sendMessage(tab.id, { type: 'PING' });
          if (response?.ready) {
            console.log('Content script ready, activating overlay');
            await chrome.tabs.sendMessage(tab.id, { type: 'ACTIVATE_OVERLAY' });
            activated = true;
          }
        } catch (e) {
          retries--;
          console.log(`Ping failed, retries left: ${retries}`);
        }
      }
      
      if (!activated) {
        console.error('Content script failed to initialize after injection');
      }
    } catch (injectionError) {
      console.error('Failed to inject content script:', injectionError);
    }
  }
});

// Handle messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GENERATE_PROMPT') {
    handleGeneratePrompt(message.payload)
      .then(prompt => sendResponse({ success: true, prompt }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }

  if (message.type === 'CAPTURE_PAGE') {
    // Capture visible tab screenshot
    if (sender.tab?.id) {
      chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: 'png' }, (dataUrl) => {
        sendResponse({ screenshot: dataUrl });
      });
    } else {
      sendResponse({ screenshot: '' });
    }
    return true;
  }

  if (message.type === 'GET_PROVIDERS') {
    sendResponse({ providers: providerManager.getAllProviders() });
    return true;
  }

  if (message.type === 'ADD_PROVIDER') {
    providerManager.addProvider(message.payload)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (message.type === 'SET_DEFAULT_PROVIDER') {
    providerManager.setDefaultProvider(message.payload.name)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

async function handleGeneratePrompt(payload: any): Promise<string> {
  const { elementContext, userIntent, changeHistory = [] } = payload;

  // Tool 1: analyze_element (already done in content script)
  
  // Tool 2: infer_change_type
  const inferredChanges = inferChangeType(userIntent, elementContext);

  // Tool 3: generate_edit_prompt (deterministic)
  const editPrompt = generateEditPrompt(elementContext, inferredChanges);
  let finalPrompt = formatPromptForDisplay(editPrompt);

  // Add context from change history if this is a refinement
  if (changeHistory.length > 0) {
    const historyContext = changeHistory.map((h: any, i: number) => 
      `Previous change ${i + 1}: "${h.userIntent}"`
    ).join('\n');
    
    finalPrompt = `CHANGE HISTORY:\n${historyContext}\n\nCURRENT REQUEST: "${userIntent}"\n\n${finalPrompt}`;
  }

  // Add page context note if available
  if (elementContext.pageContext) {
    finalPrompt += `\n\nPAGE CONTEXT: Full page screenshot captured for visual reference`;
  }

  // Tool 4: refine_prompt_with_model (optional)
  const provider = providerManager.getProvider();
  if (provider) {
    try {
      finalPrompt = await refinePromptWithModel(finalPrompt, provider);
    } catch (error) {
      console.warn('LLM refinement failed, using deterministic prompt:', error);
    }
  }

  return finalPrompt;
}
