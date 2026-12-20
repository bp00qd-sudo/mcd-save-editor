/**
 * Pure-TypeScript, zero-dependency FIPS 197 AES-256-ECB implementation.
 *
 * Web Crypto API intentionally omits ECB mode, so this module provides a
 * self-contained browser- and Node-compatible AES-256 block cipher with
 * PKCS#7 and zero-padding helpers for Minecraft Dungeons 1 save files.
 */

const BLOCK_SIZE = 16;
const KEY_SIZE = 32;
const NK = 8; // 256-bit key = 8 32-bit words
const NB = 4; // AES block size = 4 32-bit words
const NR = 14; // AES-256 rounds

// Standard FIPS 197 forward S-box
const SBOX = new Uint8Array([
  0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76,
  0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0,
  0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15,
  0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75,
  0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84,
  0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf,
  0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8,
  0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2,
  0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73,
  0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb,
  0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5c, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79,
  0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08,
  0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xdd, 0x74, 0x1f, 0x4b, 0xbd, 0x8b, 0x8a,
  0x70, 0x3e, 0xb5, 0x66, 0x48, 0x03, 0xf6, 0x0e, 0x61, 0x35, 0x57, 0xb9, 0x86, 0xc1, 0x1d, 0x9e,
  0xe1, 0xf8, 0x98, 0x11, 0x69, 0xd9, 0x8e, 0x94, 0x9b, 0x1e, 0x87, 0xe9, 0xce, 0x55, 0x28, 0xdf,
  0x8c, 0xa1, 0x89, 0x0d, 0xbf, 0xe6, 0x42, 0x68, 0x41, 0x99, 0x2d, 0x0f, 0xb0, 0x54, 0xbb, 0x16,
]);

// Inverse S-box computed from SBOX
const INV_SBOX = new Uint8Array(256);
for (let i = 0; i < 256; i++) {
  INV_SBOX[SBOX[i]] = i;
}

// Round constants for AES-256 key expansion (1..7 are needed, extra entries harmless)
const RCON = new Uint8Array([0x00, 0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36]);

function xtime(x: number): number {
  return ((x << 1) ^ ((x & 0x80) ? 0x1b : 0x00)) & 0xff;
}

function gfMul(a: number, b: number): number {
  let res = 0;
  let aa = a & 0xff;
  let bb = b & 0xff;
  for (let i = 0; i < 8; i++) {
    if (bb & 1) res ^= aa;
    aa = xtime(aa);
    bb >>>= 1;
  }
  return res;
}

function validateKey(key: Uint8Array): void {
  if (key.length !== KEY_SIZE) {
    throw new Error(`AES-256 requires a ${KEY_SIZE}-byte key, got ${key.length} bytes.`);
  }
}

/**
 * Expands a 32-byte AES-256 key into 240 bytes (15 round keys of 16 bytes each).
 */
function expandKey256(key: Uint8Array): Uint8Array {
  validateKey(key);
  const totalWords = NB * (NR + 1); // 60 words = 240 bytes
  const expanded = new Uint8Array(totalWords * 4);
  expanded.set(key);

  const temp = new Uint8Array(4);
  let i = NK;
  while (i < totalWords) {
    const prevOffset = (i - 1) * 4;
    temp[0] = expanded[prevOffset];
    temp[1] = expanded[prevOffset + 1];
    temp[2] = expanded[prevOffset + 2];
    temp[3] = expanded[prevOffset + 3];

    if (i % NK === 0) {
      // RotWord + SubWord + Rcon
      const t0 = temp[0];
      temp[0] = SBOX[temp[1]] ^ RCON[i / NK];
      temp[1] = SBOX[temp[2]];
      temp[2] = SBOX[temp[3]];
      temp[3] = SBOX[t0];
    } else if (i % NK === 4) {
      // SubWord only (specific to AES-256)
      temp[0] = SBOX[temp[0]];
      temp[1] = SBOX[temp[1]];
      temp[2] = SBOX[temp[2]];
      temp[3] = SBOX[temp[3]];
    }

    const srcOffset = (i - NK) * 4;
    const dstOffset = i * 4;
    expanded[dstOffset] = expanded[srcOffset] ^ temp[0];
    expanded[dstOffset + 1] = expanded[srcOffset + 1] ^ temp[1];
    expanded[dstOffset + 2] = expanded[srcOffset + 2] ^ temp[2];
    expanded[dstOffset + 3] = expanded[srcOffset + 3] ^ temp[3];
    i++;
  }

  return expanded;
}

function addRoundKey(state: Uint8Array, roundKeys: Uint8Array, round: number): void {
  const offset = round * BLOCK_SIZE;
  for (let i = 0; i < BLOCK_SIZE; i++) {
    state[i] ^= roundKeys[offset + i];
  }
}

