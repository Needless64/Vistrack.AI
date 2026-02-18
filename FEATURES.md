# Enhanced Features

## Visual Enhancements

### Eye-Catching Selection
- **Pulsing blue border** with glow effect when hovering
- **Animated highlight** that draws attention to selected elements
- **Smooth transitions** for better visual feedback

### Change Tracking
- **Green flash animation** highlights elements after changes are applied
- **Automatic scroll** to changed elements for easy tracking
- **Before/After screenshots** capture visual differences

## Iterative Refinement

### How It Works

1. **Initial Selection**
   - Select any element (e.g., a pink button)
   - Describe change: "change color to red"
   - Get generated prompt

2. **Apply Changes**
   - Copy prompt to your code editor
   - Make the changes in your code
   - Reload the page

3. **Automatic Detection**
   - Extension detects the changed element
   - Shows green highlight animation
   - Offers comparison view

4. **Further Refinement**
   - In the prompt modal, see "Need further changes?" section
   - Type additional modifications: "make it darker" or "add rounded corners"
   - Click "Refine Prompt"
   - Get updated prompt with full context

### Context Preservation

The extension maintains:
- **Change history** - All previous modifications
- **Element context** - Original element state
- **Page context** - Full page screenshot for visual reference
- **Cumulative intent** - Builds on previous changes

### Example Flow

```
User: "change background to blue"
→ Prompt generated with current state

User applies changes, reloads

Extension: *highlights changed element in green*

User: "make it lighter"
→ Prompt includes:
  - Previous change: "change background to blue"
  - Current request: "make it lighter"
  - Full element context
  - Page visual reference

User: "add padding"
→ Prompt includes all previous context
```

## Before/After Comparison

### Features
- **Side-by-side view** of element before and after
- **Screenshot capture** of selected element
- **Visual diff** to verify changes
- **Comparison modal** accessible anytime

### Usage
1. After generating a prompt, click "Show Comparison"
2. See before state (captured at selection)
3. After applying changes and reloading, see actual after state
4. Compare visually to ensure accuracy

## Page Context

### Full Page Awareness
- Captures viewport screenshot for context
- Helps LLM understand surrounding elements
- Ensures changes don't break layout
- Maintains responsive design considerations

### Context in Prompts
Generated prompts include:
- Target element details
- Surrounding layout context
- Page-wide visual reference
- Constraints to preserve other elements

## Settings & Configuration

### API Provider Setup
- Quick setup buttons for popular providers
- Secure local storage of API keys
- Multiple provider support
- Default provider selection

### Supported Providers
- OpenAI (GPT-3.5, GPT-4)
- Anthropic (Claude)
- Groq (Llama models)
- OpenRouter (various models)
- Custom endpoints

## Tips for Best Results

1. **Be Specific**: "change background to #FF5733" vs "make it red"
2. **Iterative Changes**: Make one change at a time for precision
3. **Use Refinement**: Build on previous changes instead of starting over
4. **Check Comparison**: Verify changes match expectations
5. **Context Matters**: Extension considers full page layout

## Keyboard Shortcuts (Coming Soon)
- `Ctrl+Shift+E` - Activate overlay
- `Esc` - Cancel selection
- `Ctrl+Enter` - Generate prompt
- `Ctrl+R` - Refine last prompt
