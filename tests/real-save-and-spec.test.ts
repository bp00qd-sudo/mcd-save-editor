import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import test from 'node:test';
import {
  MCD1_DEFAULT_SAVE_KEY,
  addCosmetic,
  addEnchantmentChunk,
  calculateHeroPower,
  calculateHeroPowerFloat,
  decodeSaveFile,
  encodeSaveFile,
  enchantmentPointCost,
  extractFirstJsonObject,
  getCurrency,
  getEnchantmentPointSummary,
  isGlobalSaveData,
  levelToXp,
  powerFromFloat,
  powerToFloat,
  removeCosmetic,
  removeGildedEnchantment,
  setCurrency,
  setGildedEnchantment,
  unlockAllMissions,
  updateEnchantmentSlot,
  validateSaveData,
  xpToLevel,
  type McdSaveData,
} from '../src/core/index.ts';

const BLANK_DAT_PATH = process.env.MCD_BLANK_DAT_PATH ?? '';

test('Real MCDSaveEdit Blank.dat decrypts cleanly and roundtrips byte-for-byte', (t) => {
  if (!BLANK_DAT_PATH || !fs.existsSync(BLANK_DAT_PATH)) {
    t.skip('Optional fixture not configured (set MCD_BLANK_DAT_PATH)');
    return;
  }
  const original = new Uint8Array(fs.readFileSync(BLANK_DAT_PATH));

  // Verify SHA-256 matches @save-analyzer report (#6)
  const sha256 = crypto.createHash('sha256').update(original).digest('hex');
  assert.equal(sha256, '216c5236a24ee4d25becced4d5d4580b57788dd73d7b59166d4c1d06f0227d20');

  // Decode using built-in verified MCD1 key (no explicit key passed!)
  const loaded = decodeSaveFile(original, 'Blank.dat');
  assert.equal(loaded.format.container, 'd001-aes-256-ecb');
  assert.equal(loaded.format.padding, 'zero');
  assert.equal(loaded.format.encoding, 'utf-8');
  assert.deepEqual(loaded.format.headerBytes, new Uint8Array([0x44, 0x30, 0x30, 0x31, 0, 0, 0, 0]));
  assert.deepEqual(loaded.format.key, MCD1_DEFAULT_SAVE_KEY);

  // Verify no-op re-encode matches original Blank.dat byte-for-byte!
  const reencoded = encodeSaveFile(loaded.data, loaded.format);
  assert.deepEqual(reencoded, original, 'Blank.dat no-op roundtrip must be byte-identical');

  // Edit -> encode -> decode roundtrip preserves all original keys/nulls
  const edited = setCurrency(loaded.data, 'Emerald', 77777);
  const editedBytes = encodeSaveFile(edited, loaded.format);
  assert.equal(editedBytes.length % 16, 8); // 8-byte D001 header + 16-byte aligned blocks
  const reloaded = decodeSaveFile(editedBytes, 'Blank.dat');
  assert.equal(getCurrency(reloaded.data, 'Emerald'), 77777);
  assert.deepEqual(Object.keys(reloaded.data).sort(), Object.keys(loaded.data).sort());
});

test('Weighted hero power matches MCDSaveEdit GameCalculator formula', () => {
  // (Melee 100 + Armor 100 + Ranged 100) / 4 + (Art1 40 + Art2 40 + Art3 40) / 12 = 75 + 10 = 85
  const save: McdSaveData = {
    items: [
      { type: 'Sword', power: powerToFloat(100), equipmentSlot: 'MeleeGear' },
      { type: 'WolfArmor', power: powerToFloat(100), equipmentSlot: 'ArmorGear' },
      { type: 'Bow', power: powerToFloat(100), equipmentSlot: 'RangedGear' },
      { type: 'DeathCapMushroom', power: powerToFloat(40), equipmentSlot: 'HotbarSlot1' },
      { type: 'IronHideAmulet', power: powerToFloat(40), equipmentSlot: 'HotbarSlot2' },
      { type: 'GongOfWeakening', power: powerToFloat(40), equipmentSlot: 'HotbarSlot3' },
    ],
  };
  assert.equal(calculateHeroPowerFloat(save), 85);
  assert.equal(calculateHeroPower(save), 85);

  // Verify powerFromFloat(0) = 0 and powerToFloat(0) = 0 per MCDSaveEdit
  assert.equal(powerFromFloat(0), 0);
  assert.equal(powerToFloat(0), 0);
});

