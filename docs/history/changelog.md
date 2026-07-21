# Changelog

## 2026-07-21

### Added
- Added a responsive Copy action to the gist preview toolbar that writes the active file's raw content to the clipboard and reports success or failure with a toast.
- Added component coverage for copying a selected file, clipboard rejection feedback, and the disabled state when no file is selected.

## 2026-07-17

### Fixed
- Preserved sibling CSS and JavaScript injection for HTML gist documents that omit `</head>` or `</body>` by adding ordered insertion fallbacks in `src/lib/gistApi.ts`.
- Added regression coverage for every fallback while retaining byte-identical output when conventional closing tags are present.

## 2026-02-22

### Changed
- Refreshed `/README.md` with a modern, center-aligned hero section, polished badge row, and reorganized content sections for improved readability and presentation.
