import { describe, it, expect } from 'vitest';
import { assemblePreviewHtml, GistFile } from '../gistApi';

/**
 * Reproduction + regression suite for the headless-document injection defect.
 *
 * Defect: assemblePreviewHtml only injects sibling CSS before `</head>` and
 * sibling JS before `</body>`. When an HTML gist carries an `<html>` element
 * but omits the `</head>` (or `</body>`) close tag, the unconditional
 * String.replace is a no-op and the styles/scripts are silently dropped.
 *
 * These factories are redeclared locally because the equivalents in
 * gistApi.test.ts (lines 229-245) are block-local and not exported.
 */
const createCssFile = (content: string): GistFile => ({
  filename: 'styles.css',
  type: 'text/css',
  language: 'CSS',
  raw_url: 'https://example.com/styles.css',
  size: content.length,
  content,
});

const createJsFile = (content: string): GistFile => ({
  filename: 'app.js',
  type: 'application/javascript',
  language: 'JavaScript',
  raw_url: 'https://example.com/app.js',
  size: content.length,
  content,
});

describe('assemblePreviewHtml headless-document fallback (repro)', () => {
  it('PRIMARY: injects sibling CSS when the document has an <html> element but no </head>', () => {
    // Base behavior: /<\/head>/i has no match, replace() is a no-op, so the
    // returned HTML contains neither '<style>' nor 'color:red'. Fails on base.
    const out = assemblePreviewHtml(
      '<html><body><h1>Hi</h1></body></html>',
      [createCssFile('h1{color:red}')],
      []
    );

    expect(out).toContain('<style>');
    expect(out).toContain('color:red');
  });

  it('injects CSS after <html> when neither </head> nor <body> is present', () => {
    const out = assemblePreviewHtml(
      '<html lang="en"><main>Hi</main></html>',
      [createCssFile('main{color:red}')],
      []
    );

    expect(out).toBe(
      '<html lang="en"><style>main{color:red}</style><main>Hi</main></html>'
    );
  });

  it('prepends CSS when no complete insertion tag is present', () => {
    const out = assemblePreviewHtml(
      '<html',
      [createCssFile('html{color:red}')],
      []
    );

    expect(out).toBe('<style>html{color:red}</style><html');
  });

  it('SYMMETRIC: injects sibling JS when the document has an <html> element but no </body>', () => {
    // Base behavior: /<\/body>/i has no match, replace() is a no-op, so the
    // returned HTML contains neither '<script>' nor 'window.__ok=1'. Fails on base.
    const out2 = assemblePreviewHtml(
      '<html><head></head><body><p>x</p>',
      [],
      [createJsFile('window.__ok=1')]
    );

    expect(out2).toContain('<script>');
    expect(out2).toContain('window.__ok=1');
  });

  it('injects JS before </html> when </body> is absent', () => {
    const out = assemblePreviewHtml(
      '<html><head></head><body><p>x</p></html>',
      [],
      [createJsFile('window.__ok=1')]
    );

    expect(out).toBe(
      '<html><head></head><body><p>x</p><script>window.__ok=1</script></html>'
    );
  });
});

describe('assemblePreviewHtml close-tag-present output (regression guard)', () => {
  it('keeps byte-identical CSS injection when </head> is present', () => {
    const html = '<html><head></head><body><div>Content</div></body></html>';
    const result = assemblePreviewHtml(html, [createCssFile('h1{color:red}')], []);

    expect(result).toBe(
      '<html><head><style>h1{color:red}</style></head><body><div>Content</div></body></html>'
    );
  });

  it('keeps byte-identical JS injection when </body> is present', () => {
    const html = '<html><head></head><body><div>Content</div></body></html>';
    const result = assemblePreviewHtml(html, [], [createJsFile('alert("test");')]);

    expect(result).toBe(
      '<html><head></head><body><div>Content</div><script>alert("test");</script></body></html>'
    );
  });

  it('does not duplicate CSS when it is already inlined', () => {
    const css = 'body { margin: 0; }';
    const html = `<html><head><style>${css}</style></head><body></body></html>`;
    const result = assemblePreviewHtml(html, [createCssFile(css)], []);

    const styleCount = (result.match(/<style>/g) || []).length;
    expect(styleCount).toBe(1);
  });

  it('does not duplicate JS when it is already inlined', () => {
    const js = 'console.log("test");';
    const html = `<html><head></head><body><script>${js}</script></body></html>`;
    const result = assemblePreviewHtml(html, [], [createJsFile(js)]);

    const scriptCount = (result.match(/<script>/g) || []).length;
    expect(scriptCount).toBe(1);
  });
});
