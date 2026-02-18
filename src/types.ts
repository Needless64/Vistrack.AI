// Core types for the extension

export interface ElementContext {
  tag: string;
  selector: string;
  domPath: string;
  textContent: string;
  role: string | null;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  computedStyles: {
    color?: string;
    fontSize?: string;
    backgroundColor?: string;
    borderRadius?: string;
    padding?: string;
    margin?: string;
  };
  ariaLabel?: string;
  screenshot?: string; // Base64 screenshot of the element
  pageContext?: string; // Base64 screenshot of full page for context
}

export interface ChangeHistory {
  elementContext: ElementContext;
  userIntent: string;
  generatedPrompt: string;
  timestamp: number;
  beforeScreenshot?: string;
  afterScreenshot?: string;
}

export interface Change {
  type: 'style' | 'content' | 'attribute' | 'structure';
  property: string;
  value: string;
}

export interface EditPrompt {
  targetSelector: string;
  currentState: string;
  requestedModifications: string[];
  constraints: string[];
}

export interface LLMProvider {
  name: string;
  type: 'free' | 'apikey' | 'custom';
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

export interface ProviderConfig {
  providers: LLMProvider[];
  defaultProvider?: string;
}

export type OverlayState = 'passive' | 'inspect' | 'selected';
