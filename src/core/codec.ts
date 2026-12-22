/**
 * Minecraft Dungeons 1 save file decoder / encoder.
 *
 * Verified format (PC `D001` `.dat`, tested against MCDSaveEdit `Blank.dat`):
 * - 8-byte header: `44 30 30 31 00 00 00 00` ("D001\0\0\0\0")
 * - Cipher: AES-256-ECB (no IV, no compression)
 * - Key (32 bytes): `5CEB9D0AEBB95AC0270B0AF6753DFC0EE3E68BB69479020F2430E2EA002BD4C9`
 * - Padding: Zero-byte padding (`0x00`), stopping at the first `0x00` byte on UTF-8 decrypt
 *   (matches `DungeonTools.SaveFileHandler.RemoveTrailingZeroes`).
 * - Console edge case (`ProfileParser.cs`): PS4/Switch saves may have duplicate trailing text
 *   after the first balanced `{ ... }` JSON object; extract cleanly while recording it.
 * - Unencrypted raw JSON `.dat` / `.json` saves (UTF-8, UTF-8 BOM, UTF-16LE, UTF-16BE).
 */

import {
  aes256EcbDecrypt,
  aes256EcbEncrypt,
  hasValidPkcs7Padding,
  hexToBytes,
  type PaddingMode,
} from './aes.ts';
import type {
  LoadedSave,
  McdSaveData,
  McdTextEncoding,
  SaveFormatInfo,
} from './types.ts';

/** Standard 8-byte PC encrypted save magic header: ASCII "D001" + 4 zero bytes. */
export const MCD1_MAGIC_HEADER = new Uint8Array([0x44, 0x30, 0x30, 0x31, 0x00, 0x00, 0x00, 0x00]);
const MCD1_MAGIC_PREFIX = new Uint8Array([0x44, 0x30, 0x30, 0x31]); // "D001"

/** Verified PC MCD1 AES-256-ECB save encryption key (hex). */
export const MCD1_SAVE_KEY_HEX =
  '5CEB9D0AEBB95AC0270B0AF6753DFC0EE3E68BB69479020F2430E2EA002BD4C9';

/** Default 32-byte PC MCD1 AES-256-ECB save encryption key. */
export const MCD1_DEFAULT_SAVE_KEY: Uint8Array = hexToBytes(MCD1_SAVE_KEY_HEX);

/** Known AES-256-ECB keys tried automatically when decoding `D001` `.dat` saves. */
export const MCD1_KNOWN_SAVE_KEYS: ReadonlyArray<Uint8Array> = [MCD1_DEFAULT_SAVE_KEY];

export interface DecodeOptions {
  /** Original file name (used only for metadata/display). */
  fileName?: string;
  /** Optional explicit 32-byte AES-256 key to try first for encrypted `.dat` files. */
  key?: Uint8Array;
}

function toUint8Array(input: ArrayBuffer | Uint8Array): Uint8Array {
  if (input instanceof Uint8Array) {
    return input;
  }
  return new Uint8Array(input);
}

function startsWithBytes(haystack: Uint8Array, needle: Uint8Array): boolean {
  if (haystack.length < needle.length) {
    return false;
  }
  for (let i = 0; i < needle.length; i++) {
    if (haystack[i] !== needle[i]) {
      return false;
    }
  }
  return true;
}

/**
 * Detects whether a raw byte slice starts with the MCD1 `D001` encrypted save magic.
 */
export function isEncryptedD001Save(bytes: Uint8Array): boolean {
  return bytes.length >= 24 && startsWithBytes(bytes, MCD1_MAGIC_PREFIX);
}

function detectBom(bytes: Uint8Array): { encoding: McdTextEncoding; bomLength: number } | null {
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return { encoding: 'utf-8', bomLength: 3 };
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return { encoding: 'utf-16le', bomLength: 2 };
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return { encoding: 'utf-16be', bomLength: 2 };
  }
  return null;
}

