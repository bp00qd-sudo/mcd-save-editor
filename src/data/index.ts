/**
 * Public entry point for the Minecraft Dungeons 1 (我的世界：地下城) data catalog.
 * Pure TypeScript, zero external dependencies.
 */

export type * from './types.ts';
export { CURRENCIES, RARITIES, RARITY_MAP, DLC_LABELS_ZH } from './currencies.ts';
export { ITEMS, MELEE_ITEMS, RANGED_ITEMS, ARMOR_ITEMS, ARTIFACT_ITEMS } from './items.ts';
export { ENCHANTMENTS, DEFAULT_ENCHANTMENTS_BY_CATEGORY } from './enchantments.ts';
export { MISSIONS } from './missions.ts';
export { COSMETICS } from './cosmetics.ts';

import { CURRENCIES, RARITY_MAP } from './currencies.ts';
import { ITEMS } from './items.ts';
import { ENCHANTMENTS } from './enchantments.ts';
import { MISSIONS } from './missions.ts';
import { COSMETICS } from './cosmetics.ts';
import type {
  CatalogCosmetic,
  CatalogCurrency,
  CatalogEnchantment,
  CatalogItem,
  CatalogMission,
  CosmeticCategory,
  ItemRarity,
  RarityInfo,
  ResolvedLabel,
  SearchEnchantmentFilters,
  SearchItemFilters,
} from './types.ts';

// ---------------------------------------------------------------------------
// ID Normalization & Humanization Helpers
// ---------------------------------------------------------------------------

/**
 * Extracts a clean canonical token from raw MCD1 IDs or Unreal asset paths.
 * Examples:
 *  - "/Game/Gear/Weapons/Melee/Sword/Sword_Unique1.Sword_Unique1_C" -> "Sword_Unique1"
 *  - "DoubleAxe_Unique1" -> "DoubleAxe_Unique1"
 *  - "BP_CorruptedBeacon_C" -> "CorruptedBeacon"
 */
export function normalizeId(rawId: string): string {
  if (!rawId) return '';
  let s = rawId.trim();
  // Take substring after last '/' or '\\'
  const slashIdx = Math.max(s.lastIndexOf('/'), s.lastIndexOf('\\'));
  if (slashIdx >= 0) {
    s = s.slice(slashIdx + 1);
  }
  // Handle UE4 "Asset.Asset_C" object path notation
  const dotIdx = s.indexOf('.');
  if (dotIdx >= 0) {
    const right = s.slice(dotIdx + 1);
    const left = s.slice(0, dotIdx);
    s = right.length > 0 ? right : left;
  }
  // Strip trailing Unreal blueprint class suffix
  if (s.length > 2 && s.endsWith('_C')) {
    s = s.slice(0, -2);
  }
  return s;
}

/**
 * Builds lowercase candidate keys for resilient matching against raw save IDs.
 */
function candidateKeys(rawId: string): string[] {
  const trimmed = rawId.trim();
  if (!trimmed) return [];

  const keys: string[] = [];
  const push = (val: string) => {
    const lower = val.toLowerCase();
    if (lower && !keys.includes(lower)) keys.push(lower);
  };

  push(trimmed);
  const norm = normalizeId(trimmed);
  push(norm);

  // Also test compact version without spaces/hyphens/underscores? Keep conservative
  // with underscore-trimmed prefixes commonly used in UE4 asset names.
  for (const prefix of ['bp_', 'item_', 'gear_', 'skin_', 'cape_', 'pet_', 'friendly_', 'emote_', 't_', 'enchant_']) {
    if (norm.toLowerCase().startsWith(prefix)) {
      push(norm.slice(prefix.length));
    }
  }
  for (const suffix of ['_item', '_gear', '_skin', '_pet', '_emote', '_blueprint', '_class']) {
    if (norm.toLowerCase().endsWith(suffix)) {
      push(norm.slice(0, -suffix.length));
    }
  }
  // Handle path like "/Game/.../Sword_Unique1/BP_Sword_Unique1.BP_Sword_Unique1_C"
  const parts = trimmed.replace(/\\/g, '/').split('/').filter(Boolean);
  if (parts.length >= 2) {
    const last = normalizeId(parts[parts.length - 1]);
    const prev = parts[parts.length - 2];
    if (prev && prev.toLowerCase() !== last.toLowerCase()) {
      push(prev);
    }
  }
  // Handle space-less / snake_case alias ("Obsidian Claymore" <-> "ObsidianClaymore", "winter_warrior" <-> "WinterWarrior")
  const compact = norm.replace(/[\s_-]+/g, '');
  if (compact && compact !== norm) push(compact);

  // Handle unique casing/british spelling ("Armour" <-> "Armor")
  if (/armour/i.test(norm)) push(norm.replace(/armour/gi, 'Armor'));
  if (/armor/i.test(norm)) push(norm.replace(/armor/gi, 'Armour'));

  return keys;
}

