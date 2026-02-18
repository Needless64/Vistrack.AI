// Simple build script to bundle files
const fs = require('fs');
const path = require('path');

// Read all source files
const types = fs.readFileSync('dist/types.js', 'utf8');
const analyzeElement = fs.readFileSync('dist/tools/analyze-element.js', 'utf8');
const inferChangeType = fs.readFileSync('dist/tools/infer-change-type.js', 'utf8');
const generatePrompt = fs.readFileSync('dist/tools/generate-prompt.js', 'utf8');
const providerManager = fs.readFileSync('dist/providers/provider-manager.js', 'utf8');
const screenshot = fs.readFileSync('dist/utils/screenshot.js', 'utf8');
const background = fs.readFileSync('dist/background.js', 'utf8');
const content = fs.readFileSync('dist/content.js', 'utf8');
const options = fs.readFileSync('dist/options.js', 'utf8');

// Remove import/export statements and bundle
function stripImportsExports(code) {
  return code
    .replace(/^import\s+.*?from\s+['"].*?['"];?\s*$/gm, '')
    .replace(/^import\s+\{[^}]+\}\s+from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^export\s+\{\};?\s*$/gm, '') // Remove empty exports
    .replace(/^export\s+/gm, '');
}

// Bundle background.js
const backgroundBundle = `
${stripImportsExports(types)}
${stripImportsExports(analyzeElement)}
${stripImportsExports(inferChangeType)}
${stripImportsExports(generatePrompt)}
${stripImportsExports(providerManager)}
${stripImportsExports(background)}
`;

// Bundle content.js
const contentBundle = `
${stripImportsExports(types)}
${stripImportsExports(analyzeElement)}
${stripImportsExports(screenshot)}
${stripImportsExports(content)}
`;

// Bundle options.js
const optionsBundle = `
${stripImportsExports(types)}
${stripImportsExports(options)}
`;

// Write bundled files (skip content.js - it's manually maintained)
fs.writeFileSync('dist/background.js', backgroundBundle);
// fs.writeFileSync('dist/content.js', contentBundle); // SKIP - manually maintained
fs.writeFileSync('dist/options.js', optionsBundle);

// Copy HTML and CSS files
fs.copyFileSync('src/options.html', 'dist/options.html');
fs.copyFileSync('overlay.css', 'dist/overlay.css');

console.log('✓ Bundled background.js, content.js, and options.js');
console.log('✓ Copied options.html and overlay.css');
