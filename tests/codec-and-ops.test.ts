import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import {
  MCD1_MAGIC_HEADER,
  addCosmetic,
  addCurrency,
  addEnchantmentChunk,
  addItem,
  aes256EcbEncrypt,
  batchSetEnchantLevel,
  batchUpgradeItems,
  calculateHeroPower,
  canRedo,
  canUndo,
  createDefaultItem,
  createHistory,
  decodeSaveFile,
  deleteItem,
  duplicateItem,
  encodeSaveFile,
  equipItem,
  exportSaveJson,
  getCurrency,
  getEnchantmentPointSummary,
  importSaveJson,
  levelToXp,
  powerFromFloat,
  powerToFloat,
  pushHistory,
  redoHistory,
  removeEnchantmentChunk,
  removeGildedEnchantment,
  setCurrency,
  setDifficulty,
  setGildedEnchantment,
  setLevel,
  setMissionCompletion,
  setUnlockedDifficulty,
  setUnlockedThreatLevel,
  undoHistory,
  unequipItem,
  unlockAllMissions,
  updateEnchantmentSlot,
  updateItem,
  validateSaveData,
  xpProgress,
  xpToLevel,
  type McdSaveData,
} from '../src/core/index.ts';

function deepFreeze<T>(obj: T): T {
  if (obj && typeof obj === 'object') {
    Object.freeze(obj);
    for (const value of Object.values(obj as Record<string, unknown>)) {
      deepFreeze(value);
    }
  }
  return obj;
}

function makeSampleSave(): McdSaveData {
  return {
    bonus_prerequisites: ['custom_flag_keep'],
    clone: false,
    cosmetics: ['HeroCape'],
    currency: [
      { count: 1234, type: 'Emerald', extraMeta: 42 },
      { count: 55, type: 'Gold' },
    ],
    difficulties: {
      announced: 'APOCALYPSE',
      selected: { difficulty: 'APOCALYPSE', threatLevel: 'Threat_12' },
      unlocked: 'APOCALYPSE',
    },
    items: [
      {
        equipmentSlot: 'MeleeGear',
        type: 'Katana_Unique1',
        power: 26.0,
        rarity: 'Unique',
        enchantments: [
          { id: 'Sharpness', level: 3, investedPoints: 3 },
          { id: 'CriticalHit', level: 0 },
          { id: 'Leeching', level: 0 },
          { id: 'VoidTouchedMelee', level: 2, investedPoints: 3 },
          { id: 'Unchanting', level: 0 },
          { id: 'GuardingStrike', level: 0 },
        ],
        netheriteEnchant: { id: 'RadianceMelee', level: 3, customTag: 'keep-me' },
        gifted: false,
        customItemField: { nested: [1, 2, 3] },
      },
      {
        equipmentSlot: 'RangedGear',
        type: 'Longbow_Unique1',
        power: 25.0,
        rarity: 'Unique',
        enchantments: [],
      },
      {
        equipmentSlot: 'ArmorGear',
        type: 'GrimArmor_Unique1',
        power: 25.0,
        rarity: 'Unique',
        enchantments: [],
      },
      {
        equipmentSlot: 'HotbarSlot1',
        type: 'DeathCapMushroom',
        power: 25.0,
        rarity: 'Rare',
      },
      {
        equipmentSlot: 'HotbarSlot2',
        type: 'IronHideAmulet',
        power: 25.0,
        rarity: 'Rare',
      },
      {
        equipmentSlot: 'HotbarSlot3',
        type: 'GongOfWeakening',
        power: 25.0,
        rarity: 'Rare',
      },
    ],
    progress: {
      creeperwoods: {
        completedDifficulty: 'APOCALYPSE',
        completedThreatLevel: 'Threat_12',
        unknownMissionKey: true,
      },
    },
    threatLevels: { unlocked: 'Threat_25' },
    xp: levelToXp(100),
    futurePatchField: { version: 99, tags: ['tower', 'seasonal'] },
  };
}

