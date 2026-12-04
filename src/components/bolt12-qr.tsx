import { useMemo } from "react";

// Zero-dependency ISO/IEC 18004 QR Code (Version 5-L, 37x37, up to 106 UTF-8 bytes)
const SIZE = 37;
const DATA_CODEWORDS = 108;
const EC_CODEWORDS = 26;
const FORMAT_BITS_L_MASK0 = 0b111011111000100; // EC=L (01), Mask=0 (000), XOR 0x5412

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsEncode(data: Uint8Array, ecLen: number): Uint8Array {
  let gen = new Uint8Array([1]);
  for (let i = 0; i < ecLen; i++) {
    const next = new Uint8Array(gen.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], factor);
    }
    gen = next;
  }
  const rem = new Uint8Array(ecLen);
  for (const byte of data) {
    const lead = byte ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecLen - 1] = 0;
    if (lead !== 0) {
      for (let j = 0; j < ecLen; j++) rem[j] ^= gfMul(gen[j + 1], lead);
    }
  }
  return rem;
}

function buildQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text).slice(0, DATA_CODEWORDS - 2);
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  for (let i = 0; i < 4 && bits.length < DATA_CODEWORDS * 8; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(DATA_CODEWORDS);
  for (let i = 0; i < bits.length / 8; i++) {
    let v = 0;
    for (let b = 0; b < 8; b++) v = (v << 1) | bits[i * 8 + b];
    data[i] = v;
  }
  const pads = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < DATA_CODEWORDS; i++, p++) data[i] = pads[p & 1];

  const ec = rsEncode(data, EC_CODEWORDS);
  const all = new Uint8Array(DATA_CODEWORDS + EC_CODEWORDS);
  all.set(data, 0);
  all.set(ec, DATA_CODEWORDS);

  const grid: boolean[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));
  const reserved: boolean[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));

  const setFn = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return;
    grid[r][c] = dark;
    reserved[r][c] = true;
  };

  const placeFinder = (tr: number, tc: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark =
          inOuter &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFn(tr + dr, tc + dc, dark);
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, SIZE - 7);
  placeFinder(SIZE - 7, 0);

  // Alignment pattern at (30, 30) for Version 5
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
      setFn(30 + dr, 30 + dc, dark);
    }
  }

  // Timing patterns
  for (let i = 8; i < SIZE - 8; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }

  // Reserve format info + dark module
  setFn(4 * 5 + 9, 8, true);
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][SIZE - 1 - i] = true;
    reserved[SIZE - 1 - i][8] = true;
  }

  // Place data + EC bits in standard upward/downward zigzag with mask 0 ((r + c) % 2 === 0)
  let bitIdx = 0;
  let upward = true;
  for (let col = SIZE - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < SIZE; step++) {
      const row = upward ? SIZE - 1 - step : step;
      for (const c of [col, col - 1]) {
        if (reserved[row][c]) continue;
        const bit =
          bitIdx < all.length * 8 ? (all[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1 : 0;
        bitIdx++;
        grid[row][c] = (bit ^ ((row + c) % 2 === 0 ? 1 : 0)) === 1;
      }
    }
    upward = !upward;
  }

  // Write format info bits (MSB = bit 14)
  const fmt = (i: number) => ((FORMAT_BITS_L_MASK0 >> i) & 1) === 1;
  const f1Rows = [0, 1, 2, 3, 4, 5, 7, 8, 8, 8, 8, 8, 8, 8, 8];
  const f1Cols = [8, 8, 8, 8, 8, 8, 8, 8, 7, 5, 4, 3, 2, 1, 0];
  for (let i = 0; i < 15; i++) grid[f1Rows[i]][f1Cols[i]] = fmt(i);
  for (let i = 0; i < 8; i++) grid[8][SIZE - 1 - i] = fmt(i);
  for (let i = 8; i < 15; i++) grid[SIZE - 15 + i][8] = fmt(i);

  return grid;
}

export function Bolt12Qr({
  value,
  size = 176,
  label = "BOLT 12 offer QR code",
}: {
  value: string;
  size?: number;
  label?: string;
}) {
  const path = useMemo(() => {
    const matrix = buildQrMatrix(value);
    const cmds: string[] = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (matrix[r][c]) cmds.push(`M${c + 2},${r + 2}h1v1h-1z`);
      }
    }
    return cmds.join("");
  }, [value]);

  const view = SIZE + 4;
  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`0 0 ${view} ${view}`}
      shapeRendering="crispEdges"
      className="rounded-lg bg-white border border-border"
    >
      <rect width={view} height={view} fill="#FFFFFF" />
      <path d={path} fill="#101A15" />
    </svg>
  );
}
