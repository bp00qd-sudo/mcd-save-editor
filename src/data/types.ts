/**
 * Type definitions for the Minecraft Dungeons 1 (我的世界：地下城) data catalog.
 * Zero external dependencies — pure TypeScript.
 */

export type ItemCategory = 'melee' | 'ranged' | 'armor' | 'artifact';

export type ItemRarity = 'Common' | 'Rare' | 'Unique';

export type EnchantmentTier = 'Common' | 'Powerful';

export type EnchantmentSlot = 'melee' | 'ranged' | 'armor';

export type CosmeticCategory = 'skin' | 'cape' | 'pet' | 'emote' | 'flair' | 'other';

export interface CatalogItem {
  /** Primary internal ID used in MCD1 save files (e.g. "DoubleAxe_Unique1"). */
  id: string;
  /** Official Simplified Chinese display name. */
  nameZh: string;
  /** Official English display name. */
  nameEn: string;
  /** Equipment slot category. */
  category: ItemCategory;
  /** Default catalog rarity (base items drop as Common/Rare; uniques are Unique). */
  rarity: ItemRarity;
  /** Expansion tag if exclusive to a DLC (undefined = base game / free update). */
  dlc?: string;
  /** Base item ID for unique variants (e.g. "DoubleAxe"). */
  baseItem?: string;
  /** True when the item is a Unique variant. */
  unique?: boolean;
  /** Seasonal event name if event-exclusive (e.g. "Spooky Fall"). */
  event?: string;
  /** True if the item naturally grants or consumes souls. */
  soul?: boolean;
  /** True for unused/cut/mob-only items kept for save compatibility. */
  unobtainable?: boolean;
  /** Known alternate internal IDs / file names seen in game data or wiki. */
  aliases?: string[];
}

export interface CatalogEnchantment {
  /** Primary internal enchantment ID used in MCD1 save files (e.g. "CriticalHit"). */
  id: string;
  /** Official Simplified Chinese display name. */
  nameZh: string;
  /** Official English display name. */
  nameEn: string;
  /** Common vs Powerful enchantment cost tier. */
  tier: EnchantmentTier;
  /** Applicable equipment slots. */
  slots: EnchantmentSlot[];
  /** Maximum enchantment level (3 for standard player enchantments). */
  maxLevel: number;
  /** Short Simplified Chinese description of the effect. */
  descZh: string;
  /** Whether the enchantment can appear multiple times on the same item. */
  stackable?: boolean;
  /** Whether it naturally rolls only on soul gear. */
  soulOnly?: boolean;
  /** Built-in / item-exclusive enchantment that does not roll in normal slots. */
  exclusive?: boolean;
  /** Unused, mob-only, or fail-safe enchantment kept for safe save display. */
  unobtainable?: boolean;
  /** Known alternate internal IDs / aliases. */
  aliases?: string[];
}

export interface CatalogMission {
  /** Primary internal mission ID used in MCD1 save files (e.g. "MooncoreCaverns"). */
  id: string;
  /** Official Simplified Chinese mission name. */
  nameZh: string;
  /** Official English mission name. */
  nameEn: string;
  /** Region / DLC category (e.g. "Base", "Jungle Awakens"). */
  dlc: string;
  /** True for secret missions unlocked by scrolls/runes. */
  isSecret?: boolean;
  /** True for unused/removed level IDs kept for compatibility. */
  unobtainable?: boolean;
  /** Known alternate internal IDs / aliases. */
  aliases?: string[];
}

export interface CatalogCosmetic {
  /** Internal cosmetic ID or asset name. */
  id: string;
  /** Simplified Chinese display name. */
  nameZh: string;
  /** English display name. */
  nameEn: string;
  /** Cosmetic slot type. */
  category: CosmeticCategory;
  /** Unlock source / DLC / seasonal note. */
  source?: string;
  /** True for unused/unobtainable cosmetics. */
  unobtainable?: boolean;
  /** Known alternate internal IDs / aliases. */
  aliases?: string[];
}

export interface CatalogCurrency {
  /** Internal currency type string used in MCD1 save files (e.g. "Emerald"). */
  id: string;
  /** Official Simplified Chinese name. */
  nameZh: string;
  /** English name. */
  nameEn: string;
  /** Short description in Simplified Chinese. */
  descZh: string;
  /** Accent color hex for UI badges. */
  color: string;
  /** Known alternate internal IDs / aliases. */
  aliases?: string[];
}

export interface RarityInfo {
  id: ItemRarity;
  nameZh: string;
  nameEn: string;
  color: string;
}

export interface SearchItemFilters {
  category?: ItemCategory | 'all';
  rarity?: ItemRarity | 'all';
  dlc?: string;
  uniqueOnly?: boolean;
  includeUnobtainable?: boolean;
}

export interface SearchEnchantmentFilters {
  slot?: EnchantmentSlot | 'all';
  tier?: EnchantmentTier | 'all';
  includeExclusive?: boolean;
  includeUnobtainable?: boolean;
}

export interface ResolvedLabel {
  id: string;
  nameZh: string;
  nameEn: string;
  matched: boolean;
}
