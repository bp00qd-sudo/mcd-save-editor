/**
 * Pure immutable manipulation helpers, validation, and undo/redo history stack
 * for Minecraft Dungeons 1 save data.
 *
 * Every mutation function returns a NEW `McdSaveData` without modifying the
 * input object, making React rendering and undo/redo snapshots safe and simple.
 */

import {
  calculateHeroPower,
  enchantmentPointCost,
  levelToXp,
  powerToFloat,
  xpToLevel,
  formatThreatLevel,
} from './power.ts';
import type {
  HistoryState,
  McdCosmeticEntry,
  McdCurrency,
  McdDifficulty,
  McdEnchantment,
  McdEquipmentSlot,
  McdItem,
  McdProgressEntry,
  McdRarity,
  McdSaveData,
  SaveValidationIssue,
} from './types.ts';
import {
  ENCHANT_CHOICES_PER_CHUNK,
  EQUIPMENT_SLOTS,
  MAX_ENCHANT_LEVEL,
} from './types.ts';

/**
 * Safely deep-clones save data (preserving all unknown/extra fields).
 */
export function cloneSaveData<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

// ---------------------------------------------------------------------------
// Currency operations
// ---------------------------------------------------------------------------

/** Returns all currency entries from the save (never mutating). */
export function getAllCurrencies(data: McdSaveData): McdCurrency[] {
  return Array.isArray(data.currency) ? data.currency : [];
}

/** Reads the count of a currency type (case-insensitive match), or 0 if absent. */
export function getCurrency(data: McdSaveData, type: string): number {
  const target = type.toLowerCase();
  const entry = getAllCurrencies(data).find((c) => c?.type?.toLowerCase() === target);
  return typeof entry?.count === 'number' && Number.isFinite(entry.count) ? entry.count : 0;
}

/** Sets a currency type to an exact non-negative integer count (creates entry if missing). */
export function setCurrency(data: McdSaveData, type: string, count: number): McdSaveData {
  const nextCount = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  const current = getAllCurrencies(data);
  const target = type.toLowerCase();
  const idx = current.findIndex((c) => c?.type?.toLowerCase() === target);

  let nextCurrency: McdCurrency[];
  if (idx >= 0) {
    nextCurrency = current.map((entry, i) =>
      i === idx ? { ...entry, count: nextCount } : entry
    );
  } else {
    nextCurrency = [...current, { count: nextCount, type }];
  }

  return { ...data, currency: nextCurrency };
}

/** Adds `delta` (positive or negative) to a currency type, clamped at >= 0. */
export function addCurrency(data: McdSaveData, type: string, delta: number): McdSaveData {
  const current = getCurrency(data, type);
  return setCurrency(data, type, current + delta);
}

/** Removes a currency entry by type (case-insensitive). */
export function removeCurrency(data: McdSaveData, type: string): McdSaveData {
  const current = getAllCurrencies(data);
  const target = type.toLowerCase();
  const nextCurrency = current.filter((c) => c?.type?.toLowerCase() !== target);
  if (nextCurrency.length === current.length) return data;
  return { ...data, currency: nextCurrency };
}

// ---------------------------------------------------------------------------
// Character XP / Level / Stats / Difficulty
// ---------------------------------------------------------------------------

/** Sets raw cumulative XP (clamped to >= 0 integer). */
export function setXp(data: McdSaveData, xp: number): McdSaveData {
  const nextXp = Math.max(0, Math.floor(Number.isFinite(xp) ? xp : 0));
  return { ...data, xp: nextXp };
}

/** Sets character level by converting via MCD1's exact XP formula. */
export function setLevel(data: McdSaveData, level: number): McdSaveData {
  const lv = Math.max(1, Math.floor(Number.isFinite(level) ? level : 1));
  return setXp(data, levelToXp(lv));
}

/** Updates currently selected difficulty and optional threat level. */
export function setDifficulty(
  data: McdSaveData,
  difficulty: McdDifficulty,
  threatLevel?: string | number
): McdSaveData {
  const prevDiff = data.difficulties ?? {};
  const prevSelected = prevDiff.selected ?? {};
  const nextThreat =
    threatLevel === undefined
      ? prevSelected.threatLevel
      : typeof threatLevel === 'number'
        ? formatThreatLevel(threatLevel)
        : threatLevel;

  return {
    ...data,
    difficulties: {
      ...prevDiff,
      selected: {
        ...prevSelected,
        difficulty,
        ...(nextThreat !== undefined ? { threatLevel: nextThreat } : {}),
      },
    },
  };
}

/** Updates the unlocked difficulty tier (`DEFAULT`, `ADVENTURE`, `APOCALYPSE`). */
export function setUnlockedDifficulty(
  data: McdSaveData,
  unlocked: McdDifficulty
): McdSaveData {
  const prevDiff = data.difficulties ?? {};
  return {
    ...data,
    difficulties: {
      ...prevDiff,
      unlocked,
    },
  };
}

