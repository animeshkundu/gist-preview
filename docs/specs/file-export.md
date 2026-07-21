# Gist File Export Specification

## Overview

The gist preview exposes export actions for the currently rendered file and for
the complete gist. All exports use the file content already returned by the
GitHub Gist API.

## Requirements

- `Copy raw` copies the selected file's unmodified `content` value.
- `Download` downloads the selected file's unmodified content using its
  original filename and media type.
- `Copy all` copies every file's unmodified content in gist order, separated by
  one blank line.
- `Download all as .zip` downloads every gist file as `gist.zip`.
- Each successful action shows a concise Sonner confirmation. Failed browser
  clipboard or download operations show an error toast instead of reporting
  success.
- Current-file actions are unavailable when no file is selected. Gist-wide
  actions remain available for single-file gists.

## Design

`GistPreview` owns the actions because it already resolves the selected file
and the ordered `Object.values(gist.files)` collection. Browser-independent
archive construction lives in `src/lib/fileExport.ts`.

ZIP archives use the standard stored method (no compression), UTF-8 filename
flags, per-file CRC-32 values, local file headers, a central directory, and an
end-of-central-directory record. This avoids a runtime dependency and keeps
the archive generator deterministic and directly testable. Downloads use a
temporary object URL and anchor, with both removed immediately after the click.

This feature does not fetch `raw_url`; truncated API content is exported as
received.

## Testing Strategy

- Unit-test concatenation order, empty and Unicode files, CRC-32 metadata,
  central-directory records, and temporary object URL cleanup.
- Component-test all four actions, success toasts, clipboard failures, download
  failures, selected-file changes, and the no-selection state.
- Run `./scripts/validate.sh` and the production build.

## References

- [Clipboard.writeText](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText)
- [URL.createObjectURL](https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static)
- [PKWARE ZIP Application Note](https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT)
