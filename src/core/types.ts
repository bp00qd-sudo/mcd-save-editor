/**
 * Rich TypeScript types for Minecraft Dungeons 1 (MCD1) save files.
 *
 * Every interface allows unknown/extra properties via index signatures so
 * roundtrip editing never silently strips fields added by newer updates,
 * DLCs, events, or mods.
 */

import type { PaddingMode } from './aes.ts';

export type McdSaveContainerType =
  | 'd001-aes-256-ecb'
  | 'raw-json-utf8'
  | 'raw-json-utf16le'
  | 'raw-json-utf16be';

export type McdTextEncoding = 'utf-8' | 'utf-16le' | 'utf-16be';

export type McdEquipmentSlot =
  | 'MeleeGear'
  | 'ArmorGear'
  | 'RangedGear'
  | 'HotbarSlot1'
  | 'HotbarSlot2'
  | 'HotbarSlot3'
  | (string & {});

export type McdRarity = 'Common' | 'Rare' | 'Unique' | (string & {});

export type McdDifficulty =
  | 'Difficulty_1'
  | 'Difficulty_2'
  | 'Difficulty_3'
  | 'DEFAULT'
  | 'ADVENTURE'
  | 'APOCALYPSE'
  | (string & {});

export interface SaveFormatInfo {
  /** Detected binary/container format of the loaded file. */
  container: McdSaveContainerType;
  /** Original file name, if supplied. */
  fileName?: string;
  /** Original file size in bytes. */
  originalByteLength: number;
  /** Exact magic/header bytes prepended before encrypted payload (e.g. D001\0\0\0\0). */
  headerBytes?: Uint8Array;
  /** Cipher name if encrypted. */
  cipher?: 'aes-256-ecb';
  /** Encryption key used for decryption & re-encryption (if encrypted). */
  key?: Uint8Array;
  /** Padding mode detected on decrypt (preserved on re-encode; PC MCD1 uses 'zero'). */
  padding?: PaddingMode;
  /** Text encoding of the JSON payload. */
  encoding: McdTextEncoding;
  /** Whether the JSON text started with a byte-order mark (BOM). */
  hasBom: boolean;
  /** Indentation detected in the original JSON (number of spaces, '\t', or 0 for compact). */
  jsonIndent: number | string;
  /** Exact trailing whitespace (e.g. '\n', '\r\n', '') after the closing JSON brace. */
  trailingWhitespace: string;
  /** Number of trailing 0x00 bytes present inside the decrypted plaintext buffer (outside padding). */
  trailingNullBytes: number;
  /** Original line ending style inside JSON ('\n' or '\r\n'). */
  lineEnding: '\n' | '\r\n';
  /**
   * Extra trailing bytes after the encrypted payload blocks (rare, e.g. checksum/footer).
   * Preserved verbatim on encode if present.
   */
  footerBytes?: Uint8Array;
  /**
   * Trailing garbage/duplicate text found after the first balanced JSON object
   * (known PS4/Switch console save quirk). Stored so decoding succeeds cleanly.
   */
  trailingRawSuffix?: string;
  /** Whether the save had a console duplicate suffix stripped during parsing. */
  hadConsoleTrailingData?: boolean;
  /** Whether text decoding fell back from strict UTF decoding to replacement characters (U+FFFD). */
  lossyDecode?: boolean;
  /** Short human-readable reason explaining why lossy decoding occurred. */
  lossyDecodeReason?: string;
  /** Original JSON key order / formatting notes for debugging or UI badge display. */
  formatLabel: string;
}

export interface McdCurrency {
  type: string;
  count: number;
  [key: string]: unknown;
}

export interface McdEnchantment {
  id: string;
  level: number;
  investedPoints?: number;
  [key: string]: unknown;
}

export interface McdArmorProperty {
  id: string;
  rarity?: McdRarity;
  [key: string]: unknown;
}

