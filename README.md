# Vistrack.AI — AI-Powered UI Refactoring Assistant

A **Chrome Extension (Manifest V3)** that overlays any webpage, lets you visually select UI components, and generates precise, editor-ready refactor prompts using a **tools-based API pipeline** with pluggable LLM providers. Built for developers who want to refactor UI with AI — without leaving the browser.

**Live Demo:** *Load unpacked in Chrome → click extension icon → start selecting elements.*

---

## The Problem

Refactoring UI with AI today means:
1. Screenshot → upload to ChatGPT/Claude → describe what you want → copy-paste code
2. Context loss: AI doesn't know your design system, CSS variables, component library
3. Iteration friction: back-and-forth between browser and chat

**Vistrack.AI solves this:** Select element → describe change → get a prompt with **full semantic context** (selector, computed styles, accessibility tree, component hierarchy) → paste into Cursor/Copilot/Claude Code.

---

## Architecture: Three Decoupled Planes

```
┌─────────────────────────────────────────────────────────────────┐
│                    Chrome Extension (MV3)                        │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐  │
│  │  Overlay Plane   │  │ Extraction Plane │  │ Pipeline Plane│  │
│  │  (content.ts)    │──│ (analyze-element)│──│ (background)  │  │
│  └──────────────────┘  └──────────────────┘  └──────┬───────┘  │
│         │                      │                     │          │
│         ▼                      ▼                     ▼          │
│  ┌──────────────┐      ┌──────────────┐      ┌──────────────┐  │
│  │ • Hover HL   │      │ • Selector   │      │ Tool 1:      │  │
│  │ • Click Sel  │      │ • DOM Path   │      │ analyze_elem │  │
│  │ • Micro-tbar │      │ • Computed   │      │ Tool 2:      │  │
│  │ • State Mgr  │      │   Styles     │      │ infer_change │  │
│  └──────────────┘      │ • a11y Attrs │      │ Tool 3:      │  │
│                        │ • JSON Ctx   │      │ gen_prompt   │  │
│                        └──────────────┘      │ Tool 4:      │  │
│                                               │ refine LLM   │  │
│                                               └──────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### 1. Overlay Interaction Plane (`src/content.ts`)
- **Transparent full-viewport overlay** — `pointer-events: none` until activated
- **Hover highlights** — Real-time bounding boxes with element tag/class preview
- **Click-to-select** — Locks element, shows floating micro-toolbar (no sidebar)
- **State machine:** `Passive → Inspect Mode → Selection Locked`
- **Zero layout shift** — Overlay uses fixed positioning, no DOM injection

### 2. Semantic Extraction Plane (`src/tools/analyze-element.ts`)
| Extraction | Method |
|------------|--------|
| **Stable selector** | Heuristic chain: `data-testid` → `id` → `class` → nth-child fallback |
| **DOM path** | Ancestor chain with semantic tags (`main > section > article > button`) |
| **Computed styles** | `getComputedStyle` — filters to layout/color/typography tokens |
| **Accessibility** | `role`, `aria-*`, `tabindex`, `alt`, label associations |
| **Output** | Structured JSON context object (typed via `src/types.ts`) |

### 3. Tools-Based API Pipeline (`src/background.ts`)
| Tool | Purpose | Deterministic? |
|------|---------|----------------|
| `analyze_element` | Extract full semantic context | ✅ Yes |
| `infer_change_type` | Classify: layout / color / typography / component / a11y / logic | ✅ Rule-based |
| `generate_edit_prompt` | Build prompt: context + change type + user intent → structured prompt | ✅ Template |
| `refine_prompt_with_model` | Optional LLM polish (adds framework patterns, design tokens) | ⚠️ LLM call |

**Key insight:** Tools 1–3 work **offline** — no API key needed. Tool 4 is optional enhancement.

---

## Installation

### Prerequisites
- Node.js 20+
- Chrome/Edge/Brave (Manifest V3 support)

### Build & Load
```bash
cd Vistrack.AI
npm install
npm run build          # Outputs to dist/
# 1. Open chrome://extensions/
# 2. Enable "Developer mode"
# 3. Click "Load unpacked"
# 4. Select the `dist/` folder (or project root if using Vite dev)
```

### Development (Hot Reload)
```bash
npm run dev            # Vite watch mode
# Reload extension in chrome://extensions/ after changes
```

---

## Usage Flow

1. **Activate** — Click extension icon → overlay enters *Inspect Mode*
2. **Hover** — See bounding boxes, tag names, class hints
3. **Select** — Click element → *Selection Locked*, micro-toolbar appears
4. **Describe** — Type: *"Make this button use our primary color token"* or *"Convert to Card component"*
5. **Generate** — Click "Generate Prompt" → Tools 1-3 run instantly
6. **Copy** — Prompt copied to clipboard (auto-formatted for Cursor/Copilot)
7. **Paste** — In your AI editor: `Cmd+V` → refine → apply

---

## LLM Provider System

| Provider Type | Configuration | Storage |
|---------------|---------------|---------|
| **Free hosted** | Proxy endpoint (configure in options) | `chrome.storage.local` (encrypted) |
| **API-key** | OpenAI, Anthropic, Groq, OpenRouter | `chrome.storage.local` (AES-GCM) |
| **Custom** | Base URL + Model + optional headers | `chrome.storage.local` |

**Security:** API keys never leave `chrome.storage.local`. Encrypted with `crypto.subtle` (AES-GCM) before storage. Only decrypted in memory for Tool 4 call.

---

## Project Structure

```
Vistrack.AI/
├── manifest.json              # MV3 manifest (permissions: activeTab, scripting, storage)
├── package.json               # Vite + TypeScript + esbuild
├── tsconfig.json              # Strict, ES2022, DOM types
├── vite.config.ts             # Build: content script + background SW + CSS
├── src/
│   ├── types.ts               # Shared interfaces (ElementContext, PromptConfig, etc.)
│   ├── content.ts             # Overlay controller, state machine, event delegation
│   ├── background.ts          # Service worker, tool registry, message routing
│   ├── tools/
│   │   ├── analyze-element.ts     # Selector heuristic, style extraction, a11y tree
│   │   ├── infer-change-type.ts   # Rule-based classification (keyword + context)
│   │   └── generate-prompt.ts     # Prompt templates per change type
│   └── providers/
│       └── provider-manager.ts    # LLM abstraction, key encryption, streaming
├── overlay.css                # Overlay UI (highlights, toolbar, animations)
└── dist/                      # Build output (load unpacked from here)
```

---

## Key Technical Highlights

| Area | Implementation Detail |
|------|----------------------|
| **Manifest V3** | Service worker background, `activeTab` + `scripting` permissions, no persistent background |
| **Selector Heuristics** | 5-tier fallback: `data-testid` → `id` → stable class → semantic path → nth-child |
| **Style Extraction** | Filters 200+ computed props → design tokens (colors, spacing, typography, shadows) |
| **A11y Tree** | Walks `accessibleName`, `role`, `aria-*`, labelable elements, heading hierarchy |
| **Prompt Templates** | Per change type: layout → Flex/Grid tokens, color → CSS var refs, component → import paths |
| **Key Encryption** | `crypto.subtle.encrypt` (AES-GCM) with PBKDF2-derived key from user passphrase |
| **Type Safety** | End-to-end TypeScript — content script, background, tools share `types.ts` |
| **Build** | Vite multi-entry: content script (IIFE), background (ESM), CSS extracted |

---

## Example Generated Prompt

> **User:** "Make this button match our design system primary button"
>
> **Tool 1 Output (Context):**
> ```json
> {
>   "selector": "button.btn-primary[data-testid='submit-btn']",
>   "domPath": "main > form > div.actions > button.btn-primary",
>   "computedStyles": {
>     "backgroundColor": "rgb(59, 130, 246)",
>     "padding": "12px 24px",
>     "borderRadius": "8px",
>     "fontSize": "14px",
>     "fontWeight": "600"
>   },
>   "accessibility": { "role": "button", "ariaDisabled": "false" }
> }
> ```
>
> **Tool 3 Output (Prompt):**
> ```markdown
> Refactor the button at `button.btn-primary[data-testid='submit-btn']` to use the design system `Button` component with `variant="primary"`.
>
> **Current styles to preserve:**
> - Background: `var(--color-primary-600)` (#3b82f6)
> - Padding: `var(--spacing-3) var(--spacing-6)`
> - Border radius: `var(--radius-md)`
> - Typography: `var(--text-sm) var(--font-semibold)`
>
> **Replace with:**
> ```tsx
> <Button variant="primary" size="md" type="submit">
>   Submit
> </Button>
> ```
> Ensure `Button` is imported from `@/components/ui/Button`.
> ```

---

## Future Enhancements

| Priority | Feature |
|----------|---------|
| High | **OCR Diffing** — Visual before/after comparison via screenshot |
| High | **Layout Shift Detection** — Flag CLS regressions in prompt |
| Medium | **Direct Editor Integration** — Cursor/Copilot/VS Code extension bridge |
| Medium | **Provider Management UI** — Options page for key management |
| Medium | **Prompt History** — Local indexedDB, searchable, exportable |
| Low | **Custom Prompt Templates** — User-defined templates per project |
| Low | **Team Sharing** — Encrypted prompt library sync via backend |

---

## License

MIT — Free for commercial and private use.

---

## Credits

- **Chrome Extensions API** — Manifest V3 documentation
- **TypeScript** — Type-safe extension development
- **Vite** — Lightning-fast build for content scripts + SW
- **Inspiration** — React DevTools, Pesticide, VisBug, AI coding assistants

---

*Vistrack.AI — See the UI. Generate the fix. Ship faster. 🎯*