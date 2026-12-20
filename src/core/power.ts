/**
 * Minecraft Dungeons 1 power, level, XP, and enchantment point formulas.
 *
 * XP formula (verified against Minecraft Wiki):
 *   xp(level) = 100 * (level - 1) * (3 * level - 1)
 *
 * Inverse formula:
 *   level(xp) = floor((2 + sqrt(1 + 0.03 * xp)) / 3)
 *
 * Item power float formula (MCD1 save file convention):
 *   displayPower = floor((power - 1) * 10 + 1e-6) + 1
 *   powerFloat   = (displayPower - 1) / 10 + 1
 *   (e.g. power 1.0 -> PL 1, 2.0 -> PL 11, 11.7 -> PL 108, 26.0 -> PL 251, 27.2 -> PL 263)
 */

import type { McdEnchantment, McdItem, McdSaveData } from './types.ts';
import { EQUIPMENT_SLOTS } from './types.ts';

const FLOAT_EPS = 0.00001;

/**
 * Converts a save-file float `power` value into the integer Power Level shown in game.
 * Matches `MCDSaveEdit/Logic/GameCalculator.cs`.
 */
export function powerFromFloat(power: number): number {
  if (!Number.isFinite(power) || power <= 0) {
    return 0;
  }
  return Math.floor((Math.max(1, power) - 1 + FLOAT_EPS) * 10) + 1;
}

/**
 * Converts an integer display Power Level (e.g. 1..263+) into the save-file float `power`.
 * Matches `MCDSaveEdit/Logic/GameCalculator.cs` (adds 1e-5 guard against float truncation).
 */
export function powerToFloat(displayPower: number): number {
  if (!Number.isFinite(displayPower) || displayPower <= 0) {
    return 0;
  }
  const raw = (Math.max(1, displayPower) - 1) / 10 + 1 + FLOAT_EPS;
  return Math.round(raw * 100000) / 100000;
}

/**
 * Formats an item's display power level as a string (with optional exact float detail).
 */
export function itemPowerDisplay(power: number, showDecimal: boolean = false): string {
  const level = powerFromFloat(power);
  if (!showDecimal) {
    return String(level);
  }
  return `${level} (${power.toFixed(2)})`;
}

/**
 * Returns the exact cumulative XP required to reach `level` (level >= 1).
 * Level 1 -> 0 XP, Level 10 -> 26,100 XP, Level 50 -> 730,100 XP, Level 100 -> 2,960,100 XP.
 */
export function levelToXp(level: number): number {
  const lv = Math.max(1, Math.floor(Number.isFinite(level) ? level : 1));
  return 100 * (lv - 1) * (3 * lv - 1);
}

/**
 * Converts cumulative character XP into integer character level (>= 1).
 * Uses `MCDSaveEdit/Logic/GameCalculator.cs`: floor((1/30) * (sqrt(3*xp + 100) + 20))
 * with integer boundary refinement for zero floating-point drift at exact thresholds.
 */
export function xpToLevel(xp: number): number {
  if (!Number.isFinite(xp) || xp <= 0) {
    return 1;
  }
  const safeXp = Math.floor(xp);
  let level = Math.floor((1 / 30) * (Math.sqrt(3 * safeXp + 100) + 20));
  if (level < 1) level = 1;
  while (levelToXp(level + 1) <= safeXp) {
    level++;
  }
  while (level > 1 && levelToXp(level) > safeXp) {
    level--;
  }
  return level;
}

/**
 * Returns progress info within the current level.
 */
export function xpProgress(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  intoLevel: number;
  neededForNext: number;
  ratio: number;
} {
  const safeXp = Math.max(0, Math.floor(Number.isFinite(xp) ? xp : 0));
  const level = xpToLevel(safeXp);
  const currentLevelXp = levelToXp(level);
  const nextLevelXp = levelToXp(level + 1);
  const intoLevel = safeXp - currentLevelXp;
  const neededForNext = Math.max(1, nextLevelXp - currentLevelXp);
  return {
    level,
    currentLevelXp,
    nextLevelXp,
    intoLevel,
    neededForNext,
    ratio: Math.min(1, Math.max(0, intoLevel / neededForNext)),
  };
}

/**
 * Standard enchantment point cost to upgrade a single enchantment to `level` (0..3).
 * Matches `MCDSaveEdit/Logic/GameCalculator.cs`:
 * - Non-gilded Common:   level * (level + 1) / 2       -> 0 / 1 / 3 / 6
 * - Non-gilded Powerful: level * (level + 3) / 2       -> 0 / 2 / 5 / 9
 * - Gilded surcharge (`item.netheriteEnchant != null`): baseCost + level
 *   - Gilded Common:     0 / 2 / 5 / 9
 *   - Gilded Powerful:   0 / 3 / 7 / 12
 */
