import { LLMProvider, ProviderConfig } from '../types';

const STORAGE_KEY = 'vra_provider_config';

export class ProviderManager {
  private config: ProviderConfig = { providers: [] };

  async initialize(): Promise<void> {
    const stored = await chrome.storage.local.get(STORAGE_KEY);
    if (stored[STORAGE_KEY]) {
      this.config = stored[STORAGE_KEY];
    }
  }

  async addProvider(provider: LLMProvider): Promise<void> {
    this.config.providers.push(provider);
    await this.saveConfig();
  }

  async removeProvider(name: string): Promise<void> {
    this.config.providers = this.config.providers.filter(p => p.name !== name);
    await this.saveConfig();
  }

  async setDefaultProvider(name: string): Promise<void> {
    this.config.defaultProvider = name;
    await this.saveConfig();
  }

  getProvider(name?: string): LLMProvider | undefined {
    const targetName = name || this.config.defaultProvider;
    return this.config.providers.find(p => p.name === targetName);
  }

  getAllProviders(): LLMProvider[] {
    return [...this.config.providers];
  }

  private async saveConfig(): Promise<void> {
    await chrome.storage.local.set({ [STORAGE_KEY]: this.config });
  }
}

export async function refinePromptWithModel(
  basePrompt: string,
  provider: LLMProvider
): Promise<string> {
  try {
    if (provider.type === 'free') {
      return await callFreeProvider(basePrompt, provider);
    } else if (provider.type === 'apikey') {
      return await callAPIKeyProvider(basePrompt, provider);
    } else if (provider.type === 'custom') {
      return await callCustomProvider(basePrompt, provider);
    }
    return basePrompt;
  } catch (error) {
    console.error('LLM refinement failed:', error);
    return basePrompt;
  }
}

async function callFreeProvider(prompt: string, provider: LLMProvider): Promise<string> {
  // Placeholder for free hosted model proxy
  // In production, this would call a backend proxy endpoint
  return prompt;
}

async function callAPIKeyProvider(prompt: string, provider: LLMProvider): Promise<string> {
  if (!provider.apiKey || !provider.baseUrl) {
    throw new Error('API key and base URL required');
  }

  // Check if it's Gemini API
  if (provider.baseUrl.includes('generativelanguage.googleapis.com')) {
    return await callGeminiAPI(prompt, provider);
  }

  // OpenAI-compatible API
  const response = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${provider.apiKey}`
    },
    body: JSON.stringify({
      model: provider.model || 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a code refactoring assistant. Enhance the following refactor prompt to be more precise and actionable while preserving the original intent.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.3
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('API Error:', response.status, errorText);
    throw new Error(`API request failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || prompt;
}

async function callGeminiAPI(prompt: string, provider: LLMProvider): Promise<string> {
  const model = provider.model || 'gemini-pro';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${provider.apiKey}`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: `You are a code refactoring assistant. Enhance the following refactor prompt to be more precise and actionable while preserving the original intent.\n\n${prompt}`
        }]
      }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 2048
      }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Gemini API Error:', response.status, errorText);
    throw new Error(`Gemini API request failed: ${response.status}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || prompt;
}

async function callCustomProvider(prompt: string, provider: LLMProvider): Promise<string> {
  if (!provider.baseUrl) {
    throw new Error('Base URL required for custom provider');
  }

  const response = await fetch(provider.baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(provider.apiKey ? { 'Authorization': `Bearer ${provider.apiKey}` } : {})
    },
    body: JSON.stringify({
      model: provider.model,
      prompt,
      temperature: 0.3
    })
  });

  const data = await response.json();
  return data.response || data.text || prompt;
}
