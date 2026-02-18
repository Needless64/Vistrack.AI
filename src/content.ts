import { OverlayState, ElementContext, ChangeHistory } from './types';
import { analyzeElement } from './tools/analyze-element';
import { captureElementScreenshot, highlightChangedElement } from './utils/screenshot';

class OverlayController {
  private state: OverlayState = 'passive';
  private highlightBox: HTMLDivElement | null = null;
  private toolbar: HTMLDivElement | null = null;
  private selectedElement: HTMLElement | null = null;
  private elementContext: ElementContext | null = null;
  private changeHistory: ChangeHistory[] = [];
  private currentModal: { overlay: HTMLElement; modal: HTMLElement } | null = null;
  private beforeScreenshot: string = '';
  private isRefinement: boolean = false;
  private deactivateBtn: HTMLDivElement | null = null;
  private inspectHint: HTMLDivElement | null = null;

  constructor() {
    this.createHighlightBox();
    this.setupMessageListener();
    this.setupKeyboardShortcuts();
  }

  private setupKeyboardShortcuts(): void {
    document.addEventListener('keydown', (e) => {
      // ESC to deactivate
      if (e.key === 'Escape') {
        if (this.state !== 'passive') {
          this.deactivate();
        }
      }
    });
  }

  private createHighlightBox(): void {
    // Wait for body to be available
    if (!document.body) {
      console.log('VRA: Body not ready, waiting...');
      setTimeout(() => this.createHighlightBox(), 100);
      return;
    }
    
    console.log('VRA: Creating highlight box');
    this.highlightBox = document.createElement('div');
    this.highlightBox.className = 'vra-highlight';
    this.highlightBox.style.display = 'none';
    this.highlightBox.style.position = 'absolute';
    this.highlightBox.style.zIndex = '2147483646';
    this.highlightBox.style.pointerEvents = 'none';
    document.body.appendChild(this.highlightBox);
    console.log('VRA: Highlight box created', this.highlightBox);
  }

  activate(): void {
    console.log('VRA: Activating overlay');
    this.state = 'inspect';
    document.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('click', this.handleClick, true);
    document.body.style.cursor = 'crosshair';
    this.showDeactivateButton();
    this.showInspectHint();
    console.log('VRA: Overlay activated');
  }

  deactivate(): void {
    this.state = 'passive';
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('click', this.handleClick, true);
    document.body.style.cursor = '';
    this.hideHighlight();
    this.hideToolbar();
    this.hideDeactivateButton();
    this.hideInspectHint();
    this.closeModal();
  }

  private showDeactivateButton(): void {
    if (this.deactivateBtn) return;

    this.deactivateBtn = document.createElement('div');
    this.deactivateBtn.className = 'vra-deactivate-btn';
    this.deactivateBtn.textContent = 'Exit';
    this.deactivateBtn.title = 'Exit Inspect Mode (ESC)';
    this.deactivateBtn.addEventListener('click', () => {
      this.deactivate();
    });
    document.body.appendChild(this.deactivateBtn);
  }

  private hideDeactivateButton(): void {
    if (this.deactivateBtn) {
      this.deactivateBtn.remove();
      this.deactivateBtn = null;
    }
  }

  private showInspectHint(): void {
    if (this.inspectHint) return;

    this.inspectHint = document.createElement('div');
    this.inspectHint.className = 'vra-inspect-hint';
    this.inspectHint.textContent = 'Hover over elements to inspect • Click to select • ESC to exit';
    document.body.appendChild(this.inspectHint);

    // Auto-hide after 5 seconds
    setTimeout(() => {
      this.hideInspectHint();
    }, 5000);
  }

  private hideInspectHint(): void {
    if (this.inspectHint) {
      this.inspectHint.remove();
      this.inspectHint = null;
    }
  }

  private handleMouseMove = (e: MouseEvent): void => {
    if (this.state !== 'inspect') return;

    const target = e.target as HTMLElement;
    console.log('VRA: Mouse move', target.tagName);
    if (target && 
        !target.classList.contains('vra-highlight') && 
        !target.closest('.vra-toolbar') &&
        !target.closest('.vra-deactivate-btn') &&
        !target.closest('.vra-inspect-hint')) {
      this.showHighlight(target);
    }
  };

  private handleClick = (e: MouseEvent): void => {
    if (this.state !== 'inspect') return;

    const target = e.target as HTMLElement;
    
    // Ignore clicks on our UI elements
    if (target.closest('.vra-deactivate-btn') || 
        target.closest('.vra-inspect-hint')) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    if (target && !target.classList.contains('vra-highlight') && !target.closest('.vra-toolbar')) {
      this.selectElement(target).catch(err => console.error('Selection failed:', err));
    }
  };