test('Enchantment point costs include gilded surcharge and storageChestItems', () => {
  // Non-gilded Common: 0/1/3/6
  assert.deepEqual([0, 1, 2, 3].map((l) => enchantmentPointCost(l, false, false)), [0, 1, 3, 6]);
  // Non-gilded Powerful: 0/2/5/9
  assert.deepEqual([0, 1, 2, 3].map((l) => enchantmentPointCost(l, true, false)), [0, 2, 5, 9]);
  // Gilded Common: 0/2/5/9
  assert.deepEqual([0, 1, 2, 3].map((l) => enchantmentPointCost(l, false, true)), [0, 2, 5, 9]);
  // Gilded Powerful: 0/3/7/12
  assert.deepEqual([0, 1, 2, 3].map((l) => enchantmentPointCost(l, true, true)), [0, 3, 7, 12]);

  const isPowerful = (id: string) => id === 'CriticalHit' || id === 'RadianceMelee';
  const save: McdSaveData = {
    xp: levelToXp(50), // 49 total points
    items: [
      {
        type: 'Katana_Unique1',
        power: 26,
        netheriteEnchant: { id: 'Unchanting', level: 3 }, // gilded -> surcharge applies!
        enchantments: [
          { id: 'Sharpness', level: 3 }, // Common gilded T3 = 9
          { id: 'CriticalHit', level: 3 }, // Powerful gilded T3 = 12
        ],
      },
    ],
    storageChestItems: [
      {
        type: 'Bow',
        power: 10,
        enchantments: [{ id: 'Power', level: 3 }], // Common non-gilded T3 = 6
      },
    ],
  };

  const summary = getEnchantmentPointSummary(save, isPowerful);
  assert.equal(xpToLevel(save.xp ?? 0), 50);
  assert.equal(summary.total, 49);
  assert.equal(summary.spentInventory, 21); // 9 + 12
  assert.equal(summary.spentStorage, 6);
  assert.equal(summary.spent, 27);
  assert.equal(summary.available, 22);
});

test('Console trailing garbage after first balanced JSON object decodes cleanly', () => {
  const inner = '{"xp":26100,"currency":[{"type":"Emerald","count":50}],"note":"brace } inside \\"str\\""}';
  const noisy = `${inner}"extra_garbage":{"dup":123}}}`;
  const extracted = extractFirstJsonObject(noisy);
  assert.equal(extracted.json, inner);
  assert.equal(extracted.hadTrailingData, true);

  const rawBytes = new TextEncoder().encode(noisy);
  const decoded = decodeSaveFile(rawBytes, 'switch_hero.dat');
  assert.equal(decoded.format.hadConsoleTrailingData, true);
  assert.equal(getCurrency(decoded.data, 'Emerald'), 50);
  assert.equal(decoded.data.note, 'brace } inside "str"');
});

test('Cosmetic helpers support MCD1 {id, type} object schema cleanly', () => {
  const save: McdSaveData = {
    cosmetics: [{ id: 'HeroCape', type: 'Cape' }],
  };
  const added = addCosmetic(save, 'BabyChicken', 'Pet');
  assert.deepEqual(added.cosmetics, [
    { id: 'HeroCape', type: 'Cape' },
    { id: 'BabyChicken', type: 'Pet' },
  ]);
  const dedup = addCosmetic(added, { id: 'HeroCape', type: 'Cape' });
  assert.equal(dedup.cosmetics?.length, 2);

  const removed = removeCosmetic(added, 'HeroCape');
  assert.deepEqual(removed.cosmetics, [{ id: 'BabyChicken', type: 'Pet' }]);
});

test('updateEnchantmentSlot resets sibling investedPoints when present', () => {
  const save: McdSaveData = {
    items: [
      {
        type: 'DoubleAxe_Unique1',
        power: 26,
        netheriteEnchant: { id: 'Unchanting', level: 3 },
        enchantments: [
          { id: 'CriticalHit', level: 3, investedPoints: 12 },
          { id: 'Sharpness', level: 0, investedPoints: 0 },
          { id: 'VoidTouchedMelee', level: 0 }, // no investedPoints key originally
        ],
      },
    ],
  };

  // Switching chunk 0 from choice 0 -> choice 1 resets sibling investedPoints to 0
  const switched = updateEnchantmentSlot(save, 0, 1, { level: 2, investedPoints: 5 });
  assert.equal(switched.items?.[0].enchantments?.[0].level, 0);
  assert.equal(switched.items?.[0].enchantments?.[0].investedPoints, 0);
  assert.equal(switched.items?.[0].enchantments?.[1].level, 2);
  assert.equal(switched.items?.[0].enchantments?.[1].investedPoints, 5);
  assert.equal('investedPoints' in (switched.items?.[0].enchantments?.[2] ?? {}), false);

  // Deactivating target choice directly resets its investedPoints to 0
  const deactivated = updateEnchantmentSlot(switched, 0, 1, { level: 0 });
  assert.equal(deactivated.items?.[0].enchantments?.[1].level, 0);
  assert.equal(deactivated.items?.[0].enchantments?.[1].investedPoints, 0);
});

