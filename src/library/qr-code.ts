// A QR Code encoder, per ISO/IEC 18004: text in, a square of dark and light
// modules out. It encodes the whole text in one mode, the smallest that holds
// it (numeric, alphanumeric or bytes of UTF-8), at the smallest version that
// fits, and picks the mask with the lowest penalty, as the standard says.
//
// It follows the structure of Project Nayuki's QR Code generator
// (https://www.nayuki.io/page/qr-code-generator-library, MIT), cut down to
// what Slab needs.

export type ErrorCorrection = 'high' | 'low' | 'medium' | 'quartile';

// In the standard's order, L, M, Q and H.
const levels: ErrorCorrection[] = ['low', 'medium', 'quartile', 'high'];

// The format information's two bits for each level, in that order.
const levelBits = [1, 0, 3, 2];

// Error correction codewords in each block, 41 for each level, by version,
// the first a placeholder for version 0.
const eccPerBlock = [
  0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28,
  28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  30, 30, 0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28,
  26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28,
  28, 28, 28, 28, 0, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30,
  24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30,
  30, 30, 30, 30, 30, 30, 0, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22,
  24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  30, 30, 30, 30, 30, 30, 30, 30,
];

// How many blocks the codewords are split into, laid out the same way.
const blockCount = [
  0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10,
  12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25, 0, 1, 1, 1, 2,
  2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23,
  25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49, 0, 1, 1, 2, 2, 4, 4,
  6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34,
  35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68, 0, 1, 1, 2, 4, 4, 4, 5, 6,
  8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42,
  45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81,
];

// A value from one of those tables.
function lookup(table: number[], level: number, version: number) {
  return Number(table[level * 41 + version]);
}

const alphanumeric = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

interface Mode {
  // Bits in the character count, for versions 1–9, 10–26 and 27–40.
  countBits: [number, number, number];
  indicator: number;
}

const numericMode: Mode = { countBits: [10, 12, 14], indicator: 1 };
const alphanumericMode: Mode = { countBits: [9, 11, 13], indicator: 2 };
const byteMode: Mode = { countBits: [8, 16, 16], indicator: 4 };

function append(bits: number[], value: number, length: number) {
  for (let index = length - 1; index >= 0; index--) {
    bits.push((value >>> index) & 1);
  }
}

// The text's data bits, without the mode indicator and count, its mode, and
// how many characters (or, for bytes, bytes) the count says it has.
function segment(text: string) {
  const bits: number[] = [];

  if (/^\d*$/.test(text)) {
    for (let index = 0; index < text.length; index += 3) {
      const digits = text.slice(index, index + 3);
      append(bits, Number(digits), digits.length * 3 + 1);
    }

    return { bits, count: text.length, mode: numericMode };
  }

  if ([...text].every((character) => alphanumeric.includes(character))) {
    for (let index = 0; index < text.length; index += 2) {
      const first = alphanumeric.indexOf(text.charAt(index));

      if (index + 1 < text.length) {
        append(
          bits,
          first * 45 + alphanumeric.indexOf(text.charAt(index + 1)),
          11,
        );
      } else {
        append(bits, first, 6);
      }
    }

    return { bits, count: text.length, mode: alphanumericMode };
  }

  const bytes = new TextEncoder().encode(text);

  for (const byte of bytes) {
    append(bits, byte, 8);
  }

  return { bits, count: bytes.length, mode: byteMode };
}

// How many modules of a version hold data and error correction, once the
// function patterns are left out.
function rawModules(version: number) {
  let result = (16 * version + 128) * version + 64;

  if (version >= 2) {
    const alignments = Math.floor(version / 7) + 2;
    result -= (25 * alignments - 10) * alignments - 55;

    if (version >= 7) {
      result -= 36;
    }
  }

  return result;
}

function dataCodewords(version: number, level: number) {
  return (
    Math.floor(rawModules(version) / 8) -
    lookup(eccPerBlock, level, version) * lookup(blockCount, level, version)
  );
}

// Multiplication in GF(2^8), modulo x^8 + x^4 + x^3 + x^2 + 1.
function multiply(x: number, y: number) {
  let result = 0;

  for (let index = 7; index >= 0; index--) {
    result = (result << 1) ^ ((result >>> 7) * 0x1_1d);
    result ^= ((y >>> index) & 1) * x;
  }

  return result;
}

// The Reed–Solomon generator polynomial of a degree, highest term first and
// leaving out its leading 1.
function divisor(degree: number) {
  const result = Array.from({ length: degree }, () => 0);
  result[degree - 1] = 1;

  let root = 1;

  for (let index = 0; index < degree; index++) {
    for (let term = 0; term < degree; term++) {
      result[term] = multiply(Number(result[term]), root);

      if (term + 1 < degree) {
        result[term] = Number(result[term]) ^ Number(result[term + 1]);
      }
    }

    root = multiply(root, 0x02);
  }

  return result;
}

