# Changelog

## 2026-07-18

### Added
- Added an accessible toolbar Copy action that writes the selected gist file's raw content to the clipboard for both single-file and multi-file gists.
- Added transient per-file `Copied` feedback, timer cleanup, disabled no-selection behavior, and explicit clipboard failure feedback with component coverage.

## 2026-07-17

### Fixed
- Preserved sibling CSS and JavaScript injection for HTML gist documents that omit `</head>` or `</body>` by adding ordered insertion fallbacks in `src/lib/gistApi.ts`.
- Added regression coverage for every fallback while retaining byte-identical output when conventional closing tags are present.

## 2026-02-22

### Changed
- Refreshed `/README.md` with a modern, center-aligned hero section, polished badge row, and reorganized content sections for improved readability and presentation.