/** Updates unlocked Apocalypse+ threat level (`threatLevels.unlocked`). */
export function setUnlockedThreatLevel(
  data: McdSaveData,
  threatLevel: string | number
): McdSaveData {
  const value = typeof threatLevel === 'number' ? formatThreatLevel(threatLevel) : threatLevel;
  return {
    ...data,
    threatLevels: {
      ...(data.threatLevels ?? {}),
      unlocked: value,
    },
  };
}

/** Updates hero display name if the save uses a `name` field. */
export function setPlayerName(data: McdSaveData, name: string): McdSaveData {
  return { ...data, name };
}

/** Updates `playerId` if present or explicitly requested. */
export function setPlayerId(data: McdSaveData, playerId: string): McdSaveData {
  return { ...data, playerId };
}

/** Recomputes integer `totalGearPower` when that field exists in the save (preserving schema). */
export function syncTotalGearPower(data: McdSaveData, force: boolean = false): McdSaveData {
  if (!force && !('totalGearPower' in data)) {
    return data;
  }
  return {
    ...data,
    totalGearPower: calculateHeroPower(data),
  };
}

// ---------------------------------------------------------------------------
// Item operations
// ---------------------------------------------------------------------------

/** Returns a map of currently equipped items keyed by equipment slot. */
export function getEquippedItems(
  data: McdSaveData
): Partial<Record<McdEquipmentSlot, { item: McdItem; index: number }>> {
  const result: Partial<Record<McdEquipmentSlot, { item: McdItem; index: number }>> = {};
  const items = Array.isArray(data.items) ? data.items : [];
  items.forEach((item, index) => {
    if (item && typeof item.equipmentSlot === 'string' && EQUIPMENT_SLOTS.includes(item.equipmentSlot)) {
      result[item.equipmentSlot] = { item, index };
    }
  });
  return result;
}

/** Creates a valid default MCD1 item ready to be inserted into `data.items`. */
export function createDefaultItem(options: {
  type?: string;
  powerLevel?: number;
  power?: number;
  rarity?: McdRarity;
  equipmentSlot?: McdEquipmentSlot;
  gilded?: boolean;
  enchantments?: McdEnchantment[];
  netheriteEnchant?: McdEnchantment | null;
} = {}): McdItem {
  const power =
    options.power !== undefined
      ? options.power
      : powerToFloat(options.powerLevel ?? 100);

  const defaultEnchantments: McdEnchantment[] =
    options.enchantments !== undefined
      ? options.enchantments.map((e) => ({ ...e }))
      : [];

  const item: McdItem = {
    type: options.type ?? 'Sword',
    power,
    rarity: options.rarity ?? 'Common',
    enchantments: defaultEnchantments,
    gifted: false,
    markedNew: false,
    upgraded: false,
  };

  if (options.equipmentSlot) {
    item.equipmentSlot = options.equipmentSlot;
  }
  if (options.gilded) {
    item.gilded = true;
  }
  if (options.netheriteEnchant) {
    item.netheriteEnchant = { ...options.netheriteEnchant };
    item.gilded = true;
  }

  return item;
}

/** Immutably updates an item at `index` using a patch object or updater callback. */
export function updateItem(
  data: McdSaveData,
  index: number,
  patchOrUpdater: Partial<McdItem> | ((item: McdItem) => McdItem)
): McdSaveData {
  const items = Array.isArray(data.items) ? data.items : [];
  if (index < 0 || index >= items.length) {
    return data;
  }
  const current = items[index];
  const updated =
    typeof patchOrUpdater === 'function'
      ? patchOrUpdater(current)
      : { ...current, ...patchOrUpdater };

  const nextItems = items.slice();
  nextItems[index] = updated;
  return syncTotalGearPower({ ...data, items: nextItems });
}

/** Appends a new item to `data.items`, optionally equipping it. */
export function addItem(
  data: McdSaveData,
  item: McdItem,
  options: { equipSlot?: McdEquipmentSlot; addToItemsFound?: boolean } = {}
): McdSaveData {
  const items = Array.isArray(data.items) ? data.items : [];
  const cloned = cloneSaveData(item);
  const newIndex = items.length;

  let nextItems = [...items, cloned];
  if (cloned.inventoryIndex === undefined && items.some((i) => typeof i.inventoryIndex === 'number')) {
    const maxInvIdx = items.reduce(
      (max, it) => (typeof it.inventoryIndex === 'number' && it.inventoryIndex > max ? it.inventoryIndex : max),
      -1
    );
    nextItems[newIndex] = { ...cloned, inventoryIndex: maxInvIdx + 1 };
  }

  let nextData: McdSaveData = { ...data, items: nextItems };

  if (options.equipSlot) {
    nextData = equipItem(nextData, newIndex, options.equipSlot);
  } else if (cloned.equipmentSlot) {
    nextData = equipItem(nextData, newIndex, cloned.equipmentSlot);
  }

  if (options.addToItemsFound && Array.isArray(nextData.itemsFound)) {
    if (!nextData.itemsFound.includes(cloned.type)) {
      nextData = { ...nextData, itemsFound: [...nextData.itemsFound, cloned.type] };
    }
  }

  return syncTotalGearPower(nextData);
}

