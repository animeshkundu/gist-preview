# Content Renderer Specification

## Overview

`src/lib/contentRenderer.ts` produces self-contained preview documents for the
sandboxed iframe. Code files, JSON files, and fenced Markdown code blocks expose
copy controls without depending on the parent React application.

## Requirements

- Every code-file document has one copy button in its header.
- Every JSON document has one copy button in its header, including invalid JSON
  rendered through the raw-content fallback.
- Every fenced Markdown code block has its own copy button. Inline code does not
  receive a button.
- A successful copy changes only the activated button text from `Copy` to
  `Copied`, then restores it after approximately 1.6 seconds.
- Copy payloads are the unescaped source represented by the rendered block:
  original code-file content, formatted valid JSON or raw invalid JSON, and the
  raw fenced-code token text.
- Existing rendering, syntax highlighting, content inference, and iframe
  sandboxing behavior remain unchanged.

## Design

The preview iframe uses `sandbox="allow-scripts"` without
`allow-same-origin`. Copy controls therefore consist of inline HTML, CSS, and
JavaScript emitted by the renderers rather than React or shared UI components.

Payloads are HTML-escaped into a `data-copy-payload` attribute. The browser
decodes the attribute when JavaScript reads it, preserving source characters
without deriving copy text from decorated DOM or line-number markup. This also
prevents quotes and closing tags in gist content from breaking generated
markup.

A single event-delegated runtime per preview document first calls
`navigator.clipboard.writeText`. When the Clipboard API is unavailable or
rejects in the opaque-origin iframe, it falls back to selecting a temporary
textarea and calling `document.execCommand('copy')`. Confirmation timers are
stored per button so fenced blocks update independently.

The shared button styles use the existing indigo renderer accent by default and
the JSON renderer's emerald accent in JSON headers.

## Testing Strategy

- Acceptance tests inspect generated code, JSON, and Markdown documents for
  controls, confirmation behavior, clipboard calls, and one payload per block.
- Unit tests verify payload escaping and renderer-specific button placement.
- `./scripts/validate.sh` enforces type checking, linting, tests, and coverage;
  `npm run build` verifies the production build.

## References

- [ADR-0001: Content-Based Type Inference](../adrs/0001-content-type-inference.md)
- [Marked custom renderer options](https://marked.js.org/using_pro)
- [Clipboard.writeText](https://developer.mozilla.org/docs/Web/API/Clipboard/writeText)
- [Document.execCommand](https://developer.mozilla.org/docs/Web/API/Document/execCommand)