function remainder(data: number[], generator: number[]) {
  let result = generator.map(() => 0);

  for (const byte of data) {
    const factor = byte ^ Number(result[0]);
    const shifted = [...result.slice(1), 0];

    result = shifted.map(
      (term, index) => term ^ multiply(Number(generator[index]), factor),
    );
  }

  return result;
}

// The data codewords split into blocks, each with its error correction, and
// interleaved.
function interleave(data: number[], version: number, level: number) {
  const blocks = lookup(blockCount, level, version);
  const eccLength = lookup(eccPerBlock, level, version);
  const raw = Math.floor(rawModules(version) / 8);
  const shortBlocks = blocks - (raw % blocks);
  const shortLength = Math.floor(raw / blocks);
  const generator = divisor(eccLength);
  const all: number[][] = [];

  for (let block = 0, start = 0; block < blocks; block++) {
    const length = shortLength - eccLength + (block < shortBlocks ? 0 : 1);
    const blockData = data.slice(start, start + length);
    start += length;

    const ecc = remainder(blockData, generator);

    // A short block gets a placeholder so every block lines up, and the
    // placeholders are skipped below.
    if (block < shortBlocks) {
      blockData.push(0);
    }

    all.push([...blockData, ...ecc]);
  }

  const result: number[] = [];

  for (let index = 0; index <= shortLength; index++) {
    for (const [block, codewords] of all.entries()) {
      if (index !== shortLength - eccLength || block >= shortBlocks) {
        result.push(Number(codewords[index]));
      }
    }
  }

  return result;
}

function alignmentPositions(version: number, size: number) {
  if (version === 1) {
    return [];
  }

  const count = Math.floor(version / 7) + 2;
  const step = Math.floor((version * 8 + count * 3 + 5) / (count * 4 - 4)) * 2;
  const result = [6];

  for (let position = size - 7; result.length < count; position -= step) {
    result.splice(1, 0, position);
  }

  return result;
}

const masks: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

// Counts where a pattern is found in a line, overlapping ones included.
function count(line: string, pattern: string) {
  let result = 0;

  for (
    let index = line.indexOf(pattern);
    index !== -1;
    index = line.indexOf(pattern, index + 1)
  ) {
    result++;
  }

  return result;
}

// The penalty the standard gives a masked symbol, its modules by row and as
// "1" for dark. The lowest one wins.
function penalty(rows: string[]) {
  const size = rows.length;

  const columns = rows.map((_row, x) =>
    rows.map((row) => row.charAt(x)).join(''),
  );

  let result = 0;

  for (const line of [...rows, ...columns]) {
    // Five or more modules of a color in a row.
    for (const [run] of line.matchAll(/0{5,}|1{5,}/g)) {
      result += run.length - 2;
    }

    // A finder's 1:1:3:1:1 pattern with four light modules to one side. The
    // symbol's edge counts as light.
    const padded = `0000${line}0000`;

    result +=
      (count(padded, '00001011101') + count(padded, '10111010000')) * 40;
  }

  // Blocks of 2 by 2 modules of a color.
  for (const [y, next] of rows.slice(1).entries()) {
    const row = String(rows[y]);

    for (let x = 0; x < size - 1; x++) {
      const block = row.slice(x, x + 2) + next.slice(x, x + 2);

      if (block === '0000' || block === '1111') {
        result += 3;
      }
    }
  }

  // How far the share of dark modules is from half, in steps of 5%.
  const total = size * size;
  const dark = rows.join('').replaceAll('0', '').length;
  result += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;

  return result;
}

/**
 * Encodes text as a QR Code, at the smallest version that holds it at the
 * error correction level, and returns its modules by row, true for dark.
 * Throws a `RangeError` when the text is too long for any version.
 */
