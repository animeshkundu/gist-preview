import { marked } from 'marked';
import { getFileExtension, getLanguageFromExtension } from './gistApi';
import { inferContentType, InferredContentType } from './contentTypeInference';

marked.setOptions({
  gfm: true,
  breaks: true,
});

const COPY_BUTTON_STYLES = `
    .copy-code-button {
      flex: none;
      padding: 0.4375rem 0.625rem;
      border: 1px solid var(--copy-button-accent, #6366f1);
      border-radius: 0.375rem;
      background: rgba(15, 23, 42, 0.72);
      color: var(--copy-button-accent, #6366f1);
      font-family: 'Inter', system-ui, sans-serif;
      font-size: 0.75rem;
      font-weight: 600;
      line-height: 1;
      white-space: nowrap;
      cursor: pointer;
      transition: background 0.2s ease, color 0.2s ease;
    }

    .copy-code-button:hover,
    .copy-code-button:focus-visible {
      background: rgba(30, 41, 59, 0.95);
      color: #f8fafc;
      outline: none;
    }

    .copy-code-button:focus-visible {
      box-shadow: 0 0 0 2px var(--copy-button-accent, #6366f1);
    }

    .copy-code-button.copied {
      background: var(--copy-button-accent, #6366f1);
      color: #0f172a;
    }
`;

function buildCopyButton(payload: string): string {
  return `<button type="button" class="copy-code-button" aria-label="Copy code" data-copy-payload="${escapeHtml(payload)}">Copy</button>`;
}

function copyButtonRuntime(): string {
  return `<script>
    (() => {
      const copyTimers = new WeakMap();

      document.addEventListener('click', async (event) => {
        if (!(event.target instanceof Element)) return;

        const button = event.target.closest('.copy-code-button');
        if (!(button instanceof HTMLButtonElement)) return;

        const payload = button.getAttribute('data-copy-payload') || '';
        let copied = false;

        try {
          if (!navigator.clipboard) {
            throw new Error('Clipboard API unavailable');
          }
          await navigator.clipboard.writeText(payload);
          copied = true;
        } catch (clipboardError) {
          const textarea = document.createElement('textarea');
          textarea.value = payload;
          textarea.setAttribute('readonly', '');
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          textarea.style.pointerEvents = 'none';
          document.body.appendChild(textarea);

          try {
            textarea.select();
            textarea.setSelectionRange(0, textarea.value.length);
            copied = document.execCommand('copy');
          } catch (fallbackError) {
            console.error('Unable to copy code', clipboardError, fallbackError);
          } finally {
            textarea.remove();
          }
        }

        if (!copied) {
          console.error('Unable to copy code');
          return;
        }

        const existingTimer = copyTimers.get(button);
        if (existingTimer) window.clearTimeout(existingTimer);

        button.textContent = 'Copied';
        button.classList.add('copied');
        button.setAttribute('aria-label', 'Code copied');

        const timer = window.setTimeout(() => {
          button.textContent = 'Copy';
          button.classList.remove('copied');
          button.setAttribute('aria-label', 'Copy code');
          copyTimers.delete(button);
        }, 1600);

        copyTimers.set(button, timer);
      });
    })();
  </script>`;
}