/** Duplicates the item at `index`, inserting the copy right after it (unequipped). */
export function duplicateItem(data: McdSaveData, index: number): McdSaveData {
  const items = Array.isArray(data.items) ? data.items : [];
  if (index < 0 || index >= items.length) {
    return data;
  }
  const copy = cloneSaveData(items[index]);
  delete copy.equipmentSlot;
  copy.markedNew = true;

  if (typeof copy.inventoryIndex === 'number') {
    const maxInvIdx = items.reduce(
      (max, it) => (typeof it.inventoryIndex === 'number' && it.inventoryIndex > max ? it.inventoryIndex : max),
      -1
    );
    copy.inventoryIndex = maxInvIdx + 1;
  }

  const nextItems = items.slice();
  nextItems.splice(index + 1, 0, copy);
  return { ...data, items: nextItems };
}

/** Removes the item at `index` from `data.items`. */
export function deleteItem(data: McdSaveData, index: number): McdSaveData {
  const items = Array.isArray(data.items) ? data.items : [];
  if (index < 0 || index >= items.length) {
    return data;
  }
  const nextItems = items.filter((_, i) => i !== index);
  return syncTotalGearPower({ ...data, items: nextItems });
}

/**
 * Equips the item at `index` into `slot`, automatically unequipping any other item
 * currently occupying that slot so equipment slots remain unique.
 */
export function equipItem(
  data: McdSaveData,
  index: number,
  slot: McdEquipmentSlot
): McdSaveData {
  const items = Array.isArray(data.items) ? data.items : [];
  if (index < 0 || index >= items.length) {
    return data;
  }

  const nextItems = items.map((item, i) => {
    if (i === index) {
      return { ...item, equipmentSlot: slot };
    }
    if (item.equipmentSlot === slot) {
      const rest = { ...item };
      delete rest.equipmentSlot;
      return rest;
    }
    return item;
  });

  return syncTotalGearPower({ ...data, items: nextItems });
}

/** Unequips the item at `index` (removing its `equipmentSlot` property). */
export function unequipItem(data: McdSaveData, index: number): McdSaveData {
  const items = Array.isArray(data.items) ? data.items : [];
  if (index < 0 || index >= items.length) {
    return data;
  }
  const current = items[index];
  if (!('equipmentSlot' in current)) {
    return data;
  }
  const updated = { ...current };
  delete updated.equipmentSlot;
  const nextItems = items.slice();
  nextItems[index] = updated;
  return syncTotalGearPower({ ...data, items: nextItems });
}

/**
 * Scales all items (or a specified set of indices / equipped items only) to `targetPowerLevel`.
 */
export function batchUpgradeItems(
  data: McdSaveData,
  targetPowerLevel: number,
  options: { indices?: number[]; equippedOnly?: boolean; useRawFloat?: boolean } = {}
): McdSaveData {
  const items = Array.isArray(data.items) ? data.items : [];
  const nextPower = options.useRawFloat ? targetPowerLevel : powerToFloat(targetPowerLevel);
  const indexSet = options.indices ? new Set(options.indices) : null;

  const nextItems = items.map((item, i) => {
    if (indexSet && !indexSet.has(i)) return item;
    if (options.equippedOnly && !item.equipmentSlot) return item;
    return { ...item, power: nextPower };
  });

  return syncTotalGearPower({ ...data, items: nextItems });
}

/**
 * Sets the enchantment level on all active (level > 0) or all enchantments across selected items.
 */
export function batchSetEnchantLevel(
  data: McdSaveData,
  level: number,
  options: {
    indices?: number[];
    onlyActive?: boolean;
    includeGilded?: boolean;
    syncInvestedPoints?: boolean;
    isPowerfulFn?: (id: string) => boolean;
  } = {}
): McdSaveData {
  const items = Array.isArray(data.items) ? data.items : [];
  const clamped = Math.max(0, Math.min(MAX_ENCHANT_LEVEL, Math.floor(level)));
  const onlyActive = options.onlyActive ?? true;
  const indexSet = options.indices ? new Set(options.indices) : null;

  const nextItems = items.map((item, i) => {
    if (indexSet && !indexSet.has(i)) return item;

    let changed = false;
    let nextEnchantments = item.enchantments;
    if (Array.isArray(item.enchantments)) {
      nextEnchantments = item.enchantments.map((enc) => {
        if (!enc) return enc;
        if (onlyActive && (!enc.level || enc.level <= 0)) return enc;
        changed = true;
        const nextEnc: McdEnchantment = { ...enc, level: clamped };
        if (options.syncInvestedPoints) {
          const isPowerful = options.isPowerfulFn ? options.isPowerfulFn(enc.id) : false;
          const isGilded = item.netheriteEnchant != null;
          nextEnc.investedPoints = enchantmentPointCost(clamped, isPowerful, isGilded);
        }
        return nextEnc;
      });
    }

    let nextGilded = item.netheriteEnchant;
    if (options.includeGilded && item.netheriteEnchant && typeof item.netheriteEnchant === 'object') {
      changed = true;
      nextGilded = { ...item.netheriteEnchant, level: Math.max(1, clamped) };
    }

    if (!changed) return item;
    return {
      ...item,
      ...(nextEnchantments ? { enchantments: nextEnchantments } : {}),
      ...(nextGilded !== undefined ? { netheriteEnchant: nextGilded } : {}),
    };
  });

  return { ...data, items: nextItems };
}

