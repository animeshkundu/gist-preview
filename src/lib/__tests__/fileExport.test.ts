import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  concatenateFileContents,
  createZipArchive,
  downloadBlob,
} from '@/lib/fileExport';

const LOCAL_FILE_HEADER_SIGNATURE = 0x04034b50;
const CENTRAL_DIRECTORY_HEADER_SIGNATURE = 0x02014b50;
const END_OF_CENTRAL_DIRECTORY_SIGNATURE = 0x06054b50;

describe('fileExport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(URL.createObjectURL).mockReturnValue('blob:gist-export');
  });

  describe('concatenateFileContents', () => {
    it('joins raw file contents in order with a blank line', () => {
      expect(
        concatenateFileContents([
          { filename: 'index.html', content: '<h1>Hello</h1>' },
          { filename: 'styles.css', content: 'body {}' },
        ])
      ).toBe('<h1>Hello</h1>\n\nbody {}');
    });

    it('returns an empty string for an empty gist', () => {
      expect(concatenateFileContents([])).toBe('');
    });
  });

  describe('createZipArchive', () => {
    it('creates a stored ZIP entry with the expected CRC-32 and content', () => {
      const buffer = createZipArchive([
        { filename: 'checksum.txt', content: '123456789' },
      ]);
      const bytes = new Uint8Array(buffer);
      const view = new DataView(buffer);
      const filenameLength = view.getUint16(26, true);
      const contentOffset = 30 + filenameLength;

      expect(view.getUint32(0, true)).toBe(LOCAL_FILE_HEADER_SIGNATURE);
      expect(view.getUint16(8, true)).toBe(0);
      expect(view.getUint32(14, true)).toBe(0xcbf43926);
      expect(view.getUint32(18, true)).toBe(9);
      expect(
        new TextDecoder().decode(bytes.slice(contentOffset, contentOffset + 9))
      ).toBe('123456789');
    });

    it('uses UTF-8 names and writes matching central-directory metadata', () => {
      const filename = 'résumé.txt';
      const filenameBytes = new TextEncoder().encode(filename);
      const buffer = createZipArchive([{ filename, content: 'hello' }]);
      const bytes = new Uint8Array(buffer);
      const view = new DataView(buffer);
      const centralOffset = 30 + filenameBytes.length + 5;
      const endOffset = buffer.byteLength - 22;

      expect(view.getUint16(6, true)).toBe(0x0800);
      expect(
        new TextDecoder().decode(bytes.slice(30, 30 + filenameBytes.length))
      ).toBe(filename);
      expect(view.getUint32(centralOffset, true)).toBe(
        CENTRAL_DIRECTORY_HEADER_SIGNATURE
      );
      expect(view.getUint16(centralOffset + 8, true)).toBe(0x0800);
      expect(view.getUint32(centralOffset + 42, true)).toBe(0);
      expect(view.getUint32(endOffset, true)).toBe(
        END_OF_CENTRAL_DIRECTORY_SIGNATURE
      );
      expect(view.getUint16(endOffset + 10, true)).toBe(1);
      expect(view.getUint32(endOffset + 16, true)).toBe(centralOffset);
    });

    it('records every file and its local offset', () => {
      const firstNameLength = new TextEncoder().encode('a.txt').length;
      const firstRecordLength = 30 + firstNameLength + 1;
      const secondNameLength = new TextEncoder().encode('empty.txt').length;
      const localFilesSize = firstRecordLength + 30 + secondNameLength;
      const buffer = createZipArchive([
        { filename: 'a.txt', content: 'a' },
        { filename: 'empty.txt', content: '' },
      ]);
      const view = new DataView(buffer);
      const firstCentralLength = 46 + firstNameLength;
      const endOffset = buffer.byteLength - 22;

      expect(view.getUint32(firstRecordLength, true)).toBe(
        LOCAL_FILE_HEADER_SIGNATURE
      );
      expect(view.getUint32(localFilesSize, true)).toBe(
        CENTRAL_DIRECTORY_HEADER_SIGNATURE
      );
      expect(
        view.getUint32(localFilesSize + firstCentralLength + 42, true)
      ).toBe(firstRecordLength);
      expect(view.getUint16(endOffset + 8, true)).toBe(2);
      expect(view.getUint16(endOffset + 10, true)).toBe(2);
    });

    it('creates a valid empty ZIP container', () => {
      const buffer = createZipArchive([]);
      const view = new DataView(buffer);

      expect(buffer.byteLength).toBe(22);
      expect(view.getUint32(0, true)).toBe(
        END_OF_CENTRAL_DIRECTORY_SIGNATURE
      );
      expect(view.getUint16(8, true)).toBe(0);
      expect(view.getUint32(12, true)).toBe(0);
    });
  });

  describe('downloadBlob', () => {
    it('clicks a temporary download link and releases its object URL', () => {
      const clickSpy = vi
        .spyOn(HTMLAnchorElement.prototype, 'click')
        .mockImplementation(function (this: HTMLAnchorElement) {
          expect(document.body.contains(this)).toBe(true);
          expect(this.download).toBe('example.txt');
          expect(this.href).toBe('blob:gist-export');
        });

      downloadBlob('example.txt', new Blob(['hello']));

      expect(URL.createObjectURL).toHaveBeenCalledOnce();
      expect(document.body.querySelector('a[download="example.txt"]')).toBeNull();
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:gist-export');
      clickSpy.mockRestore();
    });

    it('still cleans up when the browser download click fails', () => {
      const clickSpy = vi
        .spyOn(HTMLAnchorElement.prototype, 'click')
        .mockImplementation(() => {
          throw new Error('Download blocked');
        });

      expect(() =>
        downloadBlob('example.txt', new Blob(['hello']))
      ).toThrow('Download blocked');
      expect(document.body.querySelector('a[download="example.txt"]')).toBeNull();
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:gist-export');
      clickSpy.mockRestore();
    });
  });
});
