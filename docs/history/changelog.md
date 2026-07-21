# Changelog

## 2026-07-21

### Added
- Added selected-file `Copy raw` and `Download` actions to the gist preview with success and failure toasts.
- Added gist-wide `Copy all` and `Download all as .zip` actions.
- Added a dependency-free stored ZIP writer with UTF-8 filenames, CRC-32 integrity metadata, and temporary object URL cleanup.

## 2026-07-17

### Fixed
- Preserved sibling CSS and JavaScript injection for HTML gist documents that omit `</head>` or `</body>` by adding ordered insertion fallbacks in `src/lib/gistApi.ts`.
- Added regression coverage for every fallback while retaining byte-identical output when conventional closing tags are present.

## 2026-02-22

### Changed
- Refreshed `/README.md` with a modern, center-aligned hero section, polished badge row, and reorganized content sections for improved readability and presentation.