// ---------------------------------------------------------------------------
// Enchantment operations
// ---------------------------------------------------------------------------

/**
 * Updates a single enchantment entry at `enchantIndex` on item `itemIndex`.
 * Preserves unknown properties on the enchantment object.
 * If `patch.level > 0` and `exclusiveWithinChunk` is true (default), resets sibling
 * choices inside the same 3-choice chunk to level 0 (matching MCD1 game rules).
 */
export function updateEnchantmentSlot(
  data: McdSaveData,
  itemIndex: number,
  enchantIndex: number,
  patch: Partial<McdEnchantment>,
  options: { exclusiveWithinChunk?: boolean } = {}
): McdSaveData {
  const items = Array.isArray(data.items) ? data.items : [];
  if (itemIndex < 0 || itemIndex >= items.length || enchantIndex < 0) {
    return data;
  }

  const item = items[itemIndex];
  const prevEnchants = Array.isArray(item.enchantments) ? item.enchantments.slice() : [];
  while (prevEnchants.length <= enchantIndex) {
    prevEnchants.push({ id: 'Unset', level: 0 });
  }

  const current = prevEnchants[enchantIndex] ?? { id: 'Unset', level: 0 };
  const nextLevel =
    patch.level !== undefined
      ? Math.max(0, Math.min(MAX_ENCHANT_LEVEL, Math.floor(patch.level)))
      : current.level;

  const updatedEntry: McdEnchantment = {
    ...current,
    ...patch,
    level: nextLevel,
    ...(nextLevel === 0 && patch.investedPoints === undefined && 'investedPoints' in current
      ? { investedPoints: 0 }
      : {}),
  };

  const exclusive = options.exclusiveWithinChunk ?? true;
  if (exclusive && nextLevel > 0) {
    const chunkStart = Math.floor(enchantIndex / ENCHANT_CHOICES_PER_CHUNK) * ENCHANT_CHOICES_PER_CHUNK;
    const chunkEnd = Math.min(prevEnchants.length, chunkStart + ENCHANT_CHOICES_PER_CHUNK);
    for (let i = chunkStart; i < chunkEnd; i++) {
      if (i !== enchantIndex && prevEnchants[i] && prevEnchants[i].level > 0) {
        const sibling = prevEnchants[i];
        prevEnchants[i] = {
          ...sibling,
          level: 0,
          ...('investedPoints' in sibling ? { investedPoints: 0 } : {}),
        };
      }
    }
  }

  prevEnchants[enchantIndex] = updatedEntry;
  return updateItem(data, itemIndex, { enchantments: prevEnchants });
}

function syncEnchantmentsInvestedPoints(
  enchantments: McdEnchantment[] | undefined,
  isGilded: boolean,
  isPowerfulFn?: (id: string) => boolean
): McdEnchantment[] | undefined {
  if (!Array.isArray(enchantments)) {
    return enchantments;
  }
  return enchantments.map((enc) => {
    if (!enc) return enc;
    if (!enc.level || enc.level <= 0) {
      return 'investedPoints' in enc ? { ...enc, investedPoints: 0 } : enc;
    }
    const isPowerful = isPowerfulFn ? isPowerfulFn(enc.id) : false;
    return {
      ...enc,
      investedPoints: enchantmentPointCost(enc.level, isPowerful, isGilded),
    };
  });
}

export interface GildedUpdateOptions {
  /** Recalculate `investedPoints` on active non-gilded enchantments for the gilded +level surcharge. */
  syncInvestedPoints?: boolean;
  /** Optional predicate identifying Powerful-tier enchantments for accurate point recalculation. */
  isPowerfulFn?: (id: string) => boolean;
  /** Keep `netheriteEnchant: null` instead of deleting the property on removal. */
  preserveNull?: boolean;
}

/**
 * Sets or updates the gilded (`netheriteEnchant`) enchantment on item `itemIndex`.
 */
