import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import {
  aes256EcbDecrypt,
  aes256EcbEncrypt,
  bytesToHex,
  hasValidPkcs7Padding,
  hexToBytes,
  padPkcs7,
  padZero,
  unpadPkcs7,
  unpadZero,
} from '../src/core/aes.ts';

function nodeEncryptEcb(plaintext: Uint8Array, key: Uint8Array, autoPadding: boolean): Uint8Array {
  const cipher = crypto.createCipheriv('aes-256-ecb', key, null);
  cipher.setAutoPadding(autoPadding);
  return new Uint8Array(Buffer.concat([cipher.update(plaintext), cipher.final()]));
}

function nodeDecryptEcb(ciphertext: Uint8Array, key: Uint8Array, autoPadding: boolean): Uint8Array {
  const decipher = crypto.createDecipheriv('aes-256-ecb', key, null);
  decipher.setAutoPadding(autoPadding);
  return new Uint8Array(Buffer.concat([decipher.update(ciphertext), decipher.final()]));
}

test('FIPS 197 Appendix C.3 AES-256 single-block vector', () => {
  const key = hexToBytes('000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f');
  const plaintext = hexToBytes('00112233445566778899aabbccddeeff');
  const expected = '8ea2b7ca516745bfeafc49904b496089';

  const encrypted = aes256EcbEncrypt(plaintext, key, 'none');
  assert.equal(bytesToHex(encrypted), expected);

  const decrypted = aes256EcbDecrypt(encrypted, key, 'none');
  assert.equal(bytesToHex(decrypted), bytesToHex(plaintext));

  // Cross-check against node:crypto
  assert.equal(bytesToHex(encrypted), bytesToHex(nodeEncryptEcb(plaintext, key, false)));
  assert.equal(bytesToHex(decrypted), bytesToHex(nodeDecryptEcb(encrypted, key, false)));
});

test('Pure-TS AES-256-ECB matches node:crypto across PKCS#7 edge lengths', () => {
  const lengths = [0, 1, 2, 7, 15, 16, 17, 31, 32, 33, 48, 255, 1024, 4099];
  const keys = [
    new Uint8Array(32).fill(0x00),
    new Uint8Array(32).fill(0xff),
    crypto.randomBytes(32),
    crypto.randomBytes(32),
  ];

  for (const key of keys) {
    for (const len of lengths) {
      const plaintext = new Uint8Array(crypto.randomBytes(len));
      const tsEnc = aes256EcbEncrypt(plaintext, key, 'pkcs7');
      const nodeEnc = nodeEncryptEcb(plaintext, key, true);
      assert.deepEqual(tsEnc, nodeEnc, `Encrypt mismatch for length=${len}`);

      const tsDec = aes256EcbDecrypt(nodeEnc, key, 'pkcs7');
      const nodeDec = nodeDecryptEcb(tsEnc, key, true);
      assert.deepEqual(tsDec, plaintext, `TS decrypt mismatch for length=${len}`);
      assert.deepEqual(nodeDec, plaintext, `Node decrypt mismatch for length=${len}`);
    }
  }
});

test('Zero padding and unpadding helpers handle block-aligned and unaligned buffers', () => {
  const key = new Uint8Array(crypto.randomBytes(32));
  for (const len of [0, 1, 15, 16, 17, 32, 50]) {
    const raw = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      raw[i] = (i % 250) + 1; // avoid trailing 0x00 bytes
    }
    const padded = padZero(raw);
    assert.equal(padded.length % 16, 0);
    assert.deepEqual(unpadZero(padded), raw);

    const enc = aes256EcbEncrypt(raw, key, 'zero');
    const dec = aes256EcbDecrypt(enc, key, 'zero');
    assert.deepEqual(dec, raw);
    // Match node no-padding on zero-padded input
    assert.deepEqual(enc, nodeEncryptEcb(padded, key, false));
  }
});

test('PKCS#7 padding validation rejects malformed buffers', () => {
  const valid = padPkcs7(new Uint8Array([1, 2, 3, 4]));
  assert.equal(hasValidPkcs7Padding(valid), true);
  assert.deepEqual(unpadPkcs7(valid), new Uint8Array([1, 2, 3, 4]));

  // Wrong pad value
  const badByte = valid.slice();
  badByte[badByte.length - 2] = 0x00;
  assert.equal(hasValidPkcs7Padding(badByte), false);
  assert.throws(() => unpadPkcs7(badByte));

  // Pad length 0
  const zeroLast = new Uint8Array(16).fill(0);
  assert.equal(hasValidPkcs7Padding(zeroLast), false);
  assert.throws(() => unpadPkcs7(zeroLast));

  // Pad length > 16
  const tooLarge = new Uint8Array(16).fill(17);
  assert.equal(hasValidPkcs7Padding(tooLarge), false);
  assert.throws(() => unpadPkcs7(tooLarge));

  // Unaligned buffer
  assert.equal(hasValidPkcs7Padding(new Uint8Array(15)), false);
  assert.throws(() => aes256EcbDecrypt(new Uint8Array(15), new Uint8Array(32)));
});

test('Rejects invalid key lengths', () => {
  assert.throws(() => aes256EcbEncrypt(new Uint8Array(16), new Uint8Array(16), 'none'));
  assert.throws(() => aes256EcbDecrypt(new Uint8Array(16), new Uint8Array(24), 'none'));
});
