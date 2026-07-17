# Changelog

## 2026-07-17

### Added
- Added isolated copy controls for code files, JSON previews, and each fenced Markdown block, with escaped source payloads, Clipboard API fallback behavior, and per-button confirmation timers.
- Added renderer acceptance and unit coverage for copy controls, payload fidelity, invalid JSON, Markdown block isolation, and renderer fallback branches.

### Fixed
- Preserved sibling CSS and JavaScript injection for HTML gist documents that omit `</head>` or `</body>` by adding ordered insertion fallbacks in `src/lib/gistApi.ts`.
- Added regression coverage for every fallback while retaining byte-identical output when conventional closing tags are present.

## 2026-02-22

### Changed
- Refreshed `/README.md` with a modern, center-aligned hero section, polished badge row, and reorganized content sections for improved readability and presentation.
