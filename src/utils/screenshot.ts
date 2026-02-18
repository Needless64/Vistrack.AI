export async function captureElementScreenshot(element: HTMLElement): Promise<string> {
  try {
    // For now, return empty string - will implement proper screenshot later
    // This avoids blocking the main flow
    return '';
  } catch (error) {
    console.error('Screenshot capture failed:', error);
    return '';
  }
}

export async function capturePageContext(): Promise<string> {
  try {
    return '';
  } catch (error) {
    console.error('Page context capture failed:', error);
    return '';
  }
}

export function highlightChangedElement(selector: string): void {
  const element = document.querySelector(selector) as HTMLElement;
  if (!element) return;

  const highlight = document.createElement('div');
  highlight.className = 'vra-changed-highlight';
  
  const rect = element.getBoundingClientRect();
  highlight.style.top = `${rect.top + window.scrollY}px`;
  highlight.style.left = `${rect.left + window.scrollX}px`;
  highlight.style.width = `${rect.width}px`;
  highlight.style.height = `${rect.height}px`;

  document.body.appendChild(highlight);

  // Scroll element into view
  element.scrollIntoView({ behavior: 'smooth', block: 'center' });

  // Remove after animation
  setTimeout(() => {
    highlight.remove();
  }, 5000);
}
