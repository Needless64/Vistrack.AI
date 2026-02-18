# Visual Refactor Assistant

A Chrome Extension (Manifest V3) that provides a transparent visual overlay on any webpage, allowing users to select UI components and generate precise, editor-ready refactor prompts using a tools-based API pipeline with pluggable LLM providers.

## Architecture

### Three Decoupled Planes

1. **Overlay Interaction Plane** (`src/content.ts`)
   - Transparent full-viewport overlay
   - Hover highlights with bounding boxes
   - Click-to-select elements
   - Floating micro-toolbar (no sidebars)
   - States: Passive → Inspect Mode → Selection Locked

2. **Semantic Extraction Plane** (`src/tools/analyze-element.ts`)
   - Stable selector heuristic chain
   - DOM path extraction
   - Computed CSS styles
   - Accessibility attributes
   - Returns structured JSON context

3. **Tools-Based API Pipeline** (`src/background.ts`)
   - Tool 1: `analyze_element` - Extract structured context
   - Tool 2: `infer_change_type` - Rule-based change inference
   - Tool 3: `generate_edit_prompt` - Deterministic prompt builder
   - Tool 4: `refine_prompt_with_model` - Optional LLM enhancement

## Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Build the extension:
   ```bash
   npm run build
   ```

3. Load in Chrome:
   - Open `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the project directory

## Usage

1. Click the extension icon to activate overlay mode
2. Hover over elements to highlight them
3. Click to select an element
4. Describe what you want to change in the toolbar
5. Click "Generate Prompt"
6. Copy the generated refactor prompt
7. Paste into your AI code editor (Cursor, Copilot, etc.)

## LLM Provider Configuration

The extension supports pluggable LLM providers:

- **Free hosted models** - Proxy endpoint (to be configured)
- **API-key providers** - OpenAI, Anthropic, Groq, OpenRouter
- **Custom endpoints** - User-specified base URL + model

Providers are stored securely in `chrome.storage.local`.

## Project Structure

```
├── manifest.json           # Chrome extension manifest
├── src/
│   ├── types.ts           # TypeScript interfaces
│   ├── content.ts         # Overlay interaction controller
│   ├── background.ts      # Service worker & orchestration
│   ├── tools/
│   │   ├── analyze-element.ts      # Tool 1: Element analysis
│   │   ├── infer-change-type.ts    # Tool 2: Change inference
│   │   └── generate-prompt.ts      # Tool 3: Prompt generation
│   └── providers/
│       └── provider-manager.ts     # Tool 4: LLM integration
├── overlay.css            # Overlay UI styles
└── package.json
```

## Key Features

- No sidebars or separate windows
- Transparent overlay with pointer-events management
- Deterministic prompt generation (works without LLM)
- Pluggable LLM provider system
- Secure local storage for API keys
- Structured semantic context extraction
- Copy-to-clipboard functionality

## Future Enhancements

- OCR diffing for visual comparison
- Layout shift detection
- Direct editor integrations
- Provider management UI
- Prompt history
- Custom prompt templates
