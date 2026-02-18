import { LLMProvider } from './types';

const STORAGE_KEY = 'vra_provider_config';

interface ProviderConfig {
  providers: LLMProvider[];
  defaultProvider?: string;
}

let config: ProviderConfig = { providers: [] };
let editingProvider: string | null = null;

// DOM elements
const providerList = document.getElementById('providerList')!;
const addProviderBtn = document.getElementById('addProviderBtn')!;
const addProviderModal = document.getElementById('addProviderModal')!;
const cancelBtn = document.getElementById('cancelBtn')!;
const saveProviderBtn = document.getElementById('saveProviderBtn')!;
const statusMessage = document.getElementById('statusMessage')!;

const providerNameInput = document.getElementById('providerName') as HTMLInputElement;
const providerTypeSelect = document.getElementById('providerType') as HTMLSelectElement;
const apiKeyInput = document.getElementById('apiKey') as HTMLInputElement;
const baseUrlInput = document.getElementById('baseUrl') as HTMLInputElement;
const modelInput = document.getElementById('model') as HTMLInputElement;
const geminiModelSelect = document.getElementById('geminiModelSelect') as HTMLSelectElement;

const apiKeyGroup = document.getElementById('apiKeyGroup')!;
const baseUrlGroup = document.getElementById('baseUrlGroup')!;
const modelGroup = document.getElementById('modelGroup')!;
const modelHelpText = document.getElementById('modelHelpText')!;

// Initialize
loadProviders();

// Event listeners
addProviderBtn.addEventListener('click', () => {
  editingProvider = null;
  openModal();
});

cancelBtn.addEventListener('click', () => {
  closeModal();
});

saveProviderBtn.addEventListener('click', () => {
  saveProvider();
});

providerTypeSelect.addEventListener('change', () => {
  updateFormFields();
});

baseUrlInput.addEventListener('input', () => {
  updateGeminiModelDropdown();
});

geminiModelSelect.addEventListener('change', () => {
  if (geminiModelSelect.value) {
    modelInput.value = geminiModelSelect.value;
  }
});

async function loadProviders() {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  if (stored[STORAGE_KEY]) {
    config = stored[STORAGE_KEY];
  }
  renderProviders();
}

function renderProviders() {
  if (config.providers.length === 0) {
    providerList.innerHTML = `
      <div class="empty-state">
        <p>No providers configured</p>
        <p style="font-size: 13px; margin-top: 8px;">The extension works without providers using deterministic prompts</p>
      </div>
    `;
    return;
  }

  providerList.innerHTML = config.providers.map((provider, index) => `
    <div class="provider-item" data-provider="${provider.name}">
      <div class="provider-info">
        <div class="provider-name">
          ${provider.name}
          ${config.defaultProvider === provider.name ? '<span class="badge badge-default">Default</span>' : ''}
        </div>
        <div class="provider-type">${provider.type} • ${provider.model || 'No model specified'}</div>
      </div>
      <div class="provider-actions">
        <button class="btn btn-secondary btn-small edit-btn" data-provider="${provider.name}">Edit</button>
        ${config.defaultProvider !== provider.name ? 
          `<button class="btn btn-secondary btn-small default-btn" data-provider="${provider.name}">Set Default</button>` : 
          ''}
        <button class="btn btn-danger btn-small remove-btn" data-provider="${provider.name}">Remove</button>
      </div>
    </div>
  `).join('');
  
  // Add event listeners to buttons
  document.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const name = (e.target as HTMLElement).getAttribute('data-provider')!;
      editProvider(name);
    });
  });
  
  document.querySelectorAll('.default-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const name = (e.target as HTMLElement).getAttribute('data-provider')!;
      setDefault(name);
    });
  });
  
  document.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const name = (e.target as HTMLElement).getAttribute('data-provider')!;
      removeProvider(name);
    });
  });
}

function openModal() {
  addProviderModal.classList.add('active');
  if (!editingProvider) {
    clearForm();
  }
  updateFormFields();
}

function closeModal() {
  addProviderModal.classList.remove('active');
  editingProvider = null;
  clearForm();
}

function clearForm() {
  providerNameInput.value = '';
  apiKeyInput.value = '';
  baseUrlInput.value = '';
  modelInput.value = '';
  providerTypeSelect.value = 'apikey';
}

function updateFormFields() {
  const type = providerTypeSelect.value;
  
  if (type === 'free') {
    apiKeyGroup.style.display = 'none';
    baseUrlGroup.style.display = 'none';
    modelGroup.style.display = 'none';
  } else if (type === 'apikey') {
    apiKeyGroup.style.display = 'block';
    baseUrlGroup.style.display = 'block';
    modelGroup.style.display = 'block';
  } else if (type === 'custom') {
    apiKeyGroup.style.display = 'block';
    baseUrlGroup.style.display = 'block';
    modelGroup.style.display = 'block';
  }
  
  updateGeminiModelDropdown();
}