export function setGildedEnchantment(
  data: McdSaveData,
  itemIndex: number,
  enchantId: string,
  level: number = 3,
  options: GildedUpdateOptions = {}
): McdSaveData {
  const items = Array.isArray(data.items) ? data.items : [];
  if (itemIndex < 0 || itemIndex >= items.length) {
    return data;
  }
  const item = items[itemIndex];
  const clamped = Math.max(1, Math.min(MAX_ENCHANT_LEVEL, Math.floor(level)));
  const prev =
    item.netheriteEnchant && typeof item.netheriteEnchant === 'object'
      ? item.netheriteEnchant
      : undefined;

  const nextGilded: McdEnchantment = {
    ...(prev ?? {}),
    id: enchantId,
    level: clamped,
  };

  const nextEnchantments = options.syncInvestedPoints
    ? syncEnchantmentsInvestedPoints(item.enchantments, true, options.isPowerfulFn)
    : undefined;

  return updateItem(data, itemIndex, {
    netheriteEnchant: nextGilded,
    ...(nextEnchantments !== undefined ? { enchantments: nextEnchantments } : {}),
    ...('gilded' in item || item.gilded !== undefined ? { gilded: true } : {}),
  });
}

/**
 * Removes the gilded (`netheriteEnchant`) enchantment from item `itemIndex`.
 * Preserves an already-explicit `netheriteEnchant: null` field instead of deleting it.
 */
export function removeGildedEnchantment(
  data: McdSaveData,
  itemIndex: number,
  options: GildedUpdateOptions = {}
): McdSaveData {
  const items = Array.isArray(data.items) ? data.items : [];
  if (itemIndex < 0 || itemIndex >= items.length) {
    return data;
  }
  const item = items[itemIndex];
  const updated: McdItem = { ...item };
  if (options.preserveNull || item.netheriteEnchant === null) {
    updated.netheriteEnchant = null;
  } else {
    delete updated.netheriteEnchant;
  }
  if ('gilded' in updated) {
    updated.gilded = false;
  }
  if (options.syncInvestedPoints) {
    const nextEnchantments = syncEnchantmentsInvestedPoints(
      item.enchantments,
      false,
      options.isPowerfulFn
    );
    if (nextEnchantments !== undefined) {
      updated.enchantments = nextEnchantments;
    }
  }
  const nextItems = items.slice();
  nextItems[itemIndex] = updated;
  return { ...data, items: nextItems };
}

/**
 * Appends a new 3-choice enchantment chunk (slot) to item `itemIndex`.
 * Caps cleanly only if caller passes `maxChunks` (default 3 for vanilla MCD1).
 */
export function addEnchantmentChunk(
  data: McdSaveData,
  itemIndex: number,
  defaultIds: readonly string[] = ['Sharpness', 'CriticalHit', 'VoidTouchedMelee'],
  maxChunks: number = 3
): McdSaveData {
  const items = Array.isArray(data.items) ? data.items : [];
  if (itemIndex < 0 || itemIndex >= items.length) {
    return data;
  }
  const item = items[itemIndex];
  const prevEnchants = Array.isArray(item.enchantments) ? item.enchantments.slice() : [];
  if (prevEnchants.length >= maxChunks * ENCHANT_CHOICES_PER_CHUNK) {
    return data;
  }

  for (let i = 0; i < ENCHANT_CHOICES_PER_CHUNK; i++) {
    const id = defaultIds[i] ?? 'Unset';
    prevEnchants.push({ id, level: 0 });
  }
  return updateItem(data, itemIndex, { enchantments: prevEnchants });
}

/**
 * Removes a 3-choice enchantment chunk (`chunkIndex`, 0-based) from item `itemIndex`.
 */
export function removeEnchantmentChunk(
  data: McdSaveData,
  itemIndex: number,
  chunkIndex: number
): McdSaveData {
  const items = Array.isArray(data.items) ? data.items : [];
  if (itemIndex < 0 || itemIndex >= items.length || chunkIndex < 0) {
    return data;
  }
  const item = items[itemIndex];
  const prevEnchants = Array.isArray(item.enchantments) ? item.enchantments : [];
  const start = chunkIndex * ENCHANT_CHOICES_PER_CHUNK;
  if (start >= prevEnchants.length) {
    return data;
  }
  const nextEnchants = prevEnchants.slice();
  nextEnchants.splice(start, ENCHANT_CHOICES_PER_CHUNK);
  return updateItem(data, itemIndex, { enchantments: nextEnchants });
}

// ---------------------------------------------------------------------------
// Mission / Progress operations
// ---------------------------------------------------------------------------

/**
 * Updates completion state for a single mission inside `data.progress`.
 */
export function setMissionCompletion(
  data: McdSaveData,
  missionId: string,
  entry: McdProgressEntry | null
): McdSaveData {
  const prevProgress =
    data.progress && typeof data.progress === 'object' ? { ...data.progress } : {};

  if (entry === null) {
    delete prevProgress[missionId];
  } else {
    const existing = prevProgress[missionId];
    prevProgress[missionId] = {
      ...(existing && typeof existing === 'object' ? existing : {}),
      ...entry,
    };
  }

  return { ...data, progress: prevProgress };
}

/**
 * Safely marks a list of mission IDs as completed at the given difficulty / threat level,
 * preserving any existing progress entries and extra fields.
 */