function subBytes(state: Uint8Array): void {
  for (let i = 0; i < BLOCK_SIZE; i++) {
    state[i] = SBOX[state[i]];
  }
}

function invSubBytes(state: Uint8Array): void {
  for (let i = 0; i < BLOCK_SIZE; i++) {
    state[i] = INV_SBOX[state[i]];
  }
}

// State is column-major (index = col * 4 + row)
function shiftRows(s: Uint8Array): void {
  let t: number;
  // Row 1: shift left by 1
  t = s[1];
  s[1] = s[5];
  s[5] = s[9];
  s[9] = s[13];
  s[13] = t;
  // Row 2: shift left by 2
  t = s[2];
  s[2] = s[10];
  s[10] = t;
  t = s[6];
  s[6] = s[14];
  s[14] = t;
  // Row 3: shift left by 3 (right by 1)
  t = s[15];
  s[15] = s[11];
  s[11] = s[7];
  s[7] = s[3];
  s[3] = t;
}

function invShiftRows(s: Uint8Array): void {
  let t: number;
  // Row 1: shift right by 1
  t = s[13];
  s[13] = s[9];
  s[9] = s[5];
  s[5] = s[1];
  s[1] = t;
  // Row 2: shift right by 2
  t = s[2];
  s[2] = s[10];
  s[10] = t;
  t = s[6];
  s[6] = s[14];
  s[14] = t;
  // Row 3: shift right by 3 (left by 1)
  t = s[3];
  s[3] = s[7];
  s[7] = s[11];
  s[11] = s[15];
  s[15] = t;
}

function mixColumns(s: Uint8Array): void {
  for (let c = 0; c < 4; c++) {
    const o = c * 4;
    const a0 = s[o];
    const a1 = s[o + 1];
    const a2 = s[o + 2];
    const a3 = s[o + 3];
    const t = a0 ^ a1 ^ a2 ^ a3;
    s[o] ^= t ^ xtime(a0 ^ a1);
    s[o + 1] ^= t ^ xtime(a1 ^ a2);
    s[o + 2] ^= t ^ xtime(a2 ^ a3);
    s[o + 3] ^= t ^ xtime(a3 ^ a0);
  }
}

function invMixColumns(s: Uint8Array): void {
  for (let c = 0; c < 4; c++) {
    const o = c * 4;
    const a0 = s[o];
    const a1 = s[o + 1];
    const a2 = s[o + 2];
    const a3 = s[o + 3];
    s[o] = gfMul(a0, 0x0e) ^ gfMul(a1, 0x0b) ^ gfMul(a2, 0x0d) ^ gfMul(a3, 0x09);
    s[o + 1] = gfMul(a0, 0x09) ^ gfMul(a1, 0x0e) ^ gfMul(a2, 0x0b) ^ gfMul(a3, 0x0d);
    s[o + 2] = gfMul(a0, 0x0d) ^ gfMul(a1, 0x09) ^ gfMul(a2, 0x0e) ^ gfMul(a3, 0x0b);
    s[o + 3] = gfMul(a0, 0x0b) ^ gfMul(a1, 0x0d) ^ gfMul(a2, 0x09) ^ gfMul(a3, 0x0e);
  }
}

function encryptBlock(state: Uint8Array, roundKeys: Uint8Array): void {
  addRoundKey(state, roundKeys, 0);
  for (let round = 1; round < NR; round++) {
    subBytes(state);
    shiftRows(state);
    mixColumns(state);
    addRoundKey(state, roundKeys, round);
  }
  subBytes(state);
  shiftRows(state);
  addRoundKey(state, roundKeys, NR);
}

function decryptBlock(state: Uint8Array, roundKeys: Uint8Array): void {
  addRoundKey(state, roundKeys, NR);
  for (let round = NR - 1; round >= 1; round--) {
    invShiftRows(state);
    invSubBytes(state);
    addRoundKey(state, roundKeys, round);
    invMixColumns(state);
  }
  invShiftRows(state);
  invSubBytes(state);
  addRoundKey(state, roundKeys, 0);
}

export type PaddingMode = 'pkcs7' | 'zero' | 'none';

/**
 * Applies PKCS#7 padding (always adds 1..16 bytes).
 */
export function padPkcs7(data: Uint8Array, blockSize: number = BLOCK_SIZE): Uint8Array {
  const padLen = blockSize - (data.length % blockSize);
  const out = new Uint8Array(data.length + padLen);
  out.set(data);
  out.fill(padLen, data.length);
  return out;
}

/**
 * Validates and removes PKCS#7 padding.
 */