export interface McdCosmeticEntry {
  id: string;
  type: string;
  [key: string]: unknown;
}

export interface McdItem {
  type: string;
  power: number;
  rarity?: McdRarity;
  equipmentSlot?: McdEquipmentSlot | null;
  inventoryIndex?: number;
  enchantments?: McdEnchantment[];
  netheriteEnchant?: McdEnchantment | null;
  armorproperties?: McdArmorProperty[];
  gifted?: boolean;
  gilded?: boolean;
  cloned?: boolean;
  markedNew?: boolean;
  upgraded?: boolean;
  modified?: boolean;
  timesmodified?: number;
  timesUpgraded?: number;
  [key: string]: unknown;
}

export interface McdProgressEntry {
  completedDifficulty?: McdDifficulty;
  completedThreatLevel?: string;
  completedEndlessStruggle?: number;
  [key: string]: unknown;
}

export interface McdSelectedDifficulty {
  difficulty?: McdDifficulty;
  threatLevel?: string;
  endlessStruggle?: number;
  [key: string]: unknown;
}

export interface McdDifficulties {
  announced?: McdDifficulty;
  selected?: McdSelectedDifficulty;
  unlocked?: McdDifficulty;
  [key: string]: unknown;
}

export interface McdThreatLevels {
  unlocked?: string;
  [key: string]: unknown;
}

export interface McdSaveData {
  version?: number;
  timestamp?: number;
  creationDate?: string;
  playerId?: string;
  uniqueSaveId?: string;
  name?: string;
  skin?: string;
  cape?: string;
  pet?: string;
  clone?: boolean;
  customized?: boolean;
  totalGearPower?: number;
  xp?: number;
  currency?: McdCurrency[];
  currenciesFound?: string[];
  difficulties?: McdDifficulties;
  threatLevels?: McdThreatLevels;
  items?: McdItem[];
  storageChestItems?: McdItem[];
  storageChestAnnouncement?: unknown;
  itemsFound?: string[];
  progress?: Record<string, McdProgressEntry>;
  bonus_prerequisites?: unknown[];
  progressionKeys?: unknown[];
  finishedObjectiveTags?: string[];
  strongholdProgress?: Record<string, boolean>;
  cosmetics?: Array<McdCosmeticEntry | string>;
  cosmeticsEverEquipped?: string[];
  lobbychest_progress?: unknown;
  merchantData?: Record<string, unknown>;
  missionStatesMap?: Record<string, unknown>;
  mob_kills?: Record<string, number>;
  mapUIState?: Record<string, unknown>;
  pendingRewardItem?: McdItem | null;
  pendingRewardItems?: McdItem[];
  progressStatCounters?: Record<string, unknown>;
  trialsCompleted?: unknown[];
  uiHintsExpired?: string[];
  videosPlayed?: string[];
  endGameContentProgress?: Record<string, unknown>;
  endgameContent?: unknown[];
  legendaryStatus?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface LoadedSave {
  data: McdSaveData;
  format: SaveFormatInfo;
  /** Original raw JSON string before parsing (useful for diffing/debugging). */
  rawJson: string;
}

export type ValidationSeverity = 'error' | 'warning' | 'info';

export interface SaveValidationIssue {
  severity: ValidationSeverity;
  path: string;
  code: string;
  message: string;
}

export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
  maxSize: number;
}

/** Equipment slots ordered in standard UI display order. */
export const EQUIPMENT_SLOTS: readonly McdEquipmentSlot[] = [
  'MeleeGear',
  'RangedGear',
  'ArmorGear',
  'HotbarSlot1',
  'HotbarSlot2',
  'HotbarSlot3',
] as const;

/** Standard MCD1 enchant slots layout: 3 chunks × 3 choices = 9 entries. */
export const ENCHANT_CHUNKS_COUNT = 3;
export const ENCHANT_CHOICES_PER_CHUNK = 3;
export const MAX_ENCHANT_LEVEL = 3;
