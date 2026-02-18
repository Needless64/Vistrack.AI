import { ElementContext, Change, EditPrompt } from '../types';

export function generateEditPrompt(
  elementContext: ElementContext,
  inferredChanges: Change[]
): EditPrompt {
  const modifications: string[] = [];
  const constraints: string[] = [
    'Do not modify any other elements on the page',
    'Preserve all existing functionality and event handlers',
    'Maintain responsive design and mobile compatibility',
    'Keep accessibility attributes intact',
    'Ensure the change works across all modern browsers'
  ];

  // Build comprehensive current state description
  const currentState = buildDetailedStateDescription(elementContext);

  // Build precise modification instructions
  for (const change of inferredChanges) {
    modifications.push(buildDetailedModificationInstruction(change, elementContext));
  }

  return {
    targetSelector: elementContext.selector,
    currentState,
    requestedModifications: modifications,
    constraints
  };
}

function buildDetailedStateDescription(context: ElementContext): string {
  const parts: string[] = [];

  // Element identification
  parts.push(`ELEMENT TYPE: <${context.tag}> element`);
  parts.push(`LOCATION: ${context.domPath}`);
  parts.push(`SELECTOR: ${context.selector}`);
  
  // Content
  if (context.textContent) {
    parts.push(`\nCURRENT TEXT CONTENT: "${context.textContent}"`);
  }

  // Role and accessibility
  if (context.role) {
    parts.push(`SEMANTIC ROLE: ${context.role}`);
  }
  if (context.ariaLabel) {
    parts.push(`ARIA LABEL: ${context.ariaLabel}`);
  }

  // Detailed styling
  parts.push('\nCURRENT STYLES:');
  const styles: string[] = [];
  
  if (context.computedStyles.color) {
    styles.push(`  • Text Color: ${context.computedStyles.color}`);
  }
  if (context.computedStyles.backgroundColor) {
    styles.push(`  • Background Color: ${context.computedStyles.backgroundColor}`);
  }
  if (context.computedStyles.fontSize) {
    styles.push(`  • Font Size: ${context.computedStyles.fontSize}`);
  }
  if (context.computedStyles.padding) {
    styles.push(`  • Padding: ${context.computedStyles.padding}`);
  }
  if (context.computedStyles.margin) {
    styles.push(`  • Margin: ${context.computedStyles.margin}`);
  }
  if (context.computedStyles.borderRadius) {
    styles.push(`  • Border Radius: ${context.computedStyles.borderRadius}`);
  }

  if (styles.length > 0) {
    parts.push(styles.join('\n'));
  }

  // Position and size
  parts.push(`\nDIMENSIONS:`);
  parts.push(`  • Width: ${Math.round(context.boundingBox.width)}px`);
  parts.push(`  • Height: ${Math.round(context.boundingBox.height)}px`);
  parts.push(`  • Position: ${Math.round(context.boundingBox.x)}px from left, ${Math.round(context.boundingBox.y)}px from top`);

  return parts.join('\n');
}

function buildDetailedModificationInstruction(change: Change, context: ElementContext): string {
  const instructions: string[] = [];

  switch (change.type) {
    case 'style':
      instructions.push(buildStyleChangeInstruction(change, context));
      break;
    
    case 'content':
      instructions.push(buildContentChangeInstruction(change, context));
      break;
    
    case 'attribute':
      instructions.push(buildAttributeChangeInstruction(change, context));
      break;
    
    case 'structure':
      instructions.push(buildStructureChangeInstruction(change, context));
      break;
    
    default:
      instructions.push(`Apply the following change: ${change.value}`);
  }

  return instructions.join('\n');
}

function buildStyleChangeInstruction(change: Change, context: ElementContext): string {
  const parts: string[] = [];
  
  switch (change.property) {
    case 'color':
      parts.push(`CHANGE TEXT COLOR:`);
      parts.push(`  1. Locate the element using selector: ${context.selector}`);
      parts.push(`  2. Current color is: ${context.computedStyles.color || 'not set'}`);
      parts.push(`  3. Change the CSS 'color' property to: ${change.value}`);
      parts.push(`  4. Apply this in your stylesheet or inline style`);
      parts.push(`  5. Example: .your-class { color: ${change.value}; }`);
      break;

    case 'background-color':
      parts.push(`CHANGE BACKGROUND COLOR:`);
      parts.push(`  1. Locate the element using selector: ${context.selector}`);
      parts.push(`  2. Current background is: ${context.computedStyles.backgroundColor || 'transparent'}`);
      parts.push(`  3. Change the CSS 'background-color' property to: ${change.value}`);
      parts.push(`  4. Ensure sufficient contrast with text color for readability`);
      parts.push(`  5. Example: .your-class { background-color: ${change.value}; }`);
      break;

    case 'font-size':
      const currentSize = context.computedStyles.fontSize || '16px';
      const currentValue = parseInt(currentSize);
      let newSize = currentSize;
      
      if (change.value === 'increase') {
        newSize = `${Math.round(currentValue * 1.2)}px`;
      } else if (change.value === 'decrease') {
        newSize = `${Math.round(currentValue * 0.8)}px`;
      }
      
      parts.push(`CHANGE FONT SIZE:`);
      parts.push(`  1. Locate the element using selector: ${context.selector}`);
      parts.push(`  2. Current font size is: ${currentSize}`);
      parts.push(`  3. ${change.value === 'increase' ? 'Increase' : 'Decrease'} to: ${newSize}`);
      parts.push(`  4. Update the CSS 'font-size' property`);
      parts.push(`  5. Example: .your-class { font-size: ${newSize}; }`);
      break;

    case 'padding':
      parts.push(`ADJUST PADDING:`);
      parts.push(`  1. Locate the element using selector: ${context.selector}`);
      parts.push(`  2. Current padding is: ${context.computedStyles.padding || '0'}`);
      parts.push(`  3. Modify the CSS 'padding' property as needed`);
      parts.push(`  4. Consider: padding: 16px; or padding: 12px 24px;`);
      parts.push(`  5. Test that content doesn't overflow`);
      break;

    case 'border-radius':
      parts.push(`ADJUST BORDER RADIUS (ROUNDED CORNERS):`);
      parts.push(`  1. Locate the element using selector: ${context.selector}`);
      parts.push(`  2. Current border-radius is: ${context.computedStyles.borderRadius || '0'}`);
      parts.push(`  3. Add or modify the CSS 'border-radius' property`);
      parts.push(`  4. Suggested values: 4px (subtle), 8px (moderate), 16px (rounded), 50% (circular)`);
      parts.push(`  5. Example: .your-class { border-radius: 8px; }`);
      break;

    default:
      parts.push(`MODIFY ${change.property.toUpperCase()}:`);
      parts.push(`  1. Locate the element using selector: ${context.selector}`);
      parts.push(`  2. Update the CSS '${change.property}' property`);
      parts.push(`  3. Set the value to: ${change.value}`);
  }

  return parts.join('\n');
}

