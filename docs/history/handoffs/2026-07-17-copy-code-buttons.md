# Handoff: Sandboxed Preview Copy Buttons

**Date**: 2026-07-17

## Context

Code previews previously required manual text selection. The renderer now emits
self-contained copy controls because preview documents execute in an opaque,
script-enabled sandbox and cannot reuse parent React components.

## Current State

- Code and JSON documents each render one copy button in the existing header.
- Marked uses a local typed renderer to add one independent button to every
  fenced code block without changing inline code.
- Payloads are HTML-escaped in attributes and decoded by the browser before
  copying, so decorated line markup and syntax highlighting do not alter text.
- The Clipboard API falls back to a temporary textarea and
  `document.execCommand('copy')`; successful buttons show `Copied` for 1.6
  seconds using per-element timers.
- The full validation script, 90% coverage target, and production build pass.

## Key Files

- `src/lib/contentRenderer.ts` - Shared button styles, markup, runtime, and
  renderer integrations.
- `src/lib/__tests__/copyButton.acceptance.test.ts` - Cross-renderer acceptance
  contract.
- `src/lib/__tests__/contentRenderer.test.ts` - Payload and fallback coverage.
- `docs/specs/content-renderer.md` - Renderer behavior and security contract.

## Gotchas

- Copy text must come from `data-copy-payload`, not rendered code DOM, because
  code-file blank lines are represented by display-only spaces.
- Valid JSON intentionally copies the formatted text shown in the preview;
  invalid JSON copies its raw fallback text.
- Keep one runtime per document and one timer per button so Markdown blocks do
  not interfere with each other's confirmation state.