test('setGildedEnchantment and removeGildedEnchantment recalculate investedPoints and preserve explicit null', () => {
  const isPowerful = (id: string) => id === 'CriticalHit' || id === 'Swirling';
  const save: McdSaveData = {
    items: [
      {
        type: 'DoubleAxe_Unique1',
        power: 26,
        netheriteEnchant: { id: 'Unchanting', level: 3 },
        enchantments: [
          { id: 'CriticalHit', level: 3, investedPoints: 12 }, // gilded Powerful T3 = 12
          { id: 'Sharpness', level: 3, investedPoints: 9 },    // gilded Common T3 = 9
          { id: 'Leeching', level: 0, investedPoints: 0 },
        ],
      },
      {
        type: 'Sword',
        power: 10,
        netheriteEnchant: null,
        enchantments: [],
      },
    ],
  };

  const ungilded = removeGildedEnchantment(save, 0, {
    syncInvestedPoints: true,
    isPowerfulFn: isPowerful,
  });
  assert.equal(ungilded.items?.[0].netheriteEnchant, undefined);
  assert.equal(ungilded.items?.[0].enchantments?.[0].investedPoints, 9); // non-gilded Powerful T3
  assert.equal(ungilded.items?.[0].enchantments?.[1].investedPoints, 6); // non-gilded Common T3
  assert.equal(ungilded.items?.[0].enchantments?.[2].investedPoints, 0);

  const regilded = setGildedEnchantment(ungilded, 0, 'GuardingStrike', 3, {
    syncInvestedPoints: true,
    isPowerfulFn: isPowerful,
  });
  assert.deepEqual(regilded.items?.[0].netheriteEnchant, { id: 'GuardingStrike', level: 3 });
  assert.equal(regilded.items?.[0].enchantments?.[0].investedPoints, 12);
  assert.equal(regilded.items?.[0].enchantments?.[1].investedPoints, 9);

  // Explicit null is preserved rather than deleted
  const keptNull = removeGildedEnchantment(save, 1);
  assert.equal('netheriteEnchant' in (keptNull.items?.[1] ?? {}), true);
  assert.equal(keptNull.items?.[1].netheriteEnchant, null);

  // preserveNull option forces null even when previously an object
  const forcedNull = removeGildedEnchantment(save, 0, { preserveNull: true });
  assert.equal('netheriteEnchant' in (forcedNull.items?.[0] ?? {}), true);
  assert.equal(forcedNull.items?.[0].netheriteEnchant, null);
});

test('unlockAllMissions does not inject Threat_7 for legacy difficulty strings', () => {
  const save: McdSaveData = { progress: {} };

  const legacy = unlockAllMissions(save, ['creeperwoods'], {
    completedDifficulty: 'APOCALYPSE',
    unlockDifficulty: 'APOCALYPSE',
  });
  assert.equal(legacy.progress?.creeperwoods?.completedDifficulty, 'APOCALYPSE');
  assert.equal('completedThreatLevel' in (legacy.progress?.creeperwoods ?? {}), false);

  const legacyExplicitThreat = unlockAllMissions(save, ['creeperwoods'], {
    completedDifficulty: 'APOCALYPSE',
    completedThreatLevel: 'Threat_12',
  });
  assert.equal(legacyExplicitThreat.progress?.creeperwoods?.completedThreatLevel, 'Threat_12');

  const numeric = unlockAllMissions(save, ['creeperwoods']);
  assert.equal(numeric.progress?.creeperwoods?.completedDifficulty, 'Difficulty_3');
  assert.equal(numeric.progress?.creeperwoods?.completedThreatLevel, 'Threat_7');
});

