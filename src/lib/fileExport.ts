import type { GistFile } from '@/types';

type ExportableFile = Pick<GistFile, 'filename' | 'content'>;

const LOCAL_FILE_HEADER_SIGNATURE = 0x04034b50;
const CENTRAL_DIRECTORY_HEADER_SIGNATURE = 0x02014b50;
const END_OF_CENTRAL_DIRECTORY_SIGNATURE = 0x06054b50;
const VERSION_NEEDED = 20;
const UTF8_FLAG = 0x0800;
const STORED_METHOD = 0;
const DOS_TIME = 0;
const DOS_DATE = 0x0021;
const LOCAL_FILE_HEADER_SIZE = 30;
const CENTRAL_DIRECTORY_HEADER_SIZE = 46;
const END_OF_CENTRAL_DIRECTORY_SIZE = 22;

interface PreparedFile {
  filename: Uint8Array;
  content: Uint8Array;
  checksum: number;
}

const textEncoder = new TextEncoder();

function calculateCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;

  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function writeLocalFile(
  output: Uint8Array,
  offset: number,
  file: PreparedFile
): number {
  const view = new DataView(
    output.buffer,
    output.byteOffset + offset,
    LOCAL_FILE_HEADER_SIZE
  );

  view.setUint32(0, LOCAL_FILE_HEADER_SIGNATURE, true);
  view.setUint16(4, VERSION_NEEDED, true);
  view.setUint16(6, UTF8_FLAG, true);
  view.setUint16(8, STORED_METHOD, true);
  view.setUint16(10, DOS_TIME, true);
  view.setUint16(12, DOS_DATE, true);
  view.setUint32(14, file.checksum, true);
  view.setUint32(18, file.content.length, true);
  view.setUint32(22, file.content.length, true);
  view.setUint16(26, file.filename.length, true);
  view.setUint16(28, 0, true);

  output.set(file.filename, offset + LOCAL_FILE_HEADER_SIZE);
  output.set(
    file.content,
    offset + LOCAL_FILE_HEADER_SIZE + file.filename.length
  );

  return LOCAL_FILE_HEADER_SIZE + file.filename.length + file.content.length;
}

function writeCentralDirectoryEntry(
  output: Uint8Array,
  offset: number,
  file: PreparedFile,
  localFileOffset: number
): number {
  const view = new DataView(
    output.buffer,
    output.byteOffset + offset,
    CENTRAL_DIRECTORY_HEADER_SIZE
  );

  view.setUint32(0, CENTRAL_DIRECTORY_HEADER_SIGNATURE, true);
  view.setUint16(4, VERSION_NEEDED, true);
  view.setUint16(6, VERSION_NEEDED, true);
  view.setUint16(8, UTF8_FLAG, true);
  view.setUint16(10, STORED_METHOD, true);
  view.setUint16(12, DOS_TIME, true);
  view.setUint16(14, DOS_DATE, true);
  view.setUint32(16, file.checksum, true);
  view.setUint32(20, file.content.length, true);
  view.setUint32(24, file.content.length, true);
  view.setUint16(28, file.filename.length, true);
  view.setUint16(30, 0, true);
  view.setUint16(32, 0, true);
  view.setUint16(34, 0, true);
  view.setUint16(36, 0, true);
  view.setUint32(38, 0, true);
  view.setUint32(42, localFileOffset, true);

  output.set(file.filename, offset + CENTRAL_DIRECTORY_HEADER_SIZE);

  return CENTRAL_DIRECTORY_HEADER_SIZE + file.filename.length;
}

export function concatenateFileContents(
  files: readonly ExportableFile[]
): string {
  return files.map((file) => file.content).join('\n\n');
}

export function createZipArchive(
  files: readonly ExportableFile[]
): ArrayBuffer {
  const preparedFiles = files.map((file) => {
    const content = textEncoder.encode(file.content);
    return {
      filename: textEncoder.encode(file.filename),
      content,
      checksum: calculateCrc32(content),
    };
  });

  const localFilesSize = preparedFiles.reduce(
    (size, file) =>
      size + LOCAL_FILE_HEADER_SIZE + file.filename.length + file.content.length,
    0
  );
  const centralDirectorySize = preparedFiles.reduce(
    (size, file) => size + CENTRAL_DIRECTORY_HEADER_SIZE + file.filename.length,
    0
  );
  const buffer = new ArrayBuffer(
    localFilesSize + centralDirectorySize + END_OF_CENTRAL_DIRECTORY_SIZE
  );
  const output = new Uint8Array(buffer);
  const localFileOffsets: number[] = [];
  let offset = 0;

  for (const file of preparedFiles) {
    localFileOffsets.push(offset);
    offset += writeLocalFile(output, offset, file);
  }

  const centralDirectoryOffset = offset;
  preparedFiles.forEach((file, index) => {
    offset += writeCentralDirectoryEntry(
      output,
      offset,
      file,
      localFileOffsets[index]
    );
  });

  const endRecord = new DataView(
    output.buffer,
    output.byteOffset + offset,
    END_OF_CENTRAL_DIRECTORY_SIZE
  );
  endRecord.setUint32(0, END_OF_CENTRAL_DIRECTORY_SIGNATURE, true);
  endRecord.setUint16(4, 0, true);
  endRecord.setUint16(6, 0, true);
  endRecord.setUint16(8, preparedFiles.length, true);
  endRecord.setUint16(10, preparedFiles.length, true);
  endRecord.setUint32(12, centralDirectorySize, true);
  endRecord.setUint32(16, centralDirectoryOffset, true);
  endRecord.setUint16(20, 0, true);

  return buffer;
}

export function downloadBlob(filename: string, blob: Blob): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.hidden = true;

  try {
    document.body.append(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
  }
}