function makeEncryptedDat(
  jsonText: string,
  key: Uint8Array,
  padding: 'pkcs7' | 'zero' = 'pkcs7',
  header: Uint8Array = MCD1_MAGIC_HEADER,
  extraTrailingNulls: number = 0
): Uint8Array {
  let plain = new TextEncoder().encode(jsonText);
  if (extraTrailingNulls > 0) {
    const ext = new Uint8Array(plain.length + extraTrailingNulls);
    ext.set(plain);
    plain = ext;
  }
  const enc = aes256EcbEncrypt(plain, key, padding);
  const out = new Uint8Array(header.length + enc.length);
  out.set(header, 0);
  out.set(enc, header.length);
  return out;
}

test('XP and Level formulas match verified MCD1 wiki thresholds', () => {
  assert.equal(levelToXp(1), 0);
  assert.equal(levelToXp(10), 26100);
  assert.equal(levelToXp(19), 100800);
  assert.equal(levelToXp(50), 730100);
  assert.equal(levelToXp(82), 1984500);
  assert.equal(levelToXp(100), 2960100);
  assert.equal(levelToXp(2981), 2664716000);

  for (const lv of [1, 2, 5, 10, 19, 28, 50, 82, 100, 250, 1000, 2981]) {
    assert.equal(xpToLevel(levelToXp(lv)), lv);
    if (lv > 1) {
      assert.equal(xpToLevel(levelToXp(lv) - 1), lv - 1);
    }
    assert.equal(xpToLevel(levelToXp(lv) + 1), lv);
  }

  const prog = xpProgress(levelToXp(10) + 100);
  assert.equal(prog.level, 10);
  assert.equal(prog.intoLevel, 100);
  assert.ok(prog.ratio > 0 && prog.ratio < 1);
});

test('Power float conversion roundtrips cleanly without IEEE-754 drift', () => {
  assert.equal(powerFromFloat(1.0), 1);
  assert.equal(powerFromFloat(1.1), 2);
  assert.equal(powerFromFloat(2.0), 11);
  assert.equal(powerFromFloat(11.7), 108);
  assert.equal(powerFromFloat(26.0), 251);
  assert.equal(powerFromFloat(27.2), 263);

  for (let pl = 1; pl <= 500; pl++) {
    const f = powerToFloat(pl);
    assert.equal(powerFromFloat(f), pl, `Failed roundtrip for PL ${pl} -> ${f}`);
  }
});

test('Codec roundtrips encrypted D001 .dat (PKCS#7 & zero padding) preserving unknown fields', () => {
  const key = new Uint8Array(crypto.randomBytes(32));
  const save = makeSampleSave();
  const formatted = JSON.stringify(save, null, 2) + '\n';

  // PKCS#7 encrypted
  const datPkcs7 = makeEncryptedDat(formatted, key, 'pkcs7');
  const loaded = decodeSaveFile(datPkcs7, { fileName: 'hero.dat', key });
  assert.equal(loaded.format.container, 'd001-aes-256-ecb');
  assert.equal(loaded.format.padding, 'pkcs7');
  assert.equal(loaded.format.jsonIndent, 2);
  assert.equal(loaded.format.trailingWhitespace, '\n');

  const reencodedNoOp = encodeSaveFile(loaded.data, loaded.format);
  assert.deepEqual(reencodedNoOp, datPkcs7);

  // Edit -> encode -> decode roundtrip
  const edited = setCurrency(loaded.data, 'Emerald', 999999);
  const reencodedEdit = encodeSaveFile(edited, loaded.format);
  const reloaded = decodeSaveFile(reencodedEdit, { fileName: 'hero.dat', key });
  assert.equal(getCurrency(reloaded.data, 'Emerald'), 999999);
  assert.deepEqual(reloaded.data.futurePatchField, save.futurePatchField);
  assert.deepEqual(reloaded.data.items?.[0].customItemField, save.items?.[0].customItemField);
  assert.deepEqual(reloaded.data.items?.[0].netheriteEnchant?.customTag, 'keep-me');
  assert.equal(reloaded.data.currency?.[0].extraMeta, 42);

  // Zero-padded encrypted
  const customHeader = new Uint8Array([0x44, 0x30, 0x30, 0x31, 0x01, 0x00, 0x00, 0x00]);
  const datZero = makeEncryptedDat(JSON.stringify(save), key, 'zero', customHeader);
  const loadedZero = decodeSaveFile(datZero, { key });
  assert.equal(loadedZero.format.padding, 'zero');
  assert.deepEqual(loadedZero.format.headerBytes, customHeader);
  const reencodedZero = encodeSaveFile(loadedZero.data, loadedZero.format);
  assert.deepEqual(reencodedZero, datZero);
});