const IOS_CHAR_SAV_PATH = process.env.MCD_IOS_CHAR_SAV_PATH ?? '';
const IOS_GLOBAL_SAV_PATH = process.env.MCD_IOS_GLOBAL_SAV_PATH ?? '';

test('Real iOS Character*.sav decodes cleanly, preserves 50KB missionStatesMap, and roundtrips edits', (t) => {
  if (!IOS_CHAR_SAV_PATH || !fs.existsSync(IOS_CHAR_SAV_PATH)) {
    t.skip('Optional fixture not configured (set MCD_IOS_CHAR_SAV_PATH)');
    return;
  }
  const original = new Uint8Array(fs.readFileSync(IOS_CHAR_SAV_PATH));

  const loaded = decodeSaveFile(original, 'CharacterSample.sav');
  assert.equal(loaded.format.container, 'raw-json-utf8');
  assert.equal(loaded.format.jsonIndent, 0);
  assert.equal(loaded.format.trailingWhitespace, '\n');
  assert.equal(loaded.format.hasBom, false);
  assert.equal(loaded.format.trailingNullBytes, 0);
  assert.equal(loaded.format.formatLabel, '明文 .sav (UTF-8)');

  // Not a GlobalSave and passes validation with zero issues
  assert.equal(isGlobalSaveData(loaded.data), false);
  assert.deepEqual(validateSaveData(loaded.data), []);

  // Verified math from real save
  assert.equal(loaded.data.version, 3);
  assert.equal(loaded.data.xp, 17533);
  assert.equal(xpToLevel(loaded.data.xp ?? 0), 8);
  assert.equal(calculateHeroPower(loaded.data), 9);
  assert.equal(loaded.data.totalGearPower, 9);
  assert.deepEqual(getEnchantmentPointSummary(loaded.data), {
    total: 7,
    spent: 5,
    spentInventory: 5,
    spentStorage: 0,
    available: 2,
  });

  // No-op encode -> decode is semantically deep-equal (incl. 50KB missionStatesMap.thetower)
  const reencoded = encodeSaveFile(loaded.data, loaded.format);
  assert.equal(reencoded[reencoded.length - 1], 0x0a); // keeps trailing LF
  const reloaded = decodeSaveFile(reencoded, 'CharacterSample.sav');
  assert.deepEqual(reloaded.data, loaded.data);

  // Early-game 1-chunk (3 choices) item expands cleanly to 2 chunks (6 choices)
  assert.equal(loaded.data.items?.[0].enchantments?.length, 3);
  const edited = setCurrency(addEnchantmentChunk(loaded.data, 0), 'Emerald', 12345);
  assert.equal(edited.items?.[0].enchantments?.length, 6);
  const editedBytes = encodeSaveFile(edited, loaded.format);
  const editedReload = decodeSaveFile(editedBytes, 'CharacterSample.sav');
  assert.equal(getCurrency(editedReload.data, 'Emerald'), 12345);
  assert.equal(editedReload.data.items?.[0].enchantments?.length, 6);
  assert.deepEqual(editedReload.data.missionStatesMap, loaded.data.missionStatesMap);
  assert.deepEqual(editedReload.data.merchantData, loaded.data.merchantData);
  assert.deepEqual(editedReload.data.strongholdProgress, loaded.data.strongholdProgress);
  assert.deepEqual(editedReload.data.mapUIState, loaded.data.mapUIState);
});

test('Real iOS GlobalSave.sav is detected and flagged by validateSaveData', (t) => {
  if (!IOS_GLOBAL_SAV_PATH || !fs.existsSync(IOS_GLOBAL_SAV_PATH)) {
    t.skip('Optional fixture not configured (set MCD_IOS_GLOBAL_SAV_PATH)');
    return;
  }
  const original = new Uint8Array(fs.readFileSync(IOS_GLOBAL_SAV_PATH));

  const loaded = decodeSaveFile(original, 'GlobalSave.sav');
  assert.equal(isGlobalSaveData(loaded.data), true);
  const issues = validateSaveData(loaded.data);
  assert.equal(issues.length, 1);
  assert.equal(issues[0].severity, 'error');
  assert.equal(issues[0].code, 'GLOBAL_SAVE_NOT_CHARACTER');

  // Synthetic negative cases
  assert.equal(isGlobalSaveData({ trackedStats: {}, items: [] }), false);
  assert.equal(isGlobalSaveData({ settings: {} }), false);
  assert.equal(isGlobalSaveData(null), false);
});