/**
 * Converts a raw internal ID into a clean, human-readable fallback name.
 * Examples:
 *  - "DoubleAxe_Unique1" -> "Double Axe (Unique 1)"
 *  - "MooncoreCaverns" -> "Mooncore Caverns"
 *  - "/Game/Items/MyCustomSword_C" -> "My Custom Sword"
 *  - "hm_woodlandmansion" -> "Woodlandmansion"
 */
export function humanizeId(id: string): string {
  if (!id || !id.trim()) return '未知条目';
  let s = normalizeId(id);
  for (const prefix of ['BP_', 'Item_', 'Gear_', 'Skin_', 'hm_']) {
    if (s.startsWith(prefix) && s.length > prefix.length) {
      s = s.slice(prefix.length);
      break;
    }
  }
  // Separate Unique / event suffixes nicely
  s = s.replace(/_(Unique|Spooky|Winter|Year)(\d+)/gi, ' $1 $2');
  // Replace underscores & hyphens with spaces
  s = s.replace(/[_-]+/g, ' ');
  // Insert spaces between camelCase / PascalCase boundaries
  s = s.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
  s = s.replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
  s = s.replace(/\s+/g, ' ').trim();
  if (!s) return id.trim();
  return s.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

// ---------------------------------------------------------------------------
// Pre-built Lookup Maps (exact-case preferred, case-insensitive fallback, O(1))
// ---------------------------------------------------------------------------

interface DualIndex<T> {
  exact: Map<string, T>;
  lower: Map<string, T>;
}

function buildIndex<T extends { id: string; aliases?: string[] }>(entries: T[]): DualIndex<T> {
  const exact = new Map<string, T>();
  const lower = new Map<string, T>();
  for (const entry of entries) {
    if (!exact.has(entry.id)) exact.set(entry.id, entry);
    const lkey = entry.id.toLowerCase();
    if (!lower.has(lkey)) lower.set(lkey, entry);
    if (entry.aliases) {
      for (const alias of entry.aliases) {
        if (!exact.has(alias)) exact.set(alias, entry);
        const akey = alias.toLowerCase();
        if (!lower.has(akey)) lower.set(akey, entry);
      }
    }
  }
  return { exact, lower };
}

const ITEM_INDEX = buildIndex(ITEMS);
const ENCHANTMENT_INDEX = buildIndex(ENCHANTMENTS);
const MISSION_INDEX = buildIndex(MISSIONS);
const COSMETIC_INDEX = buildIndex(COSMETICS);
const COSMETIC_CATEGORY_INDEX: Record<CosmeticCategory, DualIndex<CatalogCosmetic>> = {
  skin: buildIndex(COSMETICS.filter((c) => c.category === 'skin')),
  cape: buildIndex(COSMETICS.filter((c) => c.category === 'cape')),
  pet: buildIndex(COSMETICS.filter((c) => c.category === 'pet')),
  emote: buildIndex(COSMETICS.filter((c) => c.category === 'emote')),
  flair: buildIndex(COSMETICS.filter((c) => c.category === 'flair')),
  other: buildIndex(COSMETICS.filter((c) => c.category === 'other')),
};
const CURRENCY_INDEX = buildIndex(CURRENCIES);

function lookupFromIndex<T>(index: DualIndex<T>, rawId: string | undefined | null): T | undefined {
  if (!rawId) return undefined;
  const trimmed = rawId.trim();
  const direct = index.exact.get(trimmed);
  if (direct) return direct;
  const norm = normalizeId(trimmed);
  const exactNorm = index.exact.get(norm);
  if (exactNorm) return exactNorm;

  const candidates = candidateKeys(trimmed);
  for (const key of candidates) {
    const found = index.lower.get(key);
    if (found) return found;
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Lookup Helpers
// ---------------------------------------------------------------------------

/** Looks up an item by internal ID, alias, case-insensitive match, or UE4 asset path. */
export function lookupItem(id: string | undefined | null): CatalogItem | undefined {
  return lookupFromIndex(ITEM_INDEX, id);
}

/** Looks up an enchantment by internal ID, alias, case-insensitive match, or path. */
export function lookupEnchantment(id: string | undefined | null): CatalogEnchantment | undefined {
  return lookupFromIndex(ENCHANTMENT_INDEX, id);
}

/** Looks up a mission/level by internal ID, alias, case-insensitive match, or path. */
export function lookupMission(id: string | undefined | null): CatalogMission | undefined {
  return lookupFromIndex(MISSION_INDEX, id);
}

/**
 * Looks up a cosmetic (cape, skin, pet, emote) by internal ID, alias, or path.
 * Pass optional `category` to disambiguate entries sharing a name (e.g. Cloudwatcher skin vs CloudWatcher emote).
 */
export function lookupCosmetic(
  id: string | undefined | null,
  category?: CosmeticCategory,
): CatalogCosmetic | undefined {
  if (category) {
    const typed = lookupFromIndex(COSMETIC_CATEGORY_INDEX[category], id);
    if (typed) return typed;
  }
  return lookupFromIndex(COSMETIC_INDEX, id);
}

/** Looks up a currency definition by internal ID (e.g. "Emerald", "Gold", "EyeOfEnder"). */
export function lookupCurrency(id: string | undefined | null): CatalogCurrency | undefined {
  return lookupFromIndex(CURRENCY_INDEX, id);
}

/** Looks up rarity metadata by internal rarity string ("Common" | "Rare" | "Unique"). */
export function lookupRarity(rarity: string | undefined | null): RarityInfo | undefined {
  if (!rarity) return undefined;
  const key = rarity.trim().toLowerCase();
  if (key === 'common') return RARITY_MAP.Common;
  if (key === 'rare') return RARITY_MAP.Rare;
  if (key === 'unique') return RARITY_MAP.Unique;
  return undefined;
}

/** Resolves display labels for an item, falling back cleanly to humanized ID. */
export function resolveItemLabel(id: string): ResolvedLabel {
  const found = lookupItem(id);
  if (found) return { id: found.id, nameZh: found.nameZh, nameEn: found.nameEn, matched: true };
  const fallback = humanizeId(id);
  return { id, nameZh: fallback, nameEn: fallback, matched: false };
}

/** Resolves display labels for an enchantment, falling back cleanly to humanized ID. */
export function resolveEnchantmentLabel(id: string): ResolvedLabel {
  const found = lookupEnchantment(id);
  if (found) return { id: found.id, nameZh: found.nameZh, nameEn: found.nameEn, matched: true };
  const fallback = humanizeId(id);
  return { id, nameZh: fallback, nameEn: fallback, matched: false };
}

/** Resolves display labels for a mission, falling back cleanly to humanized ID. */
export function resolveMissionLabel(id: string): ResolvedLabel {
  const found = lookupMission(id);
  if (found) return { id: found.id, nameZh: found.nameZh, nameEn: found.nameEn, matched: true };
  const fallback = humanizeId(id);
  return { id, nameZh: fallback, nameEn: fallback, matched: false };
}

/** Resolves display labels for a cosmetic, falling back cleanly to humanized ID. */
export function resolveCosmeticLabel(id: string, category?: CosmeticCategory): ResolvedLabel {
  const found = lookupCosmetic(id, category);
  if (found) return { id: found.id, nameZh: found.nameZh, nameEn: found.nameEn, matched: true };
  const fallback = humanizeId(id);
  return { id, nameZh: fallback, nameEn: fallback, matched: false };
}

/** Resolves display labels for a currency, falling back cleanly to humanized ID. */
export function resolveCurrencyLabel(id: string): ResolvedLabel {
  const found = lookupCurrency(id);
  if (found) return { id: found.id, nameZh: found.nameZh, nameEn: found.nameEn, matched: true };
  const fallback = humanizeId(id);
  return { id, nameZh: fallback, nameEn: fallback, matched: false };
}

// ---------------------------------------------------------------------------
// Search / Filter Helpers
// ---------------------------------------------------------------------------

function matchesQuery(q: string, fields: (string | undefined)[]): boolean {
  if (!q) return true;
  for (const field of fields) {
    if (field && field.toLowerCase().includes(q)) return true;
  }
  return false;
}

/** Searches items by Chinese name, English name, ID, base item, DLC, or alias. */
export function searchItems(query = '', filters?: SearchItemFilters): CatalogItem[] {
  const q = query.trim().toLowerCase();
  return ITEMS.filter((item) => {
    if (filters) {
      if (!filters.includeUnobtainable && item.unobtainable) return false;
      if (filters.category && filters.category !== 'all' && item.category !== filters.category) {
        return false;
      }
      if (filters.rarity && filters.rarity !== 'all') {
        // Base items can roll as either Common or Rare in-game.
        if (filters.rarity === 'Rare') {
          if (item.unique) return false;
        } else if (item.rarity !== (filters.rarity as ItemRarity)) {
          return false;
        }
      }
      if (filters.uniqueOnly && !item.unique) return false;
      if (filters.dlc && filters.dlc !== 'all') {
        const itemDlc = item.dlc ?? 'Base';
        if (itemDlc.toLowerCase() !== filters.dlc.toLowerCase()) return false;
      }
    }
    return matchesQuery(q, [
      item.id,
      item.nameZh,
      item.nameEn,
      item.baseItem,
      item.dlc,
      item.event,
      ...(item.aliases ?? []),
    ]);
  });
}

/** Searches enchantments by Chinese name, English name, ID, description, or alias. */
export function searchEnchantments(
  query = '',
  filters?: SearchEnchantmentFilters,
): CatalogEnchantment[] {
  const q = query.trim().toLowerCase();
  return ENCHANTMENTS.filter((ench) => {
    if (filters) {
      if (!filters.includeUnobtainable && ench.unobtainable) return false;
      if (!filters.includeExclusive && ench.exclusive) return false;
      if (filters.slot && filters.slot !== 'all' && !ench.slots.includes(filters.slot)) {
        return false;
      }
      if (filters.tier && filters.tier !== 'all' && ench.tier !== filters.tier) {
        return false;
      }
    }
    return matchesQuery(q, [
      ench.id,
      ench.nameZh,
      ench.nameEn,
      ench.descZh,
      ...(ench.aliases ?? []),
    ]);
  });
}

/** Searches missions by Chinese name, English name, ID, or alias. */
export function searchMissions(query = '', dlc?: string, includeUnobtainable = false): CatalogMission[] {
  const q = query.trim().toLowerCase();
  return MISSIONS.filter((mission) => {
    if (!includeUnobtainable && mission.unobtainable) return false;
    if (dlc && dlc !== 'all' && mission.dlc.toLowerCase() !== dlc.toLowerCase()) return false;
    return matchesQuery(q, [
      mission.id,
      mission.nameZh,
      mission.nameEn,
      mission.dlc,
      ...(mission.aliases ?? []),
    ]);
  });
}

/** Searches cosmetics by Chinese name, English name, ID, source, or alias. */
export function searchCosmetics(
  query = '',
  category?: CosmeticCategory | 'all',
  includeUnobtainable = false,
): CatalogCosmetic[] {
  const q = query.trim().toLowerCase();
  return COSMETICS.filter((cosmetic) => {
    if (!includeUnobtainable && cosmetic.unobtainable) return false;
    if (category && category !== 'all' && cosmetic.category !== category) return false;
    return matchesQuery(q, [
      cosmetic.id,
      cosmetic.nameZh,
      cosmetic.nameEn,
      cosmetic.source,
      ...(cosmetic.aliases ?? []),
    ]);
  });
}