function buildContentChangeInstruction(change: Change, context: ElementContext): string {
  return `MODIFY TEXT CONTENT:
  1. Locate the element using selector: ${context.selector}
  2. Current text is: "${context.textContent}"
  3. Update the text content in your HTML or template file
  4. If using a framework (React, Vue, etc.), update the corresponding variable/prop
  5. Ensure the new text fits within the current layout
  6. Maintain any HTML tags or formatting within the element`;
}

function buildAttributeChangeInstruction(change: Change, context: ElementContext): string {
  const parts: string[] = [];
  
  if (change.property === 'href') {
    parts.push(`UPDATE LINK DESTINATION:`);
    parts.push(`  1. Locate the <a> element using selector: ${context.selector}`);
    parts.push(`  2. Modify the 'href' attribute to point to the new URL`);
    parts.push(`  3. Example: <a href="new-url">...</a>`);
    parts.push(`  4. Ensure the link is valid and accessible`);
  } else if (change.property === 'aria-label') {
    parts.push(`IMPROVE ACCESSIBILITY:`);
    parts.push(`  1. Locate the element using selector: ${context.selector}`);
    parts.push(`  2. Add or update the 'aria-label' attribute`);
    parts.push(`  3. Provide a clear, descriptive label for screen readers`);
    parts.push(`  4. Example: <button aria-label="Close dialog">X</button>`);
  } else {
    parts.push(`UPDATE ${change.property.toUpperCase()} ATTRIBUTE:`);
    parts.push(`  1. Locate the element using selector: ${context.selector}`);
    parts.push(`  2. Modify the '${change.property}' attribute`);
    parts.push(`  3. Set the value appropriately`);
  }

  return parts.join('\n');
}

function buildStructureChangeInstruction(change: Change, context: ElementContext): string {
  if (change.value.includes('remove') || change.value.includes('hide')) {
    return `REMOVE OR HIDE ELEMENT:
  1. Locate the element using selector: ${context.selector}
  2. Option A - Hide with CSS: Add 'display: none;' or 'visibility: hidden;'
  3. Option B - Remove from DOM: Delete the HTML element entirely
  4. If hiding, consider using 'display: none;' to remove from layout
  5. Ensure removing this element doesn't break page functionality`;
  } else {
    return `ADD OR MODIFY STRUCTURE:
  1. Locate the parent element near: ${context.selector}
  2. ${change.value}
  3. Ensure proper HTML structure and nesting
  4. Test that the addition doesn't break existing layout`;
  }
}

export function formatPromptForDisplay(prompt: EditPrompt): string {
  return `╔════════════════════════════════════════════════════════════════╗
║                    REFACTOR INSTRUCTION                        ║
╚════════════════════════════════════════════════════════════════╝

📍 TARGET ELEMENT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Selector: ${prompt.targetSelector}

📊 CURRENT STATE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${prompt.currentState}

✏️  REQUIRED MODIFICATIONS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${prompt.requestedModifications.map((m, i) => `\n${i + 1}. ${m}`).join('\n\n')}

⚠️  IMPORTANT CONSTRAINTS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${prompt.constraints.map((c, i) => `  ${i + 1}. ${c}`).join('\n')}

🔍 IMPLEMENTATION STEPS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  1. Open your code editor and locate the file containing this element
  2. Find the element using the selector: ${prompt.targetSelector}
  3. Apply the modifications listed above in order
  4. Save your changes and refresh the browser
  5. Verify the element looks correct and functions properly
  6. Test on different screen sizes if the site is responsive
  7. Check that no other elements were accidentally affected

💡 TIPS FOR SUCCESS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  • Use browser DevTools to test changes before editing files
  • Make one change at a time and test after each
  • Keep a backup of your original code
  • If using a CSS framework, check for conflicting styles
  • Clear browser cache if changes don't appear immediately

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Generated by Visual Refactor Assistant
`;
}