test('Codec roundtrips raw JSON in UTF-8, UTF-8 BOM, CRLF, UTF-16LE, and UTF-16BE', () => {
  const save = makeSampleSave();

  // UTF-8 compact
  const compact = new TextEncoder().encode(JSON.stringify(save));
  const decCompact = decodeSaveFile(compact, 'save.json');
  assert.equal(decCompact.format.container, 'raw-json-utf8');
  assert.equal(decCompact.format.jsonIndent, 0);
  assert.deepEqual(encodeSaveFile(decCompact.data, decCompact.format), compact);

  // UTF-8 BOM + CRLF + 4-space indent
  const crlf = JSON.stringify(save, null, 4).replace(/\n/g, '\r\n') + '\r\n';
  const body = new TextEncoder().encode(crlf);
  const withBom = new Uint8Array(3 + body.length);
  withBom.set([0xef, 0xbb, 0xbf]);
  withBom.set(body, 3);
  const decBom = decodeSaveFile(withBom, 'save-bom.dat');
  assert.equal(decBom.format.hasBom, true);
  assert.equal(decBom.format.lineEnding, '\r\n');
  assert.equal(decBom.format.jsonIndent, 4);
  assert.deepEqual(encodeSaveFile(decBom.data, decBom.format), withBom);

  // UTF-16LE with BOM
  const jsonStr = JSON.stringify(save, null, 2);
  const utf16le = new Uint8Array(2 + jsonStr.length * 2);
  utf16le[0] = 0xff;
  utf16le[1] = 0xfe;
  for (let i = 0; i < jsonStr.length; i++) {
    const code = jsonStr.charCodeAt(i);
    utf16le[2 + i * 2] = code & 0xff;
    utf16le[3 + i * 2] = (code >>> 8) & 0xff;
  }
  const dec16le = decodeSaveFile(utf16le, 'save16le.dat');
  assert.equal(dec16le.format.container, 'raw-json-utf16le');
  assert.equal(dec16le.format.hasBom, true);
  assert.deepEqual(encodeSaveFile(dec16le.data, dec16le.format), utf16le);

  // UTF-16BE with BOM
  const utf16be = new Uint8Array(2 + jsonStr.length * 2);
  utf16be[0] = 0xfe;
  utf16be[1] = 0xff;
  for (let i = 0; i < jsonStr.length; i++) {
    const code = jsonStr.charCodeAt(i);
    utf16be[2 + i * 2] = (code >>> 8) & 0xff;
    utf16be[3 + i * 2] = code & 0xff;
  }
  const dec16be = decodeSaveFile(utf16be, 'save16be.dat');
  assert.equal(dec16be.format.container, 'raw-json-utf16be');
  assert.deepEqual(encodeSaveFile(dec16be.data, dec16be.format), utf16be);

  // exportSaveJson -> importSaveJson preserving encrypted baseFormat
  const key = new Uint8Array(crypto.randomBytes(32));
  const encLoaded = decodeSaveFile(makeEncryptedDat(jsonStr, key), { key });
  const exported = exportSaveJson(encLoaded.data);
  const reimported = importSaveJson(exported, encLoaded.format);
  assert.equal(reimported.format.container, 'd001-aes-256-ecb');
  assert.deepEqual(reimported.data, save);
});