  private showHighlight(element: HTMLElement): void {
    if (!this.highlightBox) {
      console.error('VRA: Highlight box not created!');
      return;
    }

    const rect = element.getBoundingClientRect();
    console.log('VRA: Showing highlight', {
      rect,
      scrollY: window.scrollY,
      scrollX: window.scrollX,
      top: rect.top + window.scrollY,
      left: rect.left + window.scrollX
    });
    
    this.highlightBox.style.display = 'block';
    this.highlightBox.style.top = `${rect.top + window.scrollY}px`;
    this.highlightBox.style.left = `${rect.left + window.scrollX}px`;
    this.highlightBox.style.width = `${rect.width}px`;
    this.highlightBox.style.height = `${rect.height}px`;
    
    console.log('VRA: Highlight box styles', {
      display: this.highlightBox.style.display,
      top: this.highlightBox.style.top,
      left: this.highlightBox.style.left,
      width: this.highlightBox.style.width,
      height: this.highlightBox.style.height,
      className: this.highlightBox.className
    });
  }

  private hideHighlight(): void {
    if (this.highlightBox) {
      this.highlightBox.style.display = 'none';
    }
  }

  private async selectElement(element: HTMLElement): Promise<void> {
    this.state = 'selected';
    this.selectedElement = element;
    this.elementContext = analyzeElement(element);
    
    // Capture before screenshot
    this.beforeScreenshot = await captureElementScreenshot(element);
    
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.body.style.cursor = '';

    this.showToolbar(element);
  }

  private showToolbar(element: HTMLElement): void {
    this.toolbar = document.createElement('div');
    this.toolbar.className = 'vra-toolbar';

    const rect = element.getBoundingClientRect();
    this.toolbar.style.top = `${rect.bottom + window.scrollY + 10}px`;
    this.toolbar.style.left = `${rect.left + window.scrollX}px`;

    this.toolbar.innerHTML = `
      <div style="margin-bottom: 8px; font-size: 12px; color: #6b7280;">
        Selected: &lt;${element.tagName.toLowerCase()}&gt;
      </div>
      <input 
        type="text" 
        class="vra-toolbar-input" 
        placeholder="What do you want to change?"
        id="vra-intent-input"
      />
      <button class="vra-toolbar-button" id="vra-generate-btn">Generate Prompt</button>
      <button class="vra-toolbar-button secondary" id="vra-cancel-btn">Cancel</button>
    `;

    document.body.appendChild(this.toolbar);

    document.getElementById('vra-generate-btn')?.addEventListener('click', () => {
      const input = document.getElementById('vra-intent-input') as HTMLInputElement;
      this.generatePrompt(input.value);
    });

    document.getElementById('vra-cancel-btn')?.addEventListener('click', () => {
      this.deactivate();
    });

    (document.getElementById('vra-intent-input') as HTMLInputElement)?.focus();
  }

  private hideToolbar(): void {
    if (this.toolbar) {
      this.toolbar.remove();
      this.toolbar = null;
    }
  }

  private async generatePrompt(userIntent: string): Promise<void> {
    if (!this.elementContext || !userIntent.trim()) return;

    // Add page context screenshot
    try {
      const pageScreenshot = await this.capturePageScreenshot();
      this.elementContext.pageContext = pageScreenshot;
    } catch (error) {
      console.warn('Failed to capture page context:', error);
    }

    // Send to background for processing
    chrome.runtime.sendMessage({
      type: 'GENERATE_PROMPT',
      payload: {
        elementContext: this.elementContext,
        userIntent,
        changeHistory: this.changeHistory
      }
    }, (response) => {
      if (response.success) {
        this.showPromptModal(response.prompt, userIntent);
      }
    });
  }