function guessEncodingWithoutBom(bytes: Uint8Array): McdTextEncoding {
  if (bytes.length >= 2) {
    if (bytes[0] === 0x7b && bytes[1] === 0x00) {
      return 'utf-16le';
    }
    if (bytes[0] === 0x00 && bytes[1] === 0x7b) {
      return 'utf-16be';
    }
    const sampleLen = Math.min(bytes.length, 64);
    let evenNulls = 0;
    let oddNulls = 0;
    for (let i = 0; i < sampleLen; i++) {
      if (bytes[i] === 0) {
        if (i % 2 === 0) evenNulls++;
        else oddNulls++;
      }
    }
    if (oddNulls > sampleLen / 4 && evenNulls === 0) return 'utf-16le';
    if (evenNulls > sampleLen / 4 && oddNulls === 0) return 'utf-16be';
  }
  return 'utf-8';
}

interface DecodedTextResult {
  text: string;
  lossyDecode: boolean;
  lossyDecodeReason?: string;
}

function decodeTextBytes(bytes: Uint8Array, encoding: McdTextEncoding): DecodedTextResult {
  try {
    const strictDecoder = new TextDecoder(encoding, { fatal: true });
    return {
      text: strictDecoder.decode(bytes),
      lossyDecode: false,
    };
  } catch (err) {
    const fallbackDecoder = new TextDecoder(encoding, { fatal: false });
    const detail = err instanceof Error ? err.message : String(err);
    return {
      text: fallbackDecoder.decode(bytes),
      lossyDecode: true,
      lossyDecodeReason: `检测到无效的 ${encoding.toUpperCase()} 字节序列，已回退为替换字符 (U+FFFD) 解码（${detail}）。直接导出可能损坏原始数据。`,
    };
  }
}

function encodeTextBytes(text: string, encoding: McdTextEncoding, includeBom: boolean): Uint8Array {
  if (encoding === 'utf-8') {
    const body = new TextEncoder().encode(text);
    if (!includeBom) return body;
    const out = new Uint8Array(3 + body.length);
    out[0] = 0xef;
    out[1] = 0xbb;
    out[2] = 0xbf;
    out.set(body, 3);
    return out;
  }

  // Manual UTF-16 encoding keeps us 100% browser- and Node-compatible (TextEncoder only emits UTF-8)
  const isLE = encoding === 'utf-16le';
  const bomLen = includeBom ? 2 : 0;
  const out = new Uint8Array(bomLen + text.length * 2);
  if (includeBom) {
    out[0] = isLE ? 0xff : 0xfe;
    out[1] = isLE ? 0xfe : 0xff;
  }
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    const offset = bomLen + i * 2;
    if (isLE) {
      out[offset] = code & 0xff;
      out[offset + 1] = (code >>> 8) & 0xff;
    } else {
      out[offset] = (code >>> 8) & 0xff;
      out[offset + 1] = code & 0xff;
    }
  }
  return out;
}

function countTrailingNulls(bytes: Uint8Array): number {
  let count = 0;
  for (let i = bytes.length - 1; i >= 0 && bytes[i] === 0; i--) {
    count++;
  }
  return count;
}

/**
 * Truncates a decrypted UTF-8 buffer at the first 0x00 byte, matching
 * `DungeonTools.SaveFileHandler.RemoveTrailingZeroes` (AES zero-pad can leave
 * trailing null bytes or post-null junk bytes on PC saves).
 */
export function stripAtFirstNull(bytes: Uint8Array): Uint8Array {
  const idx = bytes.indexOf(0x00);
  return idx >= 0 ? bytes.subarray(0, idx) : bytes;
}

/**
 * Extracts the first complete balanced `{ ... }` JSON object from `text`,
 * respecting JSON string literals and backslash escapes.
 * Handles PS4/Switch console saves that append duplicate data after the root object.
 */
export function extractFirstJsonObject(text: string): {
  json: string;
  trailingSuffix: string;
  hadTrailingData: boolean;
} {
  // Strip ASCII control chars other than \t, \r, \n at start if any
  let start = -1;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') {
      start = i;
      break;
    }
  }
  if (start === -1) {
    throw new Error('Decoded payload does not contain a JSON object ("{").');
  }

  let depth = 0;
  let inString = false;
  let escaped = false;
  let end = -1;

  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }

  if (end === -1) {
    throw new Error('Unbalanced JSON braces in save payload.');
  }

  const json = text.slice(start, end + 1);
  const rest = text.slice(end + 1);
  const hasNonWhitespace = rest.trim().length > 0;

  return {
    json,
    trailingSuffix: hasNonWhitespace ? rest : '',
    hadTrailingData: hasNonWhitespace,
  };
}