export function unlockAllMissions(
  data: McdSaveData,
  missionIds: readonly string[],
  options: {
    completedDifficulty?: McdDifficulty;
    completedThreatLevel?: string;
    completedEndlessStruggle?: number;
    unlockDifficulty?: McdDifficulty;
    unlockThreatLevel?: string;
  } = {}
): McdSaveData {
  const difficulty = options.completedDifficulty ?? 'Difficulty_3';
  const threat =
    options.completedThreatLevel !== undefined
      ? options.completedThreatLevel
      : difficulty.startsWith('Difficulty_')
        ? 'Threat_7'
        : undefined;
  const prevProgress =
    data.progress && typeof data.progress === 'object' ? { ...data.progress } : {};

  for (const id of missionIds) {
    const existing = prevProgress[id];
    prevProgress[id] = {
      ...(existing && typeof existing === 'object' ? existing : {}),
      completedDifficulty: difficulty,
      ...(threat ? { completedThreatLevel: threat } : {}),
      ...(options.completedEndlessStruggle !== undefined
        ? { completedEndlessStruggle: options.completedEndlessStruggle }
        : {}),
    };
  }

  let nextData: McdSaveData = { ...data, progress: prevProgress };
  if (options.unlockDifficulty) {
    nextData = setUnlockedDifficulty(nextData, options.unlockDifficulty);
  }
  if (options.unlockThreatLevel) {
    nextData = setUnlockedThreatLevel(nextData, options.unlockThreatLevel);
  }
  return nextData;
}

/** Clears a mission entry from `progress`. */
export function clearMissionProgress(data: McdSaveData, missionId: string): McdSaveData {
  return setMissionCompletion(data, missionId, null);
}

// ---------------------------------------------------------------------------
// Cosmetic operations
// ---------------------------------------------------------------------------

function getCosmeticId(entry: McdCosmeticEntry | string): string {
  return typeof entry === 'string' ? entry : entry.id;
}

/**
 * Adds a cosmetic entry to `data.cosmetics` if its ID is not already present.
 * Accepts either a `{ id, type }` object (standard MCD1 v1-v3 schema) or a plain string ID.
 */
export function addCosmetic(
  data: McdSaveData,
  cosmetic: string | McdCosmeticEntry,
  cosmeticType?: string
): McdSaveData {
  const current = Array.isArray(data.cosmetics) ? data.cosmetics : [];
  const id = getCosmeticId(cosmetic);
  if (current.some((entry) => getCosmeticId(entry) === id)) {
    return data;
  }

  const usesObjectSchema =
    typeof cosmetic === 'object' ||
    cosmeticType !== undefined ||
    current.some((entry) => entry && typeof entry === 'object');

  const nextEntry: McdCosmeticEntry | string =
    typeof cosmetic === 'object'
      ? { ...cosmetic }
      : usesObjectSchema
        ? { id: cosmetic, type: cosmeticType ?? 'Cape' }
        : cosmetic;

  return { ...data, cosmetics: [...current, nextEntry] };
}

/** Removes a cosmetic entry matching `cosmeticId` from `data.cosmetics`. */
export function removeCosmetic(data: McdSaveData, cosmeticId: string): McdSaveData {
  const current = Array.isArray(data.cosmetics) ? data.cosmetics : [];
  const next = current.filter((entry) => getCosmeticId(entry) !== cosmeticId);
  if (next.length === current.length) return data;
  return { ...data, cosmetics: next };
}

/** Sets equipped `skin`, `cape`, or `pet` field on the save. */
export function setSelectedCosmetic(
  data: McdSaveData,
  slot: 'skin' | 'cape' | 'pet',
  cosmeticId: string
): McdSaveData {
  return { ...data, [slot]: cosmeticId };
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

/**
 * Detects whether a parsed JSON object is an MCD1 `GlobalSave.sav` (global settings,
 * stats, keybinds) rather than a character save (`Character*.sav` / `*.dat`).
 */
export function isGlobalSaveData(data: unknown): boolean {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return false;
  }
  const obj = data as Record<string, unknown>;
  const hasCharacterField =
    'items' in obj || 'xp' in obj || 'currency' in obj || 'playerId' in obj;
  if (hasCharacterField) {
    return false;
  }
  const globalMarkers = [
    'trackedStats',
    'settings',
    'keybinds2',
    'skinsSelected',
    'recentFiles',
  ];
  let hits = 0;
  for (const key of globalMarkers) {
    if (key in obj) hits++;
  }
  return hits >= 2;
}

/**
 * Validates structural integrity and common MCD1 gameplay invariants on save data.
 */