test('Operations are strictly immutable and behave accurately', () => {
  const initial = deepFreeze(makeSampleSave());

  // Currency
  const s1 = addCurrency(initial, 'Emerald', 500);
  assert.equal(getCurrency(s1, 'emerald'), 1734);
  assert.equal(getCurrency(initial, 'emerald'), 1234);
  const s2 = setCurrency(s1, 'EyeOfEnder', 6);
  assert.equal(getCurrency(s2, 'EyeOfEnder'), 6);

  // Level & Difficulty
  const s3 = setLevel(s2, 150);
  assert.equal(xpToLevel(s3.xp ?? 0), 150);
  const s4 = setDifficulty(s3, 'ADVENTURE', 3);
  assert.equal(s4.difficulties?.selected?.difficulty, 'ADVENTURE');
  assert.equal(s4.difficulties?.selected?.threatLevel, 'Threat_3');
  const s5 = setUnlockedDifficulty(setUnlockedThreatLevel(s4, 25), 'APOCALYPSE');
  assert.equal(s5.difficulties?.unlocked, 'APOCALYPSE');
  assert.equal(s5.threatLevels?.unlocked, 'Threat_25');

  // Items CRUD + equip/unequip
  const newItem = createDefaultItem({ type: 'Pickaxe_Unique1', powerLevel: 263, rarity: 'Unique' });
  const s6 = addItem(s5, newItem, { equipSlot: 'MeleeGear' });
  assert.equal(s6.items?.length, 7);
  assert.equal(s6.items?.[6].equipmentSlot, 'MeleeGear');
  assert.equal(s6.items?.[0].equipmentSlot, undefined); // old melee unequipped

  const s7 = equipItem(unequipItem(s6, 6), 0, 'MeleeGear');
  assert.equal(s7.items?.[0].equipmentSlot, 'MeleeGear');
  assert.equal(s7.items?.[6].equipmentSlot, undefined);

  const s8 = duplicateItem(s7, 0);
  assert.equal(s8.items?.length, 8);
  assert.equal(s8.items?.[1].equipmentSlot, undefined);
  assert.equal(s8.items?.[1].type, 'Katana_Unique1');

  const s9 = deleteItem(s8, 1);
  assert.equal(s9.items?.length, 7);

  // Enchantments & Gilded
  const s10 = updateEnchantmentSlot(s9, 0, 1, { level: 2 });
  assert.equal(s10.items?.[0].enchantments?.[1].level, 2);
  assert.equal(s10.items?.[0].enchantments?.[0].level, 0); // sibling in chunk 0 reset!

  const s11 = addEnchantmentChunk(s10, 0);
  assert.equal(s11.items?.[0].enchantments?.length, 9);
  const s12 = removeEnchantmentChunk(s11, 0, 2);
  assert.equal(s12.items?.[0].enchantments?.length, 6);

  const s13 = setGildedEnchantment(s12, 1, 'CooldownShot', 3);
  assert.deepEqual(s13.items?.[1].netheriteEnchant, { id: 'CooldownShot', level: 3 });
  const s14 = removeGildedEnchantment(s13, 1);
  assert.equal(s14.items?.[1].netheriteEnchant, undefined);

  // Batch ops
  const s15 = batchUpgradeItems(s14, 263, { equippedOnly: true });
  assert.equal(powerFromFloat(s15.items?.[0].power ?? 1), 263);
  assert.equal(powerFromFloat(s15.items?.[6].power ?? 1), 263);
  const s16 = batchSetEnchantLevel(s15, 3, { onlyActive: true, includeGilded: true, syncInvestedPoints: true });
  assert.equal(s16.items?.[0].enchantments?.[1].level, 3);
  assert.equal(s16.items?.[0].enchantments?.[1].investedPoints, 9); // gilded common T3 = 6 + 3

  // Hero power & points summary
  assert.ok(calculateHeroPower(s16) >= 240);
  const pts = getEnchantmentPointSummary(s16);
  assert.equal(pts.total, 149);
  assert.equal(pts.available, pts.total - pts.spent);

  // Missions & Cosmetics
  const s17 = setMissionCompletion(s16, 'soggyswamp', { completedDifficulty: 'APOCALYPSE' });
  assert.equal(s17.progress?.soggyswamp?.completedDifficulty, 'APOCALYPSE');
  const s18 = unlockAllMissions(s17, ['pumpkinpastures', 'highblockhalls'], {
    completedDifficulty: 'APOCALYPSE',
    completedThreatLevel: 'Threat_25',
  });
  assert.equal(s18.progress?.highblockhalls?.completedThreatLevel, 'Threat_25');
  assert.equal(s18.progress?.creeperwoods?.unknownMissionKey, true);

  const s19 = addCosmetic(s18, 'BabyChicken');
  assert.ok(s19.cosmetics?.includes('BabyChicken'));

  // Update item callback
  const s20 = updateItem(s19, 0, (it) => ({ ...it, rarity: 'Rare' }));
  assert.equal(s20.items?.[0].rarity, 'Rare');

  // Original frozen object remains completely intact
  assert.equal(initial.items?.length, 6);
  assert.equal(initial.items?.[0].rarity, 'Unique');
});