export function unpadPkcs7(data: Uint8Array, blockSize: number = BLOCK_SIZE): Uint8Array {
  if (data.length === 0 || data.length % blockSize !== 0) {
    throw new Error(`Invalid PKCS#7 padded buffer length: ${data.length}`);
  }
  const padLen = data[data.length - 1];
  if (padLen < 1 || padLen > blockSize || padLen > data.length) {
    throw new Error(`Invalid PKCS#7 padding byte: 0x${padLen.toString(16).padStart(2, '0')}`);
  }
  for (let i = data.length - padLen; i < data.length; i++) {
    if (data[i] !== padLen) {
      throw new Error('Corrupted PKCS#7 padding bytes.');
    }
  }
  return data.slice(0, data.length - padLen);
}

/**
 * Checks whether a block-aligned buffer carries valid PKCS#7 padding without throwing.
 */
export function hasValidPkcs7Padding(data: Uint8Array, blockSize: number = BLOCK_SIZE): boolean {
  if (data.length === 0 || data.length % blockSize !== 0) {
    return false;
  }
  const padLen = data[data.length - 1];
  if (padLen < 1 || padLen > blockSize || padLen > data.length) {
    return false;
  }
  for (let i = data.length - padLen; i < data.length; i++) {
    if (data[i] !== padLen) {
      return false;
    }
  }
  return true;
}

/**
 * Pads a buffer with trailing 0x00 bytes to a multiple of blockSize.
 * If already block-aligned, leaves the length unchanged unless `alwaysPad` is true.
 */
export function padZero(
  data: Uint8Array,
  blockSize: number = BLOCK_SIZE,
  alwaysPad: boolean = false
): Uint8Array {
  const rem = data.length % blockSize;
  const padLen = rem === 0 ? (alwaysPad ? blockSize : 0) : blockSize - rem;
  if (padLen === 0) {
    return data.slice();
  }
  const out = new Uint8Array(data.length + padLen);
  out.set(data);
  return out;
}

/**
 * Strips trailing 0x00 bytes from a zero-padded buffer.
 */
export function unpadZero(data: Uint8Array): Uint8Array {
  let end = data.length;
  while (end > 0 && data[end - 1] === 0) {
    end--;
  }
  return data.slice(0, end);
}

/**
 * Encrypts plaintext bytes using AES-256-ECB.
 * Defaults to PKCS#7 padding (matches standard .NET / Node AES-256-ECB).
 */
export function aes256EcbEncrypt(
  plaintext: Uint8Array,
  key: Uint8Array,
  padding: PaddingMode = 'pkcs7'
): Uint8Array {
  const roundKeys = expandKey256(key);
  let padded: Uint8Array;
  if (padding === 'pkcs7') {
    padded = padPkcs7(plaintext, BLOCK_SIZE);
  } else if (padding === 'zero') {
    padded = padZero(plaintext, BLOCK_SIZE);
  } else {
    if (plaintext.length % BLOCK_SIZE !== 0) {
      throw new Error(
        `AES-256-ECB with padding='none' requires input length to be a multiple of ${BLOCK_SIZE}, got ${plaintext.length}.`
      );
    }
    padded = plaintext.slice();
  }

  const out = new Uint8Array(padded.length);
  const block = new Uint8Array(BLOCK_SIZE);
  for (let offset = 0; offset < padded.length; offset += BLOCK_SIZE) {
    block.set(padded.subarray(offset, offset + BLOCK_SIZE));
    encryptBlock(block, roundKeys);
    out.set(block, offset);
  }
  return out;
}

/**
 * Decrypts ciphertext bytes using AES-256-ECB.
 * Defaults to PKCS#7 unpadding; pass `padding: 'none'` to inspect raw decrypted bytes
 * (useful for auto-detecting padding style on real save files).
 */
export function aes256EcbDecrypt(
  ciphertext: Uint8Array,
  key: Uint8Array,
  padding: PaddingMode = 'pkcs7'
): Uint8Array {
  if (ciphertext.length % BLOCK_SIZE !== 0) {
    throw new Error(
      `AES-256-ECB ciphertext length must be a multiple of ${BLOCK_SIZE}, got ${ciphertext.length}.`
    );
  }
  const roundKeys = expandKey256(key);
  const out = new Uint8Array(ciphertext.length);
  const block = new Uint8Array(BLOCK_SIZE);
  for (let offset = 0; offset < ciphertext.length; offset += BLOCK_SIZE) {
    block.set(ciphertext.subarray(offset, offset + BLOCK_SIZE));
    decryptBlock(block, roundKeys);
    out.set(block, offset);
  }

  if (padding === 'pkcs7') {
    return unpadPkcs7(out, BLOCK_SIZE);
  }
  if (padding === 'zero') {
    return unpadZero(out);
  }
  return out;
}

/**
 * Helper to decode a hex string (spaces/0x prefix ignored) into a Uint8Array.
 */
export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/^0x/i, '').replace(/[\s:-]/g, '');
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) {
    throw new Error(`Invalid hex string: "${hex}"`);
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/**
 * Helper to encode a Uint8Array into a lowercase hex string.
 */
export function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}