export function validateSaveData(data: McdSaveData): SaveValidationIssue[] {
  const issues: SaveValidationIssue[] = [];

  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    issues.push({
      severity: 'error',
      path: '$',
      code: 'ROOT_NOT_OBJECT',
      message: '存档根节点必须为 JSON 对象。',
    });
    return issues;
  }

  if (isGlobalSaveData(data)) {
    issues.push({
      severity: 'error',
      path: '$',
      code: 'GLOBAL_SAVE_NOT_CHARACTER',
      message:
        '检测到全局设置文件 (GlobalSave.sav)，而非角色存档。请选择 Saved/SaveGames/Character*.sav 或 Characters/*.dat 文件。',
    });
    return issues;
  }

  // XP checks
  if (data.xp !== undefined) {
    if (typeof data.xp !== 'number' || !Number.isFinite(data.xp)) {
      issues.push({
        severity: 'error',
        path: 'xp',
        code: 'XP_INVALID_TYPE',
        message: '经验值 (xp) 必须是有效数字。',
      });
    } else if (data.xp < 0) {
      issues.push({
        severity: 'error',
        path: 'xp',
        code: 'XP_NEGATIVE',
        message: '经验值 (xp) 不能为负数。',
      });
    } else if (xpToLevel(data.xp) >= 2981) {
      issues.push({
        severity: 'warning',
        path: 'xp',
        code: 'XP_VISUAL_CAP',
        message: '等级已超过 2981，游戏内界面显示会循环回 1 级（经验仍会保留）。',
      });
    }
  }

  // Currency checks
  if (data.currency !== undefined) {
    if (!Array.isArray(data.currency)) {
      issues.push({
        severity: 'error',
        path: 'currency',
        code: 'CURRENCY_NOT_ARRAY',
        message: '货币列表 (currency) 必须是数组。',
      });
    } else {
      const seenTypes = new Set<string>();
      data.currency.forEach((c, i) => {
        if (!c || typeof c !== 'object') {
          issues.push({
            severity: 'error',
            path: `currency[${i}]`,
            code: 'CURRENCY_ENTRY_INVALID',
            message: `货币条目 [${i}] 不是有效对象。`,
          });
          return;
        }
        if (typeof c.type !== 'string' || c.type.length === 0) {
          issues.push({
            severity: 'error',
            path: `currency[${i}].type`,
            code: 'CURRENCY_TYPE_EMPTY',
            message: `货币条目 [${i}] 缺少有效的 type 字段。`,
          });
        } else if (seenTypes.has(c.type.toLowerCase())) {
          issues.push({
            severity: 'warning',
            path: `currency[${i}].type`,
            code: 'CURRENCY_DUPLICATE',
            message: `检测到重复货币类型 "${c.type}"，游戏可能只读取其中一项。`,
          });
        } else {
          seenTypes.add(c.type.toLowerCase());
        }

        if (typeof c.count !== 'number' || !Number.isFinite(c.count) || c.count < 0) {
          issues.push({
            severity: 'error',
            path: `currency[${i}].count`,
            code: 'CURRENCY_COUNT_INVALID',
            message: `货币 "${c.type ?? i}" 的数量必须为非负数字。`,
          });
        }
      });
    }
  }

  // Items checks
  if (data.items !== undefined) {
    if (!Array.isArray(data.items)) {
      issues.push({
        severity: 'error',
        path: 'items',
        code: 'ITEMS_NOT_ARRAY',
        message: '装备列表 (items) 必须是数组。',
      });
    } else {
      const occupiedSlots = new Map<string, number>();

      if (data.items.length > 300) {
        issues.push({
          severity: 'warning',
          path: 'items',
          code: 'ITEMS_COUNT_HIGH',
          message: `背包物品数量较多 (${data.items.length})，超过游戏默认容量可能导致显示异常或卡顿。`,
        });
      }

      data.items.forEach((item, i) => {
        const prefix = `items[${i}]`;
        if (!item || typeof item !== 'object') {
          issues.push({
            severity: 'error',
            path: prefix,
            code: 'ITEM_INVALID',
            message: `装备 [${i}] 不是有效对象。`,
          });
          return;
        }
        if (typeof item.type !== 'string' || item.type.trim().length === 0) {
          issues.push({
            severity: 'error',
            path: `${prefix}.type`,
            code: 'ITEM_TYPE_EMPTY',
            message: `装备 [${i}] 缺少有效的 type ID。`,
          });
        }
        if (typeof item.power !== 'number' || !Number.isFinite(item.power) || item.power <= 0) {
          issues.push({
            severity: 'error',
            path: `${prefix}.power`,
            code: 'ITEM_POWER_INVALID',
            message: `装备 [${i}] (${item.type}) 的 power 必须为正数。`,
          });
        } else if (item.power > 50) {
          issues.push({
            severity: 'warning',
            path: `${prefix}.power`,
            code: 'ITEM_POWER_EXTREME',
            message: `装备 [${i}] (${item.type}) 的 power (${item.power}) 极高（常规上限约为 263 战力 / 27.2）。`,
          });
        }

        if (typeof item.equipmentSlot === 'string' && item.equipmentSlot.length > 0) {
          if (occupiedSlots.has(item.equipmentSlot)) {
            issues.push({
              severity: 'warning',
              path: `${prefix}.equipmentSlot`,
              code: 'DUPLICATE_EQUIPMENT_SLOT',
              message: `装备槽位 "${item.equipmentSlot}" 同时被物品 #${occupiedSlots.get(item.equipmentSlot)} 和 #${i} 占用。`,
            });
          } else {
            occupiedSlots.set(item.equipmentSlot, i);
          }
        }

        if (item.enchantments !== undefined) {
          if (!Array.isArray(item.enchantments)) {
            issues.push({
              severity: 'error',
              path: `${prefix}.enchantments`,
              code: 'ENCHANTS_NOT_ARRAY',
              message: `装备 [${i}] 的 enchantments 必须是数组。`,
            });
          } else {
            item.enchantments.forEach((enc, j) => {
              if (!enc || typeof enc !== 'object') {
                issues.push({
                  severity: 'error',
                  path: `${prefix}.enchantments[${j}]`,
                  code: 'ENCHANT_INVALID',
                  message: `装备 [${i}] 附魔 [${j}] 不是有效对象。`,
                });
                return;
              }
              if (typeof enc.level !== 'number' || enc.level < 0 || enc.level > MAX_ENCHANT_LEVEL) {
                issues.push({
                  severity: 'warning',
                  path: `${prefix}.enchantments[${j}].level`,
                  code: 'ENCHANT_LEVEL_RANGE',
                  message: `装备 [${i}] 附魔 "${enc.id}" 等级 (${enc.level}) 超出常规范围 0..${MAX_ENCHANT_LEVEL}。`,
                });
              }
            });

            // Warn if multiple choices in the same 3-choice chunk are active
            for (let start = 0; start < item.enchantments.length; start += ENCHANT_CHOICES_PER_CHUNK) {
              const activeInChunk = item.enchantments
                .slice(start, start + ENCHANT_CHOICES_PER_CHUNK)
                .filter((e) => e && typeof e.level === 'number' && e.level > 0);
              if (activeInChunk.length > 1) {
                issues.push({
                  severity: 'info',
                  path: `${prefix}.enchantments`,
                  code: 'MULTI_ACTIVE_ENCHANT_CHUNK',
                  message: `装备 [${i}] (${item.type}) 的第 ${Math.floor(start / ENCHANT_CHOICES_PER_CHUNK) + 1} 附魔槽位同时激活了 ${activeInChunk.length} 个附魔（常规只能选 1 个）。`,
                });
              }
            }
          }
        }

        if (item.netheriteEnchant !== undefined && item.netheriteEnchant !== null) {
          if (typeof item.netheriteEnchant !== 'object' || typeof item.netheriteEnchant.id !== 'string') {
            issues.push({
              severity: 'error',
              path: `${prefix}.netheriteEnchant`,
              code: 'GILDED_INVALID',
              message: `装备 [${i}] 的镀金附魔 (netheriteEnchant) 格式无效。`,
            });
          } else if (
            typeof item.netheriteEnchant.level !== 'number' ||
            item.netheriteEnchant.level < 1 ||
            item.netheriteEnchant.level > MAX_ENCHANT_LEVEL
          ) {
            issues.push({
              severity: 'warning',
              path: `${prefix}.netheriteEnchant.level`,
              code: 'GILDED_LEVEL_RANGE',
              message: `装备 [${i}] 镀金附魔 "${item.netheriteEnchant.id}" 等级 (${item.netheriteEnchant.level}) 超出常规范围 1..${MAX_ENCHANT_LEVEL}。`,
            });
          }
        }
      });
    }
  }

  return issues;
}

