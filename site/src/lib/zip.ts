// A zip archive of text files, stored rather than compressed, which every
// unzip tool reads. The starter kit's files are small, and storing them keeps
// this to a few lines instead of a dependency.

const encoder = new TextEncoder();

const table = Array.from({ length: 256 }, (_, index) => {
  let crc = index;

  for (let bit = 0; bit < 8; bit++) {
    crc = crc & 1 ? 0xed_b8_83_20 ^ (crc >>> 1) : crc >>> 1;
  }

  return crc >>> 0;
});

function crc32(bytes: Uint8Array) {
  let crc = 0xff_ff_ff_ff;

  for (const byte of bytes) {
    crc = table[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  }

  return (crc ^ 0xff_ff_ff_ff) >>> 0;
}

function header(fields: [bytes: 2 | 4, value: number][]) {
  const view = new DataView(
    new ArrayBuffer(fields.reduce((sum, [bytes]) => sum + bytes, 0)),
  );

  let offset = 0;

  for (const [bytes, value] of fields) {
    if (bytes === 2) {
      view.setUint16(offset, value, true);
    } else {
      view.setUint32(offset, value, true);
    }

    offset += bytes;
  }

  return new Uint8Array(view.buffer);
}

/** The files, by path, as one zip archive. */
export function zip(files: { code: string; path: string }[]): Uint8Array {
  const local: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  // 2026-01-01, in DOS's format, so the archive is the same on every build.
  const time = 0;
  const date = ((2026 - 1980) << 9) | (1 << 5) | 1;

  for (const { code, path } of files) {
    const name = encoder.encode(path);
    const data = encoder.encode(code);
    const crc = crc32(data);

    // Version 2.0, bit 11 for UTF-8 names, and no compression.
    const common: [2 | 4, number][] = [
      [2, 20],
      [2, 0x08_00],
      [2, 0],
      [2, time],
      [2, date],
      [4, crc],
      [4, data.length],
      [4, data.length],
      [2, name.length],
      [2, 0],
    ];

    const entry = [header([[4, 0x04_03_4b_50], ...common]), name, data];

    central.push(
      header([
        [4, 0x02_01_4b_50],
        [2, 20],
        ...common,
        [2, 0],
        [2, 0],
        [2, 0],
        [4, 0],
        [4, offset],
      ]),
      name,
    );

    local.push(...entry);
    offset += entry.reduce((sum, part) => sum + part.length, 0);
  }

  const directory = central.reduce((sum, part) => sum + part.length, 0);

  const end = header([
    [4, 0x06_05_4b_50],
    [2, 0],
    [2, 0],
    [2, files.length],
    [2, files.length],
    [4, directory],
    [4, offset],
    [2, 0],
  ]);

  const parts = [...local, ...central, end];
  const result = new Uint8Array(
    parts.reduce((sum, part) => sum + part.length, 0),
  );
  let position = 0;

  for (const part of parts) {
    result.set(part, position);
    position += part.length;
  }

  return result;
}