export function enchantmentPointCost(
  level: number,
  isPowerful: boolean = false,
  isGilded: boolean = false
): number {
  const lv = Math.max(0, Math.floor(level));
  if (lv === 0) return 0;
  const base = isPowerful ? (lv * (lv + 3)) / 2 : (lv * (lv + 1)) / 2;
  return isGilded ? base + lv : base;
}

/**
 * Computes total enchantment points earned from character level (1 point per level-up).
 */
export function totalEnchantmentPoints(xp: number): number {
  return Math.max(0, xpToLevel(xp) - 1);
}

/**
 * Sums points invested on a single enchantment entry, preferring explicit `investedPoints`
 * if stored in the save file, otherwise falling back to the cost formula (including gilded surcharge).
 */
export function getEnchantmentInvestedPoints(
  enchant: McdEnchantment,
  options: { isPowerful?: boolean; isGilded?: boolean } = {}
): number {
  if (typeof enchant.investedPoints === 'number' && Number.isFinite(enchant.investedPoints)) {
    return Math.max(0, enchant.investedPoints);
  }
  return enchantmentPointCost(
    enchant.level ?? 0,
    options.isPowerful ?? false,
    options.isGilded ?? false
  );
}

/**
 * Sums enchantment points invested across an item array.
 * Note: `netheriteEnchant` (gilded) is innate and does NOT consume points itself,
 * but adds `+level` surcharge to every non-gilded enchantment on that item.
 */
export function calculateSpentEnchantmentPoints(
  items: readonly McdItem[] = [],
  isPowerfulFn?: (id: string) => boolean
): number {
  let spent = 0;
  for (const item of items) {
    if (!item || !Array.isArray(item.enchantments)) continue;
    const isGilded = item.netheriteEnchant != null;
    for (const enchant of item.enchantments) {
      if (enchant && enchant.level > 0) {
        spent += getEnchantmentInvestedPoints(enchant, {
          isPowerful: isPowerfulFn ? isPowerfulFn(enchant.id) : false,
          isGilded,
        });
      }
    }
  }
  return spent;
}

/**
 * Calculates total, spent (across BOTH `items` and `storageChestItems`), and available
 * enchantment points for a save. Matches `MCDSaveEdit/Logic/GameCalculator.cs`.
 */
export function getEnchantmentPointSummary(
  data: McdSaveData,
  isPowerfulFn?: (id: string) => boolean
): {
  total: number;
  spent: number;
  spentInventory: number;
  spentStorage: number;
  available: number;
} {
  const total = totalEnchantmentPoints(data.xp ?? 0);
  const spentInventory = calculateSpentEnchantmentPoints(data.items ?? [], isPowerfulFn);
  const spentStorage = calculateSpentEnchantmentPoints(
    Array.isArray(data.storageChestItems) ? data.storageChestItems : [],
    isPowerfulFn
  );
  const spent = spentInventory + spentStorage;
  return {
    total,
    spent,
    spentInventory,
    spentStorage,
    available: total - spent,
  };
}

/**
 * Calculates the weighted hero Gear Power from the 6 equipped slots.
 * Matches `MCDSaveEdit/Logic/GameCalculator.cs`:
 *   heroPower = (melee + armor + ranged) / 4 + (hotbar1 + hotbar2 + hotbar3) / 12
 */
export function calculateHeroPowerFloat(data: McdSaveData): number {
  const items = data.items ?? [];
  const slotPower = (slot: string): number => {
    const found = items.find((item) => item && item.equipmentSlot === slot);
    return found ? powerFromFloat(found.power) : 0;
  };
  const gearSum = slotPower('MeleeGear') + slotPower('ArmorGear') + slotPower('RangedGear');
  const artifactSum =
    slotPower('HotbarSlot1') + slotPower('HotbarSlot2') + slotPower('HotbarSlot3');
  const raw = gearSum / 4 + artifactSum / 12;
  return Math.round(raw * 10000) / 10000;
}

/**
 * Calculates the hero's integer displayed Gear Power (rounded weighted average of 6 slots).
 * Returns 1 when no slots are equipped.
 */
export function calculateHeroPower(data: McdSaveData): number {
  const items = data.items ?? [];
  const hasEquipped = items.some(
    (item) =>
      item &&
      typeof item.equipmentSlot === 'string' &&
      EQUIPMENT_SLOTS.includes(item.equipmentSlot)
  );
  if (!hasEquipped) {
    return 1;
  }
  return Math.max(1, Math.round(calculateHeroPowerFloat(data)));
}

/**
 * Parses a threat level string like "Threat_25" into its numeric value (25).
 */
export function parseThreatLevel(threatLevel?: string): number {
  if (!threatLevel) return 1;
  const match = threatLevel.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 1;
}

/**
 * Formats a numeric threat level (1..25) into MCD1's string format ("Threat_N").
 */
export function formatThreatLevel(level: number): string {
  const clamped = Math.max(1, Math.round(level));
  return `Threat_${clamped}`;
}
