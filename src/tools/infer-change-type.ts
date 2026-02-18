import { ElementContext, Change } from '../types';

export function inferChangeType(
  userIntent: string,
  elementContext: ElementContext
): Change[] {
  const intent = userIntent.toLowerCase();
  const changes: Change[] = [];

  // Color changes - be very specific
  if (intent.match(/\b(color|colour)\b/) && !intent.includes('background')) {
    const color = extractColorFromIntent(intent);
    changes.push({
      type: 'style',
      property: 'color',
      value: color
    });
  }

  // Background color changes
  if (intent.match(/\b(background|bg)\b/)) {
    const color = extractColorFromIntent(intent);
    changes.push({
      type: 'style',
      property: 'background-color',
      value: color
    });
  }

  // Size changes - be specific about what to increase/decrease
  if (intent.match(/\b(bigger|larger|increase|grow)\b/) && intent.match(/\b(text|font|size)\b/)) {
    changes.push({
      type: 'style',
      property: 'font-size',
      value: 'increase'
    });
  }

  if (intent.match(/\b(smaller|decrease|reduce|shrink)\b/) && intent.match(/\b(text|font|size)\b/)) {
    changes.push({
      type: 'style',
      property: 'font-size',
      value: 'decrease'
    });
  }

  // Padding and spacing
  if (intent.match(/\b(padding|space|spacing)\b/)) {
    const value = extractNumericValue(intent) || 'adjust based on context';
    changes.push({
      type: 'style',
      property: 'padding',
      value: value
    });
  }

  if (intent.match(/\b(margin)\b/)) {
    const value = extractNumericValue(intent) || 'adjust based on context';
    changes.push({
      type: 'style',
      property: 'margin',
      value: value
    });
  }

  // Border and rounded corners
  if (intent.match(/\b(round|rounded|corner|border-radius)\b/)) {
    const value = extractNumericValue(intent) || '8px';
    changes.push({
      type: 'style',
      property: 'border-radius',
      value: value
    });
  }

  if (intent.match(/\b(border)\b/) && !intent.includes('radius')) {
    changes.push({
      type: 'style',
      property: 'border',
      value: extractBorderValue(intent)
    });
  }

  // Width and height
  if (intent.match(/\b(width|wide|wider|narrow)\b/)) {
    const value = extractNumericValue(intent) || 'adjust as needed';
    changes.push({
      type: 'style',
      property: 'width',
      value: value
    });
  }

  if (intent.match(/\b(height|tall|taller|shorter)\b/)) {
    const value = extractNumericValue(intent) || 'adjust as needed';
    changes.push({
      type: 'style',
      property: 'height',
      value: value
    });
  }

  // Font weight and style
  if (intent.match(/\b(bold|bolder|weight)\b/)) {
    changes.push({
      type: 'style',
      property: 'font-weight',
      value: intent.includes('remove') || intent.includes('normal') ? 'normal' : 'bold'
    });
  }

  if (intent.match(/\b(italic|italicize)\b/)) {
    changes.push({
      type: 'style',
      property: 'font-style',
      value: 'italic'
    });
  }

  // Opacity and visibility
  if (intent.match(/\b(transparent|opacity|fade)\b/)) {
    const value = extractNumericValue(intent) || '0.5';
    changes.push({
      type: 'style',
      property: 'opacity',
      value: value
    });
  }

  // Shadow effects
  if (intent.match(/\b(shadow|drop-shadow)\b/)) {
    changes.push({
      type: 'style',
      property: 'box-shadow',
      value: '0 4px 6px rgba(0, 0, 0, 0.1)'
    });
  }

  // Text alignment
  if (intent.match(/\b(align|alignment)\b/)) {
    let alignment = 'left';
    if (intent.includes('center')) alignment = 'center';
    else if (intent.includes('right')) alignment = 'right';
    else if (intent.includes('justify')) alignment = 'justify';
    
    changes.push({
      type: 'style',
      property: 'text-align',
      value: alignment
    });
  }

  // Content changes
  if (intent.match(/\b(text|content|wording|words|say)\b/) && 
      intent.match(/\b(change|update|modify|replace)\b/)) {
    changes.push({
      type: 'content',
      property: 'textContent',
      value: 'update text content'
    });
  }

  // Link changes
  if (intent.match(/\b(link|href|url)\b/)) {
    changes.push({
      type: 'attribute',
      property: 'href',
      value: 'update link destination'
    });
  }

  // Accessibility
  if (intent.match(/\b(accessible|accessibility|aria|screen reader)\b/)) {
    changes.push({
      type: 'attribute',
      property: 'aria-label',
      value: 'add descriptive label'
    });
  }

  // Structure changes
  if (intent.match(/\b(remove|delete|hide)\b/)) {
    changes.push({
      type: 'structure',
      property: 'visibility',
      value: 'remove or hide element'
    });
  }

  if (intent.match(/\b(add|insert|create)\b/) && !changes.length) {
    changes.push({
      type: 'structure',
      property: 'element',
      value: 'add new element'
    });
  }

  // Display and layout
  if (intent.match(/\b(flex|flexbox|grid)\b/)) {
    const display = intent.includes('grid') ? 'grid' : 'flex';
    changes.push({
      type: 'style',
      property: 'display',
      value: display
    });
  }

  // Position
  if (intent.match(/\b(position|absolute|relative|fixed|sticky)\b/)) {
    let position = 'relative';
    if (intent.includes('absolute')) position = 'absolute';
    else if (intent.includes('fixed')) position = 'fixed';
    else if (intent.includes('sticky')) position = 'sticky';
    
    changes.push({
      type: 'style',
      property: 'position',
      value: position
    });
  }

  // If no specific changes detected, create a general change
  if (changes.length === 0) {
    changes.push({
      type: 'style',
      property: 'general',
      value: userIntent
    });
  }

  return changes;
}

function extractColorFromIntent(intent: string): string {
  // Named colors
  const colorMatch = intent.match(/\b(red|blue|green|yellow|black|white|gray|grey|purple|orange|pink|brown|cyan|magenta|lime|navy|teal|olive|maroon|aqua|silver|gold)\b/i);
  if (colorMatch) return colorMatch[1].toLowerCase();

  // Hex colors
  const hexMatch = intent.match(/#[0-9a-f]{3,6}/i);
  if (hexMatch) return hexMatch[0];

  // RGB/RGBA
  const rgbMatch = intent.match(/rgba?\([^)]+\)/i);
  if (rgbMatch) return rgbMatch[0];

  // Specific shades
  if (intent.includes('dark')) return 'darker shade';
  if (intent.includes('light')) return 'lighter shade';
  if (intent.includes('bright')) return 'brighter color';

  return 'specified color';
}

function extractNumericValue(intent: string): string | null {
  // Look for numbers with units
  const match = intent.match(/(\d+)\s*(px|em|rem|%|vh|vw)?/);
  if (match) {
    const value = match[1];
    const unit = match[2] || 'px';
    return `${value}${unit}`;
  }

  // Look for descriptive amounts
  if (intent.includes('more')) return 'increase by 20%';
  if (intent.includes('less')) return 'decrease by 20%';
  if (intent.includes('double')) return 'double current value';
  if (intent.includes('half')) return 'half current value';

  return null;
}

function extractBorderValue(intent: string): string {
  const color = extractColorFromIntent(intent);
  const width = extractNumericValue(intent) || '1px';
  
  if (intent.includes('solid')) return `${width} solid ${color}`;
  if (intent.includes('dashed')) return `${width} dashed ${color}`;
  if (intent.includes('dotted')) return `${width} dotted ${color}`;
  
  return `${width} solid ${color}`;
}