test('Validation catches real issues and Undo/Redo history works accurately', () => {
  const broken: McdSaveData = {
    xp: -5,
    currency: [
      { type: 'Emerald', count: 10 },
      { type: 'emerald', count: 20 },
      { type: '', count: -1 },
    ],
    items: [
      { type: 'Sword', power: 0, equipmentSlot: 'MeleeGear', enchantments: [{ id: 'A', level: 1 }, { id: 'B', level: 2 }] },
      { type: '', power: 100, equipmentSlot: 'MeleeGear', netheriteEnchant: { id: 'X', level: 5 } },
    ],
  };

  const issues = validateSaveData(broken);
  const codes = new Set(issues.map((i) => i.code));
  assert.ok(codes.has('XP_NEGATIVE'));
  assert.ok(codes.has('CURRENCY_DUPLICATE'));
  assert.ok(codes.has('CURRENCY_TYPE_EMPTY'));
  assert.ok(codes.has('CURRENCY_COUNT_INVALID'));
  assert.ok(codes.has('ITEM_POWER_INVALID'));
  assert.ok(codes.has('ITEM_TYPE_EMPTY'));
  assert.ok(codes.has('ITEM_POWER_EXTREME'));
  assert.ok(codes.has('DUPLICATE_EQUIPMENT_SLOT'));
  assert.ok(codes.has('MULTI_ACTIVE_ENCHANT_CHUNK'));
  assert.ok(codes.has('GILDED_LEVEL_RANGE'));

  // History stack
  let h = createHistory(1, 3);
  assert.equal(canUndo(h), false);
  assert.equal(canRedo(h), false);
  h = pushHistory(h, 2);
  h = pushHistory(h, 3);
  h = pushHistory(h, 4);
  h = pushHistory(h, 5); // past capped at 3: [2,3,4]
  assert.equal(h.past.length, 3);
  assert.equal(h.present, 5);

  h = undoHistory(h);
  assert.equal(h.present, 4);
  assert.equal(canRedo(h), true);
  h = redoHistory(h);
  assert.equal(h.present, 5);
  h = undoHistory(h);
  h = pushHistory(h, 99);
  assert.equal(canRedo(h), false);
  assert.equal(h.present, 99);
});