export function renderMarkdownToHtml(content: string): string {
  const renderer = new marked.Renderer();
  renderer.code = ({ text, lang }) => {
    const language = lang?.match(/^\S+/)?.[0];
    const languageClass = language ? ` class="language-${escapeHtml(language)}"` : '';
    const displayText = `${text.replace(/\n$/, '')}\n`;

    return `<div class="code-block-wrapper"><pre><code${languageClass}>${escapeHtml(displayText)}</code></pre>${buildCopyButton(text)}</div>\n`;
  };

  const htmlContent = marked.parse(content, { async: false, renderer }) as string;
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    
    body {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      line-height: 1.7;
      color: #e2e8f0;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      padding: 2.5rem;
      min-height: 100vh;
    }
    
    .markdown-body {
      max-width: 48rem;
      margin: 0 auto;
    }
    
    h1, h2, h3, h4, h5, h6 {
      font-weight: 600;
      line-height: 1.3;
      margin-top: 2rem;
      margin-bottom: 1rem;
      color: #f1f5f9;
    }
    
    h1 { 
      font-size: 2.25rem; 
      border-bottom: 2px solid rgba(99, 102, 241, 0.4);
      padding-bottom: 0.75rem;
      margin-top: 0;
    }
    h2 { 
      font-size: 1.75rem;
      border-bottom: 1px solid rgba(99, 102, 241, 0.25);
      padding-bottom: 0.5rem;
    }
    h3 { font-size: 1.375rem; }
    h4 { font-size: 1.125rem; }
    h5 { font-size: 1rem; }
    h6 { font-size: 0.875rem; color: #94a3b8; }
    
    p { margin-bottom: 1rem; }
    
    a {
      color: #818cf8;
      text-decoration: none;
      border-bottom: 1px solid transparent;
      transition: all 0.2s ease;
    }
    
    a:hover {
      color: #a5b4fc;
      border-bottom-color: #a5b4fc;
    }
    
    code {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.875em;
      background: rgba(99, 102, 241, 0.15);
      padding: 0.2em 0.4em;
      border-radius: 0.375rem;
      color: #c4b5fd;
    }
    
    pre {
      background: rgba(15, 23, 42, 0.8);
      border: 1px solid rgba(99, 102, 241, 0.2);
      border-radius: 0.75rem;
      padding: 1.25rem;
      overflow-x: auto;
      margin: 1.5rem 0;
      backdrop-filter: blur(8px);
    }
    
    pre code {
      background: transparent;
      padding: 0;
      font-size: 0.875rem;
      color: #e2e8f0;
      line-height: 1.6;
    }

    .code-block-wrapper {
      --copy-button-accent: #6366f1;
      position: relative;
      margin: 1.5rem 0;
    }

    .code-block-wrapper .copy-code-button {
      position: absolute;
      top: 0.75rem;
      right: 0.75rem;
    }

    .code-block-wrapper pre {
      margin: 0;
      padding-right: 5.5rem;
    }
    
    blockquote {
      border-left: 4px solid #6366f1;
      background: rgba(99, 102, 241, 0.1);
      margin: 1.5rem 0;
      padding: 1rem 1.5rem;
      border-radius: 0 0.5rem 0.5rem 0;
      color: #cbd5e1;
      font-style: italic;
    }
    
    blockquote p:last-child { margin-bottom: 0; }
    
    ul, ol {
      margin: 1rem 0;
      padding-left: 2rem;
    }
    
    li { margin: 0.5rem 0; }
    
    li::marker { color: #6366f1; }
    
    hr {
      border: none;
      height: 1px;
      background: linear-gradient(90deg, transparent, rgba(99, 102, 241, 0.4), transparent);
      margin: 2.5rem 0;
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 1.5rem 0;
      font-size: 0.925rem;
    }
    
    th, td {
      border: 1px solid rgba(99, 102, 241, 0.2);
      padding: 0.75rem 1rem;
      text-align: left;
    }
    
    th {
      background: rgba(99, 102, 241, 0.15);
      font-weight: 600;
      color: #f1f5f9;
    }
    
    tr:nth-child(even) {
      background: rgba(99, 102, 241, 0.05);
    }
    
    img {
      max-width: 100%;
      height: auto;
      border-radius: 0.75rem;
      margin: 1rem 0;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
    }
    
    .task-list-item {
      list-style: none;
      margin-left: -1.5rem;
    }
    
    .task-list-item input[type="checkbox"] {
      margin-right: 0.5rem;
      accent-color: #6366f1;
    }

${COPY_BUTTON_STYLES}
  </style>
</head>
<body>
  <div class="markdown-body">${htmlContent}</div>
  ${copyButtonRuntime()}
</body>
</html>`;
}

export function renderHtmlContent(content: string): string {
  const trimmed = content.trim();
  
  if (/^\s*<!DOCTYPE\s+html/i.test(trimmed) || /<html[\s>]/i.test(trimmed)) {
    return content;
  }
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: system-ui, -apple-system, sans-serif; }
  </style>
</head>
<body>
  ${content}
</body>
</html>`;
}

export function renderCodeToHtml(content: string, filename: string): string {
  const ext = getFileExtension(filename);
  const language = getLanguageFromExtension(ext) || 'plaintext';
  const escapedContent = escapeHtml(content);
  const lines = escapedContent.split('\n');
  
  const lineNumbersHtml = lines.map((_, i) => 
    `<span class="line-number">${i + 1}</span>`
  ).join('\n');
  
  const codeHtml = lines.map((line, i) => 
    `<span class="code-line" data-line="${i + 1}">${line || ' '}</span>`
  ).join('\n');
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Inter:wght@500;600&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    
    body {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      background: #0f172a;
      color: #e2e8f0;
      min-height: 100vh;
    }
    
    .code-header {
      --copy-button-accent: #6366f1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.75rem 1.25rem;
      background: linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(139, 92, 246, 0.1) 100%);
      border-bottom: 1px solid rgba(99, 102, 241, 0.2);
    }
    
    .file-info {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    
    .file-icon {
      width: 1.25rem;
      height: 1.25rem;
      color: #818cf8;
    }
    
    .file-name {
      font-family: 'Inter', system-ui, sans-serif;
      font-weight: 600;
      font-size: 0.875rem;
      color: #f1f5f9;
    }
    
    .language-badge {
      font-family: 'Inter', system-ui, sans-serif;
      font-size: 0.75rem;
      font-weight: 500;
      padding: 0.25rem 0.625rem;
      background: rgba(99, 102, 241, 0.2);
      border: 1px solid rgba(99, 102, 241, 0.3);
      border-radius: 9999px;
      color: #a5b4fc;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .header-actions {
      display: flex;
      flex: none;
      align-items: center;
      gap: 0.75rem;
    }
    
    .code-container {
      display: flex;
      overflow-x: auto;
      font-size: 0.875rem;
      line-height: 1.65;
    }
    
    .line-numbers {
      display: flex;
      flex-direction: column;
      padding: 1.25rem 0;
      background: rgba(99, 102, 241, 0.05);
      border-right: 1px solid rgba(99, 102, 241, 0.15);
      user-select: none;
      position: sticky;
      left: 0;
    }
    
    .line-number {
      padding: 0 1rem;
      text-align: right;
      color: #475569;
      min-width: 3.5rem;
    }
    
    .code-content {
      flex: 1;
      padding: 1.25rem 1.5rem;
      overflow-x: auto;
    }
    
    .code-line {
      display: block;
      white-space: pre;
    }
    
    .code-line:hover {
      background: rgba(99, 102, 241, 0.08);
      margin: 0 -1.5rem;
      padding: 0 1.5rem;
    }
    
    ::-webkit-scrollbar {
      height: 8px;
      width: 8px;
    }
    
    ::-webkit-scrollbar-track {
      background: rgba(15, 23, 42, 0.5);
    }
    
    ::-webkit-scrollbar-thumb {
      background: rgba(99, 102, 241, 0.3);
      border-radius: 4px;
    }
    
    ::-webkit-scrollbar-thumb:hover {
      background: rgba(99, 102, 241, 0.5);
    }

${COPY_BUTTON_STYLES}
  </style>
</head>
<body>
  <div class="code-header">
    <div class="file-info">
      <svg class="file-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
        <polyline points="14,2 14,8 20,8"/>
        <line x1="16" y1="13" x2="8" y2="13"/>
        <line x1="16" y1="17" x2="8" y2="17"/>
        <line x1="10" y1="9" x2="8" y2="9"/>
      </svg>
      <span class="file-name">${escapeHtml(filename)}</span>
    </div>
    <div class="header-actions">
      <span class="language-badge">${language}</span>
      ${buildCopyButton(content)}
    </div>
  </div>
  <div class="code-container">
    <div class="line-numbers">${lineNumbersHtml}</div>
    <div class="code-content"><code>${codeHtml}</code></div>
  </div>
  ${copyButtonRuntime()}
</body>
</html>`;
}

export function renderJsonToHtml(content: string, filename: string): string {
  let formattedJson: string;
  try {
    const parsed = JSON.parse(content);
    formattedJson = JSON.stringify(parsed, null, 2);
  } catch {
    formattedJson = content;
  }
  
  const highlighted = highlightJson(formattedJson);
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Inter:wght@500;600&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    
    body {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      background: #0f172a;
      color: #e2e8f0;
      min-height: 100vh;
    }
    
    .json-header {
      --copy-button-accent: #34d399;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.75rem 1.25rem;
      background: linear-gradient(135deg, rgba(52, 211, 153, 0.15) 0%, rgba(16, 185, 129, 0.1) 100%);
      border-bottom: 1px solid rgba(52, 211, 153, 0.2);
    }
    
    .file-info {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    
    .file-icon {
      width: 1.25rem;
      height: 1.25rem;
      color: #34d399;
    }
    
    .file-name {
      font-family: 'Inter', system-ui, sans-serif;
      font-weight: 600;
      font-size: 0.875rem;
      color: #f1f5f9;
    }
    
    .language-badge {
      font-family: 'Inter', system-ui, sans-serif;
      font-size: 0.75rem;
      font-weight: 500;
      padding: 0.25rem 0.625rem;
      background: rgba(52, 211, 153, 0.2);
      border: 1px solid rgba(52, 211, 153, 0.3);
      border-radius: 9999px;
      color: #6ee7b7;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .header-actions {
      display: flex;
      flex: none;
      align-items: center;
      gap: 0.75rem;
    }
    
    .json-content {
      padding: 1.5rem;
      font-size: 0.875rem;
      line-height: 1.65;
      overflow-x: auto;
    }
    
    pre {
      white-space: pre-wrap;
      word-wrap: break-word;
    }
    
    .json-key { color: #93c5fd; }
    .json-string { color: #86efac; }
    .json-number { color: #fcd34d; }
    .json-boolean { color: #f472b6; }
    .json-null { color: #a78bfa; }
    .json-punctuation { color: #64748b; }
    
    ::-webkit-scrollbar {
      height: 8px;
      width: 8px;
    }
    
    ::-webkit-scrollbar-track {
      background: rgba(15, 23, 42, 0.5);
    }
    
    ::-webkit-scrollbar-thumb {
      background: rgba(52, 211, 153, 0.3);
      border-radius: 4px;
    }

${COPY_BUTTON_STYLES}
  </style>
</head>
<body>
  <div class="json-header">
    <div class="file-info">
      <svg class="file-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
        <polyline points="14,2 14,8 20,8"/>
      </svg>
      <span class="file-name">${escapeHtml(filename)}</span>
    </div>
    <div class="header-actions">
      <span class="language-badge">JSON</span>
      ${buildCopyButton(formattedJson)}
    </div>
  </div>
  <div class="json-content">
    <pre>${highlighted}</pre>
  </div>
  ${copyButtonRuntime()}
</body>
</html>`;
}

export function renderTextToHtml(content: string, filename: string): string {
  const escapedContent = escapeHtml(content);
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    
    body {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      background: #0f172a;
      color: #e2e8f0;
      min-height: 100vh;
      padding: 2rem;
    }
    
    .text-header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding-bottom: 1rem;
      margin-bottom: 1.5rem;
      border-bottom: 1px solid rgba(148, 163, 184, 0.2);
    }
    
    .file-icon {
      width: 1.25rem;
      height: 1.25rem;
      color: #94a3b8;
    }
    
    .file-name {
      font-weight: 600;
      font-size: 0.875rem;
      color: #f1f5f9;
    }
    
    .text-content {
      white-space: pre-wrap;
      word-wrap: break-word;
      line-height: 1.7;
    }
  </style>
</head>
<body>
  <div class="text-header">
    <svg class="file-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
      <polyline points="14,2 14,8 20,8"/>
    </svg>
    <span class="file-name">${escapeHtml(filename)}</span>
  </div>
  <div class="text-content">${escapedContent}</div>
</body>
</html>`;
}

function highlightJson(json: string): string {
  return json
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"([^"]+)":/g, '<span class="json-key">"$1"</span><span class="json-punctuation">:</span>')
    .replace(/: "([^"]*)"/g, ': <span class="json-string">"$1"</span>')
    .replace(/: (-?\d+\.?\d*)/g, ': <span class="json-number">$1</span>')
    .replace(/: (true|false)/g, ': <span class="json-boolean">$1</span>')
    .replace(/: (null)/g, ': <span class="json-null">$1</span>')
    .replace(/([{}[\],])/g, '<span class="json-punctuation">$1</span>');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function getRenderedContent(content: string, filename: string): string {
  const inferredType = inferContentType(content, filename);
  
  switch (inferredType) {
    case 'html':
      return renderHtmlContent(content);
    case 'markdown':
      return renderMarkdownToHtml(content);
    case 'json':
      return renderJsonToHtml(content, filename);
    case 'css':
    case 'javascript':
    case 'code':
      return renderCodeToHtml(content, filename);
    case 'text':
    default:
      return renderTextToHtml(content, filename);
  }
}

export function getInferredType(content: string, filename: string): InferredContentType {
  return inferContentType(content, filename);
}