function updateGeminiModelDropdown() {
  const isGemini = baseUrlInput.value.includes('generativelanguage.googleapis.com');
  
  if (isGemini) {
    geminiModelSelect.style.display = 'block';
    modelHelpText.textContent = 'Select a Gemini model from the dropdown or enter a custom model name';
    
    // Set default if empty
    if (!modelInput.value) {
      modelInput.value = 'gemini-1.5-flash';
      geminiModelSelect.value = 'gemini-1.5-flash';
    } else if (geminiModelSelect.querySelector(`option[value="${modelInput.value}"]`)) {
      geminiModelSelect.value = modelInput.value;
    }
  } else {
    geminiModelSelect.style.display = 'none';
    modelHelpText.textContent = 'Model identifier for the API';
  }
}

function editProvider(name: string) {
  const provider = config.providers.find(p => p.name === name);
  if (!provider) return;
  
  editingProvider = name;
  
  providerNameInput.value = provider.name;
  providerTypeSelect.value = provider.type;
  apiKeyInput.value = provider.apiKey || '';
  baseUrlInput.value = provider.baseUrl || '';
  modelInput.value = provider.model || '';
  
  updateFormFields();
  openModal();
}

async function saveProvider() {
  const name = providerNameInput.value.trim();
  const type = providerTypeSelect.value as 'free' | 'apikey' | 'custom';
  const apiKey = apiKeyInput.value.trim();
  const baseUrl = baseUrlInput.value.trim();
  const model = modelInput.value.trim();

  if (!name) {
    showStatus('Please enter a provider name', 'error');
    return;
  }

  if (type === 'apikey' && (!apiKey || !baseUrl)) {
    showStatus('API key and base URL are required', 'error');
    return;
  }

  const provider: LLMProvider = {
    name,
    type,
    ...(apiKey && { apiKey }),
    ...(baseUrl && { baseUrl }),
    ...(model && { model })
  };

  if (editingProvider) {
    // Update existing provider
    const index = config.providers.findIndex(p => p.name === editingProvider);
    if (index !== -1) {
      config.providers[index] = provider;
      
      // Update default provider name if it was renamed
      if (config.defaultProvider === editingProvider && name !== editingProvider) {
        config.defaultProvider = name;
      }
    }
    showStatus('Provider updated successfully', 'success');
  } else {
    // Add new provider
    config.providers.push(provider);
    
    // Set as default if it's the first provider
    if (config.providers.length === 1) {
      config.defaultProvider = name;
    }
    showStatus('Provider added successfully', 'success');
  }

  await chrome.storage.local.set({ [STORAGE_KEY]: config });
  
  closeModal();
  renderProviders();
}

async function removeProvider(name: string) {
  if (!confirm(`Remove provider "${name}"?`)) return;

  config.providers = config.providers.filter(p => p.name !== name);
  
  if (config.defaultProvider === name) {
    config.defaultProvider = config.providers[0]?.name;
  }

  await chrome.storage.local.set({ [STORAGE_KEY]: config });
  
  showStatus('Provider removed', 'success');
  renderProviders();
}

async function setDefault(name: string) {
  config.defaultProvider = name;
  await chrome.storage.local.set({ [STORAGE_KEY]: config });
  
  showStatus(`"${name}" set as default provider`, 'success');
  renderProviders();
}

function showStatus(message: string, type: 'success' | 'error') {
  statusMessage.innerHTML = `<div class="status-message status-${type}">${message}</div>`;
  setTimeout(() => {
    statusMessage.innerHTML = '';
  }, 3000);
}

// Quick setup buttons
document.querySelectorAll('[onclick^="quickSetup"]').forEach(btn => {
  const provider = btn.getAttribute('onclick')?.match(/quickSetup\('(.+?)'\)/)?.[1];
  if (provider) {
    btn.removeAttribute('onclick');
    btn.addEventListener('click', () => quickSetup(provider));
  }
});

function quickSetup(provider: string) {
  const presets: Record<string, { name: string; baseUrl: string; model: string }> = {
    openai: {
      name: 'OpenAI',
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-3.5-turbo'
    },
    anthropic: {
      name: 'Anthropic',
      baseUrl: 'https://api.anthropic.com/v1',
      model: 'claude-3-haiku-20240307'
    },
    groq: {
      name: 'Groq',
      baseUrl: 'https://api.groq.com/openai/v1',
      model: 'llama-3.1-8b-instant'
    },
    openrouter: {
      name: 'OpenRouter',
      baseUrl: 'https://openrouter.ai/api/v1',
      model: 'meta-llama/llama-3.1-8b-instruct:free'
    },
    gemini: {
      name: 'Google Gemini',
      baseUrl: 'https://generativelanguage.googleapis.com',
      model: 'gemini-1.5-flash'
    }
  };

  const preset = presets[provider];
  if (preset) {
    editingProvider = null;
    providerNameInput.value = preset.name;
    baseUrlInput.value = preset.baseUrl;
    modelInput.value = preset.model;
    providerTypeSelect.value = 'apikey';
    updateFormFields();
    openModal();
  }
}