  private async capturePageScreenshot(): Promise<string> {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: 'CAPTURE_PAGE' }, (response) => {
        resolve(response?.screenshot || '');
      });
    });
  }

  private showPromptModal(prompt: string, userIntent: string): void {
    const modalOverlay = document.createElement('div');
    modalOverlay.className = 'vra-modal-overlay';

    const modal = document.createElement('div');
    modal.className = 'vra-modal';

    modal.innerHTML = `
      <div class="vra-modal-title">${this.isRefinement ? 'Refined' : 'Generated'} Refactor Prompt</div>
      
      <div class="vra-modal-content">${prompt}</div>
      
      <div class="vra-refinement-section">
        <div class="vra-refinement-title">Need further changes?</div>
        <input 
          type="text" 
          class="vra-refinement-input" 
          placeholder="Describe additional changes..."
          id="vra-refinement-input"
        />
        <button class="vra-toolbar-button" id="vra-refine-btn">Refine Prompt</button>
      </div>
      
      <div class="vra-modal-actions">
        <div class="vra-modal-actions-right">
          <button class="vra-toolbar-button" id="vra-copy-btn">Copy to Clipboard</button>
          <button class="vra-toolbar-button secondary" id="vra-close-btn">Close</button>
        </div>
      </div>
    `;

    document.body.appendChild(modalOverlay);
    document.body.appendChild(modal);

    this.currentModal = { overlay: modalOverlay, modal };

    // Save to history
    if (this.elementContext) {
      this.changeHistory.push({
        elementContext: this.elementContext,
        userIntent,
        generatedPrompt: prompt,
        timestamp: Date.now(),
        beforeScreenshot: this.beforeScreenshot
      });
    }

    // Event listeners
    const copyBtn = document.getElementById('vra-copy-btn');
    const closeBtn = document.getElementById('vra-close-btn');
    const refineBtn = document.getElementById('vra-refine-btn');
    const refinementInput = document.getElementById('vra-refinement-input') as HTMLInputElement;

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(prompt);
          copyBtn.textContent = 'Copied!';
          copyBtn.style.background = '#10b981';
          setTimeout(() => {
            copyBtn.textContent = 'Copy to Clipboard';
            copyBtn.style.background = '#3b82f6';
          }, 2000);
        } catch (err) {
          console.error('Failed to copy:', err);
          copyBtn.textContent = 'Copy failed';
          copyBtn.style.background = '#ef4444';
          setTimeout(() => {
            copyBtn.textContent = 'Copy to Clipboard';
            copyBtn.style.background = '#3b82f6';
          }, 2000);
        }
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        this.closeModal();
      });
    }

    if (refineBtn && refinementInput) {
      refineBtn.addEventListener('click', () => {
        if (refinementInput.value.trim()) {
          this.isRefinement = true;
          this.closeModal();
          this.generatePrompt(refinementInput.value);
        }
      });

      // Also allow Enter key to refine
      refinementInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && refinementInput.value.trim()) {
          this.isRefinement = true;
          this.closeModal();
          this.generatePrompt(refinementInput.value);
        }
      });
    }

    // Close on overlay click
    modalOverlay.addEventListener('click', () => {
      this.closeModal();
    });

    // Prevent modal from closing when clicking inside it
    modal.addEventListener('click', (e) => {
      e.stopPropagation();
    });
  }

  private closeModal(): void {
    if (this.currentModal) {
      this.currentModal.overlay.remove();
      this.currentModal.modal.remove();
      this.currentModal = null;
    }
    // Also deactivate overlay when closing modal
    this.deactivate();
  }


  private setupMessageListener(): void {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      console.log('VRA: Received message', message.type);
      if (message.type === 'ACTIVATE_OVERLAY') {
        this.activate();
        sendResponse({ success: true });
      } else if (message.type === 'DEACTIVATE_OVERLAY') {
        this.deactivate();
        sendResponse({ success: true });
      } else if (message.type === 'HIGHLIGHT_CHANGED') {
        // Highlight element that was changed
        if (this.elementContext?.selector) {
          highlightChangedElement(this.elementContext.selector);
        }
        sendResponse({ success: true });
      } else if (message.type === 'CHECK_FOR_CHANGES') {
        // Check if the element has changed since last capture
        this.checkForChanges();
        sendResponse({ success: true });
      }
      return true;
    });
  }

  private async checkForChanges(): Promise<void> {
    if (!this.selectedElement || !this.elementContext) return;

    // Capture current state
    const afterScreenshot = await captureElementScreenshot(this.selectedElement);
    
    if (afterScreenshot && this.beforeScreenshot && afterScreenshot !== this.beforeScreenshot) {
      // Changes detected - highlight and offer comparison
      highlightChangedElement(this.elementContext.selector);
      
      // Update last history entry with after screenshot
      if (this.changeHistory.length > 0) {
        this.changeHistory[this.changeHistory.length - 1].afterScreenshot = afterScreenshot;
      }
    }
  }
}

// Initialize overlay controller when DOM is ready
console.log('VRA: Content script loaded');
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    console.log('VRA: DOM ready, initializing overlay');
    const overlay = new OverlayController();
  });
} else {
  console.log('VRA: DOM already ready, initializing overlay');
  const overlay = new OverlayController();
}
