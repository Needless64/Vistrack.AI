import { ElementContext } from '../types';

export function analyzeElement(element: HTMLElement): ElementContext {
  const selector = generateSelector(element);
  const domPath = generateDOMPath(element);
  const computedStyles = window.getComputedStyle(element);
  const rect = element.getBoundingClientRect();

  return {
    tag: element.tagName.toLowerCase(),
    selector,
    domPath,
    textContent: element.textContent?.trim().slice(0, 200) || '',
    role: element.getAttribute('role'),
    boundingBox: {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height
    },
    computedStyles: {
      color: computedStyles.color,
      fontSize: computedStyles.fontSize,
      backgroundColor: computedStyles.backgroundColor,
      borderRadius: computedStyles.borderRadius,
      padding: computedStyles.padding,
      margin: computedStyles.margin
    },
    ariaLabel: element.getAttribute('aria-label') || undefined
  };
}

function generateSelector(element: HTMLElement): string {
  // Priority: data-testid > id > role + text > CSS path
  const testId = element.getAttribute('data-testid');
  if (testId) return `[data-testid="${testId}"]`;

  if (element.id) return `#${element.id}`;

  const role = element.getAttribute('role');
  const ariaLabel = element.getAttribute('aria-label');
  if (role && ariaLabel) {
    return `[role="${role}"][aria-label="${ariaLabel}"]`;
  }

  // Fallback to CSS path
  return generateCSSPath(element);
}

function generateCSSPath(element: HTMLElement): string {
  const path: string[] = [];
  let current: HTMLElement | null = element;

  while (current && current.nodeType === Node.ELEMENT_NODE) {
    let selector = current.tagName.toLowerCase();
    
    if (current.id) {
      selector += `#${current.id}`;
      path.unshift(selector);
      break;
    }

    const parent: HTMLElement | null = current.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(
        (child): child is Element => child.tagName === current!.tagName
      );
      if (siblings.length > 1) {
        const index = siblings.indexOf(current) + 1;
        selector += `:nth-of-type(${index})`;
      }
    }

    path.unshift(selector);
    current = parent;
  }

  return path.join(' > ');
}

function generateDOMPath(element: HTMLElement): string {
  const path: string[] = [];
  let current: HTMLElement | null = element;

  while (current) {
    path.unshift(current.tagName.toLowerCase());
    current = current.parentElement;
  }

  return path.join(' > ');
}