// ---------------------------------------------------------------------------
// Undo / Redo History stack
// ---------------------------------------------------------------------------

/** Creates a new undo/redo history container. */
export function createHistory<T>(initial: T, maxSize: number = 50): HistoryState<T> {
  return {
    past: [],
    present: initial,
    future: [],
    maxSize: Math.max(1, maxSize),
  };
}

/** Pushes a new present state, truncating any redo future and bounding stack size. */
export function pushHistory<T>(history: HistoryState<T>, next: T): HistoryState<T> {
  if (next === history.present) {
    return history;
  }
  const past = [...history.past, history.present];
  const trimmedPast = past.length > history.maxSize ? past.slice(past.length - history.maxSize) : past;
  return {
    past: trimmedPast,
    present: next,
    future: [],
    maxSize: history.maxSize,
  };
}

/** Steps backward one state in history (no-op if empty). */
export function undoHistory<T>(history: HistoryState<T>): HistoryState<T> {
  if (history.past.length === 0) {
    return history;
  }
  const previous = history.past[history.past.length - 1];
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
    maxSize: history.maxSize,
  };
}

/** Steps forward one state in history (no-op if empty). */
export function redoHistory<T>(history: HistoryState<T>): HistoryState<T> {
  if (history.future.length === 0) {
    return history;
  }
  const next = history.future[0];
  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1),
    maxSize: history.maxSize,
  };
}

export function canUndo<T>(history: HistoryState<T>): boolean {
  return history.past.length > 0;
}

export function canRedo<T>(history: HistoryState<T>): boolean {
  return history.future.length > 0;
}

export function resetHistory<T>(history: HistoryState<T>, value: T): HistoryState<T> {
  return createHistory(value, history.maxSize);
}
