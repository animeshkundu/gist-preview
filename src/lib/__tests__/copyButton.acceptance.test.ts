import { describe, it, expect } from 'vitest';
import {
  renderCodeToHtml,
  renderJsonToHtml,
  renderMarkdownToHtml,
} from '../contentRenderer';

/**
 * Acceptance spec for the "copy code block" capability.
 *
 * Outcome under test: every rendered code block in the sandboxed preview iframe
 * — code files (renderCodeToHtml), JSON (renderJsonToHtml), and each fenced code
 * block inside rendered markdown (renderMarkdownToHtml) — must expose a copy
 * button that, on click, writes the block's original contents to the clipboard
 * and briefly shows a "Copied" confirmation.
 *
 * The preview runs inside an iframe with `sandbox="allow-scripts"` and no
 * `allow-same-origin`, so the capability is delivered as self-contained inline
 * HTML/CSS/JS strings produced by the renderers. jsdom does not execute inline
 * srcDoc scripts, so this spec asserts on the returned HTML strings directly
 * (pure substring / structural assertions), matching the existing renderer test
 * pattern in contentRenderer.test.ts.
 *
 * This spec FAILS on the untouched base because none of the three renderers emit
 * a copy control, the "Copied" confirmation text, or a clipboard/execCommand
 * call today. It PASSES once the renderers are updated.
 */

// A copy-to-clipboard call: either the modern Clipboard API or the legacy
// execCommand('copy') fallback used inside the opaque-origin sandbox.
const CLIPBOARD_CALL = /execCommand\(['"]copy['"]\)|clipboard\.writeText/;

// Count the number of copy-button elements in a rendered document. Each button
// carries a unique `data-copy-payload` attribute (one per rendered block), so
// this counts buttons without also matching the shared CSS/JS references to the
// `.copy-code-button` class.
function countCopyButtons(html: string): number {
  return (html.match(/data-copy-payload=/g) ?? []).length;
}

describe('copy button acceptance — renderCodeToHtml', () => {
  const html = renderCodeToHtml('const x = 1;\nconst y = 2;', 'app.js');

  it('renders a copy button control', () => {
    expect(html).toContain('copy-code-button');
  });

  it('includes the "Copied" confirmation text in the inline runtime', () => {
    expect(html).toContain('Copied');
  });

  it('performs a clipboard write (Clipboard API or execCommand fallback)', () => {
    expect(html).toMatch(CLIPBOARD_CALL);
  });

  it('emits exactly one copy button for a single code block', () => {
    expect(countCopyButtons(html)).toBe(1);
  });
});

describe('copy button acceptance — renderJsonToHtml', () => {
  const html = renderJsonToHtml('{"a":1}', 'data.json');

  it('renders a copy button control', () => {
    expect(html).toContain('copy-code-button');
  });

  it('includes the "Copied" confirmation text in the inline runtime', () => {
    expect(html).toContain('Copied');
  });

  it('performs a clipboard write (Clipboard API or execCommand fallback)', () => {
    expect(html).toMatch(CLIPBOARD_CALL);
  });

  it('still renders a copy button for invalid JSON without throwing', () => {
    let result = '';
    expect(() => {
      result = renderJsonToHtml('{invalid', 'bad.json');
    }).not.toThrow();
    expect(result).toContain('copy-code-button');
  });
});

describe('copy button acceptance — renderMarkdownToHtml', () => {
  const html = renderMarkdownToHtml('```js\nconst z = 3;\n```');

  it('renders a copy button control for a fenced code block', () => {
    expect(html).toContain('copy-code-button');
  });

  it('includes the "Copied" confirmation text in the inline runtime', () => {
    expect(html).toContain('Copied');
  });

  it('performs a clipboard write (Clipboard API or execCommand fallback)', () => {
    expect(html).toMatch(CLIPBOARD_CALL);
  });

  it('emits one isolated copy button per fenced block', () => {
    const single = renderMarkdownToHtml('```js\nconst z = 3;\n```');
    expect(countCopyButtons(single)).toBe(1);

    const two = renderMarkdownToHtml(
      '```js\nconst a = 1;\n```\n\n```py\nb = 2\n```'
    );
    expect(countCopyButtons(two)).toBe(2);
  });
});