function detectLineEnding(jsonText: string): '\n' | '\r\n' {
  return jsonText.includes('\r\n') ? '\r\n' : '\n';
}

function detectJsonIndent(jsonText: string): number | string {
  const match = jsonText.match(/^\{[ \t]*\r?\n([ \t]+)\S/);
  if (!match) {
    return 0;
  }
  const ws = match[1];
  if (ws.includes('\t')) {
    return '\t';
  }
  return ws.length;
}

function detectTrailingWhitespace(jsonText: string): string {
  const match = jsonText.match(/(\s*)$/);
  return match ? match[1] : '';
}

function parseJsonPayload(
  rawBytes: Uint8Array,
  options: { preserveNulls?: boolean } = {}
): {
  data: McdSaveData;
  rawJson: string;
  encoding: McdTextEncoding;
  hasBom: boolean;
  trailingNullBytes: number;
  jsonIndent: number | string;
  trailingWhitespace: string;
  lineEnding: '\n' | '\r\n';
  trailingRawSuffix?: string;
  hadConsoleTrailingData?: boolean;
  lossyDecode?: boolean;
  lossyDecodeReason?: string;
} {
  const bomInfo = detectBom(rawBytes);
  const encoding = bomInfo ? bomInfo.encoding : guessEncodingWithoutBom(rawBytes);
  const hasBom = bomInfo !== null;
  const contentStart = bomInfo ? bomInfo.bomLength : 0;

  let trailingNullBytes = 0;
  let sliceEnd = rawBytes.length;
  if (!options.preserveNulls) {
    const unit = encoding === 'utf-8' ? 1 : 2;
    const rawNulls = countTrailingNulls(rawBytes.subarray(contentStart));
    const alignedNulls = rawNulls - (rawNulls % unit);
    if (alignedNulls > 0) {
      trailingNullBytes = alignedNulls;
      sliceEnd = rawBytes.length - alignedNulls;
    }
  }

  const decodedText = decodeTextBytes(rawBytes.subarray(contentStart, sliceEnd), encoding);
  const fullText = decodedText.text;
  const trimmed = fullText.trim();
  if (!trimmed.startsWith('{')) {
    throw new Error('Decoded payload does not start with a JSON object ("{").');
  }

  let textToParse = fullText;
  let trailingRawSuffix: string | undefined;
  let hadConsoleTrailingData = false;
  let parsed: unknown;

  try {
    parsed = JSON.parse(fullText);
  } catch (initialErr) {
    // Console edge case (PS4/Switch): try extracting the first balanced { ... } object
    try {
      const extracted = extractFirstJsonObject(fullText);
      // Strip stray control chars except tab/CR/LF if needed
      const cleaned = extracted.json.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
      parsed = JSON.parse(cleaned);
      textToParse = cleaned;
      if (extracted.hadTrailingData) {
        trailingRawSuffix = extracted.trailingSuffix;
        hadConsoleTrailingData = true;
      }
    } catch {
      throw new Error(
        `Invalid JSON in save payload: ${initialErr instanceof Error ? initialErr.message : String(initialErr)}`
      );
    }
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Save file JSON root must be an object.');
  }

  return {
    data: parsed as McdSaveData,
    rawJson: textToParse,
    encoding,
    hasBom,
    trailingNullBytes,
    jsonIndent: detectJsonIndent(textToParse),
    trailingWhitespace: hadConsoleTrailingData ? '' : detectTrailingWhitespace(fullText),
    lineEnding: detectLineEnding(textToParse),
    trailingRawSuffix,
    hadConsoleTrailingData,
    ...(decodedText.lossyDecode
      ? {
          lossyDecode: true,
          lossyDecodeReason: decodedText.lossyDecodeReason,
        }
      : {}),
  };
}

function tryDecodeEncryptedWithKey(
  payloadBytes: Uint8Array,
  headerBytes: Uint8Array,
  footerBytes: Uint8Array | undefined,
  key: Uint8Array,
  originalByteLength: number,
  fileName?: string
): LoadedSave | null {
  if (payloadBytes.length === 0 || payloadBytes.length % 16 !== 0) {
    return null;
  }

  let rawPlaintext: Uint8Array;
  try {
    rawPlaintext = aes256EcbDecrypt(payloadBytes, key, 'none');
  } catch {
    return null;
  }

  // MCD1 PC saves strictly use zero-byte padding (strip at first 0x00 for UTF-8).
  // Try zero-padding FIRST, then PKCS#7, then none.
  const candidates: Array<{ padding: PaddingMode; bytes: Uint8Array; preserveNulls: boolean }> = [];

  const firstNull = rawPlaintext.indexOf(0x00);
  const trailingNulls = countTrailingNulls(rawPlaintext);

  if (firstNull > 0 && rawPlaintext[0] === 0x7b /* '{' */) {
    // Standard PC UTF-8 save: stop cleanly at first 0x00 byte
    candidates.push({
      padding: 'zero',
      bytes: rawPlaintext.subarray(0, firstNull),
      preserveNulls: true,
    });
  } else if (trailingNulls > 0 && trailingNulls < rawPlaintext.length) {
    candidates.push({
      padding: 'zero',
      bytes: rawPlaintext.subarray(0, rawPlaintext.length - trailingNulls),
      preserveNulls: true,
    });
  }

  if (hasValidPkcs7Padding(rawPlaintext, 16)) {
    const padLen = rawPlaintext[rawPlaintext.length - 1];
    candidates.push({
      padding: 'pkcs7',
      bytes: rawPlaintext.subarray(0, rawPlaintext.length - padLen),
      preserveNulls: false,
    });
  }

  candidates.push({
    padding: 'zero',
    bytes: rawPlaintext,
    preserveNulls: false,
  });

  candidates.push({
    padding: 'none',
    bytes: rawPlaintext,
    preserveNulls: false,
  });

  let firstLossyResult: LoadedSave | null = null;

  for (const candidate of candidates) {
    try {
      const parsed = parseJsonPayload(candidate.bytes, { preserveNulls: candidate.preserveNulls });
      const paddingLabel =
        candidate.padding === 'zero'
          ? 'zero-pad'
          : candidate.padding === 'pkcs7'
            ? 'PKCS#7'
            : 'aligned';
      const format: SaveFormatInfo = {
        container: 'd001-aes-256-ecb',
        fileName,
        originalByteLength,
        headerBytes: headerBytes.slice(),
        cipher: 'aes-256-ecb',
        key: key.slice(),
        padding: candidate.padding,
        encoding: parsed.encoding,
        hasBom: parsed.hasBom,
        jsonIndent: parsed.jsonIndent,
        trailingWhitespace: parsed.trailingWhitespace,
        trailingNullBytes: candidate.padding === 'zero' ? 0 : parsed.trailingNullBytes,
        lineEnding: parsed.lineEnding,
        footerBytes: footerBytes && footerBytes.length > 0 ? footerBytes.slice() : undefined,
        trailingRawSuffix: parsed.trailingRawSuffix,
        hadConsoleTrailingData: parsed.hadConsoleTrailingData,
        ...(parsed.lossyDecode
          ? {
              lossyDecode: true,
              lossyDecodeReason: parsed.lossyDecodeReason,
            }
          : {}),
        formatLabel: `D001 加密 .dat (${paddingLabel})`,
      };
      const result: LoadedSave = {
        data: parsed.data,
        format,
        rawJson: parsed.rawJson,
      };
      if (!parsed.lossyDecode) {
        return result;
      }
      if (!firstLossyResult) {
        firstLossyResult = result;
      }
    } catch {
      // Try next padding candidate
    }
  }

  return firstLossyResult;
}

/**
 * Decodes a Minecraft Dungeons 1 save file from binary bytes.
 * Auto-detects encrypted PC `D001` `.dat` saves and raw JSON `.dat`/`.json` files
 * in UTF-8, UTF-16LE, or UTF-16BE (with or without BOM).
 */
export function decodeSaveFile(
  buffer: ArrayBuffer | Uint8Array,
  fileNameOrOptions?: string | DecodeOptions
): LoadedSave {
  const bytes = toUint8Array(buffer);
  const options: DecodeOptions =
    typeof fileNameOrOptions === 'string'
      ? { fileName: fileNameOrOptions }
      : (fileNameOrOptions ?? {});

  if (bytes.length === 0) {
    throw new Error('存档文件为空 (0 字节)。');
  }

  if (isEncryptedD001Save(bytes)) {
    const headerLen = 8;
    const headerBytes = bytes.subarray(0, headerLen);
    const bodyLen = bytes.length - headerLen;
    const alignedLen = bodyLen - (bodyLen % 16);
    const payloadBytes = bytes.subarray(headerLen, headerLen + alignedLen);
    const footerBytes =
      alignedLen < bodyLen ? bytes.subarray(headerLen + alignedLen) : undefined;

    const candidateKeys: Uint8Array[] = [];
    if (options.key) {
      candidateKeys.push(options.key);
    }
    for (const k of MCD1_KNOWN_SAVE_KEYS) {
      candidateKeys.push(k);
    }

    let firstLossyDecoded: LoadedSave | null = null;
    for (const key of candidateKeys) {
      const decoded = tryDecodeEncryptedWithKey(
        payloadBytes,
        headerBytes,
        footerBytes,
        key,
        bytes.length,
        options.fileName
      );
      if (decoded) {
        if (!decoded.format.lossyDecode) {
          return decoded;
        }
        if (!firstLossyDecoded) {
          firstLossyDecoded = decoded;
        }
      }
    }
    if (firstLossyDecoded) {
      return firstLossyDecoded;
    }

    throw new Error(
      '检测到 D001 加密存档，但解密失败。请确认文件未损坏，或使用正确的 AES-256 密钥。'
    );
  }

  // Fallback: unencrypted raw JSON (.dat / .json)
  const parsed = parseJsonPayload(bytes);
  const container: SaveFormatInfo['container'] =
    parsed.encoding === 'utf-16le'
      ? 'raw-json-utf16le'
      : parsed.encoding === 'utf-16be'
        ? 'raw-json-utf16be'
        : 'raw-json-utf8';

  const isSav = options.fileName?.toLowerCase().endsWith('.sav') ?? false;
  const label = isSav
    ? parsed.encoding === 'utf-8'
      ? parsed.hasBom
        ? '明文 .sav (UTF-8 BOM)'
        : '明文 .sav (UTF-8)'
      : `明文 .sav (${parsed.encoding.toUpperCase()})`
    : parsed.encoding === 'utf-8'
      ? parsed.hasBom
        ? '明文 JSON (UTF-8 BOM)'
        : '明文 JSON (UTF-8)'
      : `明文 JSON (${parsed.encoding.toUpperCase()})`;

  return {
    data: parsed.data,
    rawJson: parsed.rawJson,
    format: {
      container,
      fileName: options.fileName,
      originalByteLength: bytes.length,
      encoding: parsed.encoding,
      hasBom: parsed.hasBom,
      jsonIndent: parsed.jsonIndent,
      trailingWhitespace: parsed.trailingWhitespace,
      trailingNullBytes: parsed.trailingNullBytes,
      lineEnding: parsed.lineEnding,
      trailingRawSuffix: parsed.trailingRawSuffix,
      hadConsoleTrailingData: parsed.hadConsoleTrailingData,
      ...(parsed.lossyDecode
        ? {
            lossyDecode: true,
            lossyDecodeReason: parsed.lossyDecodeReason,
          }
        : {}),
      formatLabel: label,
    },
  };
}

function serializeWithFormat(data: McdSaveData, format: SaveFormatInfo): string {
  const indent = format.jsonIndent === 0 ? undefined : format.jsonIndent;
  let json = JSON.stringify(data, null, indent);
  if (format.lineEnding === '\r\n' && indent !== undefined) {
    json = json.replace(/\n/g, '\r\n');
  }
  if (format.trailingWhitespace) {
    json += format.trailingWhitespace;
  }
  return json;
}

/**
 * Re-encodes `McdSaveData` faithfully back to the original binary format described by `format`.
 */
export function encodeSaveFile(data: McdSaveData, format: SaveFormatInfo): Uint8Array {
  const jsonText = serializeWithFormat(data, format);
  let payload = encodeTextBytes(jsonText, format.encoding, format.hasBom);

  if (format.trailingNullBytes > 0) {
    const withNulls = new Uint8Array(payload.length + format.trailingNullBytes);
    withNulls.set(payload);
    payload = withNulls;
  }

  if (format.container === 'd001-aes-256-ecb') {
    const key = format.key ?? MCD1_DEFAULT_SAVE_KEY;
    const header = format.headerBytes ?? MCD1_MAGIC_HEADER;
    // Verified PC MCD1 standard padding is zero-byte padding (0x00)
    const padding: PaddingMode = format.padding ?? 'zero';

    let toEncrypt = payload;
    if (padding === 'none' && toEncrypt.length % 16 !== 0) {
      const rem = 16 - (toEncrypt.length % 16);
      const extended = new Uint8Array(toEncrypt.length + rem);
      extended.set(toEncrypt);
      toEncrypt = extended;
    }

    const encrypted = aes256EcbEncrypt(toEncrypt, key, padding);
    const footer = format.footerBytes ?? new Uint8Array(0);
    const out = new Uint8Array(header.length + encrypted.length + footer.length);
    out.set(header, 0);
    out.set(encrypted, header.length);
    if (footer.length > 0) {
      out.set(footer, header.length + encrypted.length);
    }
    return out;
  }

  return payload;
}

/**
 * Exports `McdSaveData` as cleanly formatted UTF-8 JSON for inspection or backup.
 */
export function exportSaveJson(data: McdSaveData, indent: number | string = 2): string {
  return JSON.stringify(data, null, indent);
}

/**
 * Creates a default `SaveFormatInfo` for encrypted PC MCD1 `D001` `.dat` output.
 */
export function createDefaultD001Format(fileName?: string): SaveFormatInfo {
  return {
    container: 'd001-aes-256-ecb',
    fileName,
    originalByteLength: 0,
    headerBytes: MCD1_MAGIC_HEADER.slice(),
    cipher: 'aes-256-ecb',
    key: MCD1_DEFAULT_SAVE_KEY.slice(),
    padding: 'zero',
    encoding: 'utf-8',
    hasBom: false,
    jsonIndent: 0,
    trailingWhitespace: '',
    trailingNullBytes: 0,
    lineEnding: '\n',
    formatLabel: 'D001 加密 .dat (zero-pad)',
  };
}

/**
 * Creates a default `SaveFormatInfo` for plain JSON saves (or custom templates).
 */
export function createDefaultJsonFormat(fileName?: string): SaveFormatInfo {
  return {
    container: 'raw-json-utf8',
    fileName,
    originalByteLength: 0,
    encoding: 'utf-8',
    hasBom: false,
    jsonIndent: 2,
    trailingWhitespace: '',
    trailingNullBytes: 0,
    lineEnding: '\n',
    formatLabel: '明文 JSON (UTF-8)',
  };
}

/**
 * Parses raw JSON text back into a `LoadedSave`, optionally preserving an existing `SaveFormatInfo`
 * so users can edit JSON text and still export back to the original encrypted `.dat` format.
 */
export function importSaveJson(jsonText: string, baseFormat?: SaveFormatInfo): LoadedSave {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    throw new Error(
      `JSON 语法错误: ${err instanceof Error ? err.message : String(err)}`
    );
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('存档 JSON 根节点必须是对象 ({ ... })。');
  }

  const format: SaveFormatInfo = baseFormat
    ? {
        ...baseFormat,
        headerBytes: baseFormat.headerBytes?.slice(),
        key: baseFormat.key?.slice(),
        footerBytes: baseFormat.footerBytes?.slice(),
      }
    : {
        ...createDefaultJsonFormat(),
        originalByteLength: new TextEncoder().encode(jsonText).length,
        jsonIndent: detectJsonIndent(jsonText),
        trailingWhitespace: detectTrailingWhitespace(jsonText),
        lineEnding: detectLineEnding(jsonText),
      };

  return {
    data: parsed as McdSaveData,
    format,
    rawJson: jsonText,
  };
}