export default function encode(
  text: string,
  errorCorrection: ErrorCorrection,
): boolean[][] {
  const level = levels.indexOf(errorCorrection);
  const { bits: dataBits, count: characters, mode } = segment(text);

  let version = 1;
  let countBits = 0;

  for (; version <= 40; version++) {
    countBits = mode.countBits[version < 10 ? 0 : version < 27 ? 1 : 2];

    if (
      characters < 2 ** countBits &&
      4 + countBits + dataBits.length <= dataCodewords(version, level) * 8
    ) {
      break;
    }
  }

  if (version > 40) {
    throw new RangeError('The text is too long for a QR Code.');
  }

  // The mode, the count and the data, then a terminator of up to four 0s,
  // padding to a whole byte, and alternating pad bytes to fill the capacity.
  const capacity = dataCodewords(version, level) * 8;
  const bits: number[] = [];
  append(bits, mode.indicator, 4);
  append(bits, characters, countBits);
  bits.push(...dataBits);
  append(bits, 0, Math.min(4, capacity - bits.length));
  append(bits, 0, (8 - (bits.length % 8)) % 8);

  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) {
    append(bits, pad, 8);
  }

  const data: number[] = [];

  for (let index = 0; index < bits.length; index += 8) {
    data.push(Number.parseInt(bits.slice(index, index + 8).join(''), 2));
  }

  const codewords = interleave(data, version, level);

  // Modules by row and then column, in one array, as are which of them are
  // function patterns, which masks leave alone.
  const size = version * 4 + 17;
  const modules = Array.from({ length: size * size }, () => false);
  const isFunction = Array.from({ length: size * size }, () => false);

  const setFunction = (x: number, y: number, isDark: boolean) => {
    modules[y * size + x] = isDark;
    isFunction[y * size + x] = true;
  };

  // Timing patterns.
  for (let index = 0; index < size; index++) {
    setFunction(6, index, index % 2 === 0);
    setFunction(index, 6, index % 2 === 0);
  }

  // Finder patterns, with their separators.
  for (const [x, y] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ] as const) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const distance = Math.max(Math.abs(dx), Math.abs(dy));

        if (x + dx >= 0 && x + dx < size && y + dy >= 0 && y + dy < size) {
          setFunction(x + dx, y + dy, distance !== 2 && distance !== 4);
        }
      }
    }
  }

  // Alignment patterns, but for the three corners the finders are in.
  const positions = alignmentPositions(version, size);
  const last = positions.length - 1;

  for (const [row, y] of positions.entries()) {
    for (const [column, x] of positions.entries()) {
      const isFinder =
        (row === 0 && (column === 0 || column === last)) ||
        (row === last && column === 0);

      if (isFinder) {
        continue;
      }

      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          setFunction(
            x + dx,
            y + dy,
            Math.max(Math.abs(dx), Math.abs(dy)) !== 1,
          );
        }
      }
    }
  }

  const drawFormat = (mask: number) => {
    const formatData = (Number(levelBits[level]) << 3) | mask;
    let rest = formatData;

    for (let index = 0; index < 10; index++) {
      rest = (rest << 1) ^ ((rest >>> 9) * 0x5_37);
    }

    const format = ((formatData << 10) | rest) ^ 0x54_12;
    const bit = (index: number) => ((format >>> index) & 1) === 1;

    for (let index = 0; index <= 5; index++) {
      setFunction(8, index, bit(index));
    }

    setFunction(8, 7, bit(6));
    setFunction(8, 8, bit(7));
    setFunction(7, 8, bit(8));

    for (let index = 9; index < 15; index++) {
      setFunction(14 - index, 8, bit(index));
    }

    for (let index = 0; index < 8; index++) {
      setFunction(size - 1 - index, 8, bit(index));
    }

    for (let index = 8; index < 15; index++) {
      setFunction(8, size - 15 + index, bit(index));
    }

    // The dark module, always dark.
    setFunction(8, size - 8, true);
  };

  // Reserves the format information's modules before the data goes in.
  drawFormat(0);

  // Version information, from version 7.
  if (version >= 7) {
    let rest = version;

    for (let index = 0; index < 12; index++) {
      rest = (rest << 1) ^ ((rest >>> 11) * 0x1f_25);
    }

    const versionBits = (version << 12) | rest;

    for (let index = 0; index < 18; index++) {
      const isDark = ((versionBits >>> index) & 1) === 1;
      const a = size - 11 + (index % 3);
      const b = Math.floor(index / 3);

      setFunction(a, b, isDark);
      setFunction(b, a, isDark);
    }
  }

  // The codewords, in two-module-wide columns zigzagging up and down from the
  // right, skipping the vertical timing pattern.
  let bitIndex = 0;

  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) {
      right = 5;
    }

    for (let vertical = 0; vertical < size; vertical++) {
      for (let offset = 0; offset < 2; offset++) {
        const x = right - offset;
        const isUpward = ((right + 1) & 2) === 0;
        const y = isUpward ? size - 1 - vertical : vertical;

        if (!isFunction[y * size + x] && bitIndex < codewords.length * 8) {
          const codeword = Number(codewords[bitIndex >>> 3]);

          modules[y * size + x] =
            ((codeword >>> (7 - (bitIndex & 7))) & 1) === 1;

          bitIndex++;
        }
      }
    }
  }

  // Each mask in turn, keeping the one with the lowest penalty.
  let best: string[] = [];
  let bestPenalty = Infinity;

  for (const [index, mask] of masks.entries()) {
    drawFormat(index);

    const rows = Array.from({ length: size }, (_row, y) =>
      Array.from({ length: size }, (_column, x) => {
        const isDark = modules[y * size + x] === true;

        return (!isFunction[y * size + x] && mask(x, y) ? !isDark : isDark)
          ? '1'
          : '0';
      }).join(''),
    );

    const score = penalty(rows);

    if (score < bestPenalty) {
      best = rows;
      bestPenalty = score;
    }
  }

  return best.map((row) => [...row].map((module) => module === '1'));
}
