import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MCD1_DEFAULT_SAVE_KEY,
  MCD1_MAGIC_HEADER,
  aes256EcbEncrypt,
  decodeSaveFile,
  importSaveJson,
} from '../src/core/index.ts';

function encodeUtf16(text: string, littleEndian: boolean, withBom: boolean): Uint8Array {
  const bomLen = withBom ? 2 : 0;
  const out = new Uint8Array(bomLen + text.length * 2);
  if (withBom) {
    out[0] = littleEndian ? 0xff : 0xfe;
    out[1] = littleEndian ? 0xfe : 0xff;
  }
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    const offset = bomLen + i * 2;
    if (littleEndian) {
      out[offset] = code & 0xff;
      out[offset + 1] = (code >>> 8) & 0xff;
    } else {
      out[offset] = (code >>> 8) & 0xff;
      out[offset + 1] = code & 0xff;
    }
  }
  return out;
}

function concatBytes(...chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function wrapD001(plaintext: Uint8Array, padding: 'zero' | 'pkcs7' | 'none' = 'zero'): Uint8Array {
  const encrypted = aes256EcbEncrypt(plaintext, MCD1_DEFAULT_SAVE_KEY, padding);
  return concatBytes(MCD1_MAGIC_HEADER, encrypted);
}

test('valid UTF-8 save decodes strictly with lossyDecode falsy', () => {
  const encoder = new TextEncoder();
  const payload = encoder.encode('{"name":"英雄Steve","pet":"Wolf"}');
  const loaded = decodeSaveFile(payload, 'Hero.json');

  assert.equal(loaded.data.name, '英雄Steve');
  assert.equal(loaded.format.encoding, 'utf-8');
  assert.equal(Boolean(loaded.format.lossyDecode), false);
  assert.equal(loaded.format.lossyDecodeReason, undefined);

  const withBom = concatBytes(new Uint8Array([0xef, 0xbb, 0xbf]), payload);
  const loadedBom = decodeSaveFile(withBom, 'Hero.sav');
  assert.equal(loadedBom.format.hasBom, true);
  assert.equal(Boolean(loadedBom.format.lossyDecode), false);
  assert.equal(loadedBom.format.lossyDecodeReason, undefined);
});

test('valid UTF-16LE and UTF-16BE saves decode strictly with lossyDecode falsy', () => {
  const json = '{"name":"勇者","items":[]}';

  for (const [le, withBom, expectedEncoding] of [
    [true, true, 'utf-16le'],
    [true, false, 'utf-16le'],
    [false, true, 'utf-16be'],
    [false, false, 'utf-16be'],
  ] as const) {
    const bytes = encodeUtf16(json, le, withBom);
    const loaded = decodeSaveFile(bytes, 'Hero.sav');
    assert.equal(loaded.data.name, '勇者');
    assert.equal(loaded.format.encoding, expectedEncoding);
    assert.equal(loaded.format.hasBom, withBom);
    assert.equal(Boolean(loaded.format.lossyDecode), false);
    assert.equal(loaded.format.lossyDecodeReason, undefined);
  }
});

test('plain UTF-8 save with invalid byte sequences falls back safely and flags lossyDecode', () => {
  const encoder = new TextEncoder();

  // Case 1: standalone invalid byte 0xFF inside a JSON string value
  const with0xff = concatBytes(
    encoder.encode('{"name":"bad'),
    new Uint8Array([0xff]),
    encoder.encode('hero"}')
  );
  const loaded1 = decodeSaveFile(with0xff, 'Broken.json');
  assert.equal(loaded1.data.name, 'bad\uFFFDhero');
  assert.equal(loaded1.format.lossyDecode, true);
  assert.equal(typeof loaded1.format.lossyDecodeReason, 'string');
  assert.ok((loaded1.format.lossyDecodeReason?.length ?? 0) > 0);
  assert.match(loaded1.format.lossyDecodeReason!, /UTF-8/);

  // Case 2: truncated 3-byte UTF-8 sequence (0xE4 0xB8 missing continuation byte)
  const withTruncated = concatBytes(
    encoder.encode('{"name":"cut'),
    new Uint8Array([0xe4, 0xb8]),
    encoder.encode('end"}')
  );
  const loaded2 = decodeSaveFile(withTruncated, 'Truncated.sav');
  assert.equal(loaded2.data.name, 'cut\uFFFDend');
  assert.equal(loaded2.format.lossyDecode, true);
  assert.ok((loaded2.format.lossyDecodeReason?.length ?? 0) > 0);
});

test('plain UTF-16LE save with lone surrogate falls back safely and flags lossyDecode', () => {
  const bytes = encodeUtf16('{"name":"a\uD800b"}', true, true);
  const loaded = decodeSaveFile(bytes, 'LoneSurrogate.sav');

  assert.equal(loaded.format.encoding, 'utf-16le');
  assert.equal(loaded.data.name, 'a\uFFFDb');
  assert.equal(loaded.format.lossyDecode, true);
  assert.ok((loaded.format.lossyDecodeReason?.length ?? 0) > 0);
  assert.match(loaded.format.lossyDecodeReason!, /UTF-16LE/);
});

test('encrypted D001 save flags lossyDecode only when plaintext contains invalid UTF bytes', () => {
  const encoder = new TextEncoder();

  const validPlain = encoder.encode('{"name":"CleanHero","xp":100}');
  const validDat = wrapD001(validPlain, 'zero');
  const loadedValid = decodeSaveFile(validDat, 'CleanHero.dat');
  assert.equal(loadedValid.data.name, 'CleanHero');
  assert.equal(loadedValid.format.container, 'd001-aes-256-ecb');
  assert.equal(Boolean(loadedValid.format.lossyDecode), false);
  assert.equal(loadedValid.format.lossyDecodeReason, undefined);

  const badPlain = concatBytes(
    encoder.encode('{"name":"Corrupt'),
    new Uint8Array([0xff]),
    encoder.encode('","xp":100}')
  );
  const badDat = wrapD001(badPlain, 'zero');
  const loadedBad = decodeSaveFile(badDat, 'Corrupt.dat');
  assert.equal(loadedBad.data.name, 'Corrupt\uFFFD');
  assert.equal(loadedBad.data.xp, 100);
  assert.equal(loadedBad.format.container, 'd001-aes-256-ecb');
  assert.equal(loadedBad.format.lossyDecode, true);
  assert.equal(typeof loadedBad.format.lossyDecodeReason, 'string');
  assert.ok((loadedBad.format.lossyDecodeReason?.length ?? 0) > 0);
});

test('encrypted D001 prefers strict UTF decoding candidate over an earlier lossy candidate', () => {
  // UTF-16LE with BOM and trailing '\n' (0x0A 0x00) zero-padded to 16-byte block boundary:
  // - Length of '\uFEFF{"name":"ok"}\n' in UTF-16LE is 2 + 14*2 = 30 bytes -> 2 pad 0x00 bytes (total 32).
  // - There are 3 trailing 0x00 bytes (last byte of '\n' + 2 pad bytes).
  // - Candidate 1 trims all 3 trailing nulls (preserveNulls: true), yielding 29 bytes (odd UTF-16LE length),
  //   which throws in fatal: true and decodes lossily as '{"name":"ok"}\uFFFD' (hadConsoleTrailingData: true).
  // - Candidate 2 (preserveNulls: false) aligns null stripping to 2-byte UTF-16 units and decodes strictly.
  const utf16Bytes = encodeUtf16('{"name":"ok"}\n', true, true);
  assert.equal(utf16Bytes.length, 30);

  const dat = wrapD001(utf16Bytes, 'zero');
  const loaded = decodeSaveFile(dat, 'Utf16TrailingNewline.dat');

  assert.equal(loaded.format.container, 'd001-aes-256-ecb');
  assert.equal(loaded.format.encoding, 'utf-16le');
  assert.equal(loaded.format.hasBom, true);
  assert.equal(loaded.data.name, 'ok');
  assert.equal(Boolean(loaded.format.lossyDecode), false);
  assert.equal(loaded.format.lossyDecodeReason, undefined);
  assert.equal(loaded.format.hadConsoleTrailingData, false);
  assert.equal(loaded.format.trailingWhitespace, '\n');
});

test('importSaveJson preserves lossyDecode metadata from baseFormat', () => {
  const encoder = new TextEncoder();
  const broken = concatBytes(
    encoder.encode('{"name":"x'),
    new Uint8Array([0xff]),
    encoder.encode('"}')
  );
  const loaded = decodeSaveFile(broken, 'Broken.json');
  assert.equal(loaded.format.lossyDecode, true);

  const reimported = importSaveJson('{"name":"fixed"}', loaded.format);
  assert.equal(reimported.format.lossyDecode, true);
  assert.equal(reimported.format.lossyDecodeReason, loaded.format.lossyDecodeReason);

  const fresh = importSaveJson('{"name":"fresh"}');
  assert.equal(Boolean(fresh.format.lossyDecode), false);
  assert.equal(fresh.format.lossyDecodeReason, undefined);
});
