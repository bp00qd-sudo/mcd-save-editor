# Minecraft Dungeons 1 (MCD1) Save Format Specification

> **Status of reference iOS sample (redacted for public repo)**
>
> **DOWNLOADED & ANALYZED (read-only).**
> - Archive: `Saved.zip` (iOS UE4 `Saved/` directory, not included in this repository).
> - **Key discovery**: iOS Minecraft Dungeons 1 stores **unencrypted `.sav` UTF-8 compact JSON files** (NOT `D001`-encrypted `.dat`!):
>   - `Saved/SaveGames/Character<GUID>.sav` (`59,729` bytes)
>   - `Saved/SaveGames/GlobalSave.sav` (`4,120` bytes) — global settings/stats, **not** a character save!
> - Full analysis and catalog/codec cross-checks are in **§7** below.

---

## 1. Sources Verified

All binary format, encryption, schema, and formula details in this document are verified against:

1. **`CutFlame/MCDSaveEdit`** (`MCDSaveEdit/Data/Profiles/*`, `Logic/GameCalculator.cs`, `Logic/Extensions/*`, `Data/Constants/*`, `Data/Enums/*`, `MCDSaveEditTests/TestData/Blank.dat`)
2. **`CutFlame/DungeonTools`** (`save-file-editor` branch: `SaveFileHandler.cs`, `AesEncryptionProvider.cs`, `Enums/*`, `Mapping/*`)
3. **`mcdungeons-charactermod`** (`common/dungeons_codec.py`, `linux/dungeons_cli_linux.py`, writeup at `gianlucabassani.com/blog/dungeonsrev/`) — AES key cross-verified directly against `MCDSaveEditTests/TestData/Blank.dat`.

---

## 2. Save File Locations

- **Windows (PC / Launcher / Steam / Proton)**:
  `%HOMEPATH%\Saved Games\Mojang Studios\Dungeons\<account-id>\Characters\<char-guid>.dat`
  - `<account-id>` is typically a 16-digit numeric folder (e.g. Microsoft/Xbox ID).
  - `savefile.dat` in `<account-id>\` is the account-level file, **not** an individual character file.
  - Character files live under `Characters\*.dat`.
- **Nintendo Switch**: Same encrypted binary format, typically with **no file extension** (`FileProcessHelper.cs`).
- **Linux (Lutris / Heroic / Wine / Bottles)**:
  `<wine-prefix>/drive_c/users/<user>/Saved Games/Mojang Studios/Dungeons/<account-id>/Characters/*.dat`
- **iOS (UE4 `Saved/SaveGames/`)** *(verified from user's `Saved.zip`)*:
  `Saved/SaveGames/Character<32-HEX-GUID>.sav` — **unencrypted** compact UTF-8 JSON with trailing `\n` (`LF`).
  - `Saved/SaveGames/GlobalSave.sav` is the account-wide settings/stats/keybinds file, **not** a character save!

---

## 3. Binary Format & Encryption

### 3.1 Encrypted PC `.dat` Layout

| Offset | Length | Field | Details |
| --- | --- | --- | --- |
| `0x00` | 8 bytes | Magic Header | `44 30 30 31 00 00 00 00` (`"D001\x00\x00\x00\x00"`) |
| `0x08` | `N × 16` bytes | Ciphertext | AES-256-ECB encrypted, zero-padded UTF-8 JSON (no compression, no IV, no MAC/checksum) |

- If the first 4 bytes are `44 30 30 31` (`"D001"`) but bytes `4..7` are non-zero, `DungeonTools.SaveFileHandler.StartsWithMagic` treats it as an error (`"File started with magic but next 4 bytes were non-zero"`).
- Wait: some decrypted or raw files lack the `D001\x00\x00\x00\x00` header (unencrypted JSON `.dat` or `.json`, optionally with UTF-8 BOM or UTF-16LE). Auto-detect by checking the 8-byte magic header first, then attempting JSON/BOM detection.

### 3.2 Cipher Parameters

- **Algorithm**: `AES-256-ECB` (FIPS 197, 14 rounds, 32-byte key, 16-byte block size, no IV)
- **Compression**: **None**
- **Key (32 bytes, hex)**:
  ```text
  5CEB9D0AEBB95AC0270B0AF6753DFC0EE3E68BB69479020F2430E2EA002BD4C9
  ```
- **Key (byte array)**:
  ```ts
  export const MCD1_AES_KEY = new Uint8Array([
    0x5c, 0xeb, 0x9d, 0x0a, 0xeb, 0xb9, 0x5a, 0xc0,
    0x27, 0x0b, 0x0a, 0xf6, 0x75, 0x3d, 0xfc, 0x0e,
    0xe3, 0xe6, 0x8b, 0xb6, 0x94, 0x79, 0x02, 0x0f,
    0x24, 0x30, 0xe2, 0xea, 0x00, 0x2b, 0xd4, 0xc9,
  ]);
  ```
- **Padding**: **Zero-byte padding (`0x00`)** — **NOT** PKCS#7!
  - Encrypt: `padLen = (16 - (plainBytes.length % 16)) % 16`; append `padLen` bytes of `0x00`.
    - When `plainBytes.length` is already a multiple of 16, **0 bytes** of padding are appended (`AesManaged` with `PaddingMode.Zeros` and `dungeons_codec.py`).
  - Decrypt: Find the **first `0x00` byte** in decrypted plaintext and truncate from that offset onward (`DungeonTools.SaveFileHandler.RemoveTrailingZeroes` — trailing bytes after the first `0x00` can contain garbage on some files). Note: if you want lossless detection of trailing nulls in a decrypted file, check whether bytes after `firstNull` are all `0x00` or non-zero junk.
- **Plaintext Encoding**: UTF-8 JSON without BOM. Official game saves use compact single-line JSON (no trailing newline in `Blank.dat`). Re-encoding either compact or indented JSON is valid for the game; preserve original formatting style in `SaveFormatInfo` for faithful no-op roundtrips.

### 3.3 Verification Result (`Blank.dat` from `CutFlame/MCDSaveEdit`)

Verified via standalone Python AES-256-ECB roundtrip verification:

- **File**: `MCDSaveEditTests/TestData/Blank.dat`
- **File size**: `472` bytes (`8`-byte header + `464`-byte ciphertext, `464 % 16 === 0`)
- **Magic**: `44 30 30 31 00 00 00 00` (`D001\x00\x00\x00\x00`)
- **Plaintext size**: `450` bytes + `14` bytes of `0x00` padding (`450 + 14 = 464`)
- **All trailing bytes after first `0x00` were `0x00`**: `true`
- **Pure-Python AES-256-ECB vs OpenSSL/`cryptography`**: identical across all 29 blocks
- **Re-encrypted byte-identical roundtrip (`reenc == orig`)**: **`true`**
- **Exact 16-byte multiple plaintext (`padLen = 0`)**: verified (`32` bytes plaintext → `8 + 32 = 40` bytes encrypted)
- **SHA-256 of `Blank.dat`**: `216c5236a24ee4d25becced4d5d4580b57788dd73d7b59166d4c1d06f0227d20`

Decoded `Blank.dat` JSON (v1):
```json
{"bonus_prerequisites":[],"clone":false,"cosmetics":[],"cosmeticsEverEquipped":[],"creationDate":"Jun 23, 2020","currency":[],"customized":false,"difficulties":null,"items":[],"itemsFound":[],"lobbychest_progress":null,"mob_kills":null,"name":"","playerId":"C2BC12F8-4800-51B5-D9E3-6F9E2865F96D","progress":null,"progressionKeys":[],"skin":"steve","threatLevels":null,"timestamp":1592978132,"totalGearPower":0,"trialsCompleted":[],"version":1,"xp":0}
```

### 3.4 Console & Edge Cases

1. **PS4 / Switch trailing duplicate JSON (`MCDSaveEdit/Data/Profiles/ProfileParser.cs`)**:
   - After decryption, PS4 and Switch saves may contain extra/duplicate data after the closing `}` of the first root JSON object, making naive `JSON.parse()` fail.
   - Parser should strip ASCII control characters (wait: preserve escaped sequences inside JSON strings!) and extract the **first balanced `{ ... }` object** (tracking string quotes `"` and backslash escapes `\`).
2. **Switch files without `.dat` extension**: Do not reject uploads solely by file extension; inspect magic header / content directly.
3. **Unknown / extra fields**: Real v3 saves (DLCs, Tower, merchants, modded saves) contain keys beyond v1. Preserve **all** unknown keys untouched at both root and nested object levels (`[key: string]: unknown`).
4. **Integer vs Float fields**:
   - `item.power` is a **floating-point number** (e.g. `11.42291355133057` displays as level `105`), NOT the integer level shown in-game!
   - `totalGearPower`, `xp`, `timestamp`, `version`, `currency[].count`, `enchantments[].level`, `enchantments[].investedPoints`, `inventoryIndex`, `completedEndlessStruggle`, `timesmodified` are integers.
   - `legendaryStatus` is `number | null` (nullable double in `MCDSaveEdit`).
5. **UTF-8 vs UTF-16**: Official PC saves are UTF-8 without BOM. For resilience when users export/paste JSON via Windows tools, `decodeSaveFile` may also detect UTF-8 BOM (`EF BB BF`) and UTF-16LE/BE BOM (`FF FE` / `FE FF`).
6. **`DefaultIgnoreCondition.WhenWritingNull` quirk in MCDSaveEdit**: In official saves (see `Blank.dat`), fields like `"difficulties": null`, `"lobbychest_progress": null`, `"mob_kills": null`, `"progress": null`, `"threatLevels": null` **are** emitted explicitly as `null`. Preserve explicit `null` values rather than deleting keys.

---

## 4. Complete JSON Schema (v1–v3)

### 4.1 Top-Level `ProfileSaveFile` Fields

| Key | Type | Notes |
| --- | --- | --- |
| `version` | `number` (int) | Save format version (`1` in `Blank.dat`, `3` in modern PC saves) |
| `timestamp` | `number` (int) | Unix timestamp in seconds (e.g. `1592978132`) |
| `creationDate` | `string` | Formatted like `"Jun 23, 2020"` (`"MMM d, yyyy"`), or `""` |
| `playerId` | `string` | GUID string (uppercase hyphenated in `Blank.dat`, e.g. `"C2BC12F8-..."`) |
| `uniqueSaveId` | `string?` | Unique save GUID (v2/v3) |
| `name` | `string` | Character name (often `""` — MCD1 normally doesn't require a name) |
| `skin` | `string` | Skin ID in lowercase/snake_case (e.g. `"steve"`, `"winter_warrior"`) |
| `clone` | `boolean` | Whether character is cloned |
| `customized` | `boolean` | Whether character has been customized |
| `totalGearPower` | `number` (int) | Cached displayed hero power level (integer) |
| `xp` | `number` (int) | Total cumulative hero XP (integer) |
| `currency` | `Currency[]` | Active currencies (`[{ type, count }]`) |
| `currenciesFound` | `string[]?` | Currency types ever discovered (e.g. `["Emerald", "Gold", "EyeOfEnder"]`) |
| `difficulties` | `Difficulties \| null` | `{ selected, unlocked, announced }` |
| `threatLevels` | `ThreatLevels \| null` | `{ unlocked: string \| null }` |
| `items` | `Item[]` | Equipped gear + backpack inventory (max 300 in standard UI) |
| `storageChestItems` | `Item[]?` | Camp storage chest items (added in later MCD1 update) |
| `itemsFound` | `string[]` | Item IDs ever found |
| `progress` | `Record<string, Progress> \| null` | Map from lowercase `levelId` to completion record |
| `bonus_prerequisites` | `string[]` | Secret mission unlock prerequisites (lowercase level IDs) |
| `progressionKeys` | `string[]` | Unlocked milestones / camp merchants (e.g. `"blacksmith_unlocked"`, etc.) |
| `finishedObjectiveTags` | `Record<string, number>?` | Objective tag completion counts |
| `strongholdProgress` | `Record<string, boolean>?` | Echoing Void stronghold eye flags (keys ending in `"Unlocked"`) |
| `cosmetics` | `Cosmetic[]` | Unlocked/equipped cosmetics (`[{ id, type }]`) |
| `cosmeticsEverEquipped` | `string[]` | Cosmetic IDs ever equipped |
| `lobbychest_progress` | `Record<string, { unlockedTimes: number }> \| null` | Camp chest progress |
| `merchantData` | `Record<string, MerchantDef>?` | Camp merchant states (`everInteracted`, `pricing.timesRestocked`, `quests`, `slots`) |
| `missionStatesMap` | `unknown \| null` | Tower / active mission state data (schema changed between 1.15.1 and 1.16.2 — preserve untouched!) |
| `mob_kills` | `Record<string, number> \| null` | Mob kill counters |
| `progressStatCounters` | `Record<string, number>?` | Misc progress stat counters |
| `mapUIState` | `MapUiState \| unknown` | `{ panPosition, selectedDifficulty, selectedMission, selectedRealm, selectedThreatLevel }` |
| `pendingRewardItem` | `unknown \| null` | Legacy single pending reward |
| `pendingRewardItems` | `unknown \| null` | Pending rewards array/object |
| `storageChestAnnouncement` | `unknown \| null` | UI flag/object |
| `endGameContentProgress` | `unknown \| null` | Endgame unlock announcements (e.g. `announcedUnlockedContent`) |
| `legendaryStatus` | `number \| null` | Optional double |
| `trialsCompleted` | `unknown[]` | Completed daily/seasonal trials |
| `uiHintsExpired` | `Array<{ hintType: string } \| unknown>` | Tutorial hints already shown |
| `videosPlayed` | `string[]?` | Cutscenes played |

### 4.2 `Currency`

```ts
{
  type: "Emerald" | "Gold" | "EyeOfEnder" | string;
  count: number; // unsigned integer
}
```

### 4.3 `Item` (in `items[]` and `storageChestItems[]`)

```ts
{
  type: string;                        // Internal item ID (e.g. "Sword", "ArchersStrappings", "Bow", "FireworksArrowItem")
  rarity: "Common" | "Rare" | "Unique";
  power: number;                       // Internal FLOAT! NOT displayed integer level.
  upgraded?: boolean | null;           // True if upgraded at Blacksmith
  equipmentSlot?:                      // Present on equipped items; omitted/null in backpack or chest
    | "MeleeGear"
    | "ArmorGear"
    | "RangedGear"
    | "HotbarSlot1"
    | "HotbarSlot2"
    | "HotbarSlot3"
    | null;
  inventoryIndex?: number | null;      // Slot index in backpack/chest when unequipped
  enchantments?: Enchantment[] | null; // Typically 9 entries (3 slots × 3 choices) for gear; absent/empty on artifacts
  netheriteEnchant?: Enchantment | null; // Gilded (镀金) built-in enchantment
  armorproperties?: ArmorProperty[] | null; // Intrinsic armor perks: [{ id, rarity }]
  gifted?: boolean | null;             // True if received via Gift Wrapper
  markedNew?: boolean | null;          // "New" badge in UI
  cloned?: boolean | null;             // Mod/clone metadata flag
  modified?: boolean | null;           // Mod metadata flag
  timesmodified?: number | null;       // Reroll/Enchantsmith count
}
```

### 4.4 `Enchantment` (slot choice and `netheriteEnchant`)

```ts
{
  id: string;              // "Unset" for empty slot, or enchantment ID (e.g. "CriticalHit", "RadianceMelee")
  level: number;           // integer 0..3 (0 = uninvested; 1..3 = tier I..III)
  investedPoints?: number | null; // Points invested in this slot (when present in save)
}
```

- Up to **9** options per item (`3` enchantment chunks × `3` choices each).
- On gilded items (`netheriteEnchant != null`), each non-gilded enchantment slot costs **+1 extra point per tier** (`baseCost + level`).

### 4.5 `ArmorProperty`

```ts
{
  id: string; // e.g. "AllyDamageBoost", "LifeStealAura", "SoulGatheringBoost", "MoveSpeedAura"
  rarity: "Common" | "Rare" | "Unique";
}
```

### 4.6 `Difficulties` & `ThreatLevels` & `Progress`

```ts
difficulties: {
  selected?: "Difficulty_1" | "Difficulty_2" | "Difficulty_3" | null;
  unlocked: "Difficulty_1" | "Difficulty_2" | "Difficulty_3";
  announced?: "Difficulty_1" | "Difficulty_2" | "Difficulty_3" | null;
}

threatLevels: {
  unlocked: string | null; // MCDSaveEdit ThreatLevelEnum: "Threat_1".."Threat_7" (see caveat below!)
}

progress: {
  [levelId: string]: {
    completedDifficulty?: string;   // "Difficulty_1" | "Difficulty_2" | "Difficulty_3"
    completedThreatLevel?: string;  // "Threat_1".."Threat_7" (or higher in later patches)
    completedEndlessStruggle?: number; // Apocalypse+ tier (0 = none, 1..25 = +1..+25)
  }
}
```

> **⚠ Important discrepancy caveat across community tools:**
> - `CutFlame/MCDSaveEdit` (`DifficultyEnum.cs`, `ProgressExtensions.cs`) and `CutFlame/DungeonTools` (`DifficultyNamingPolicy.cs`, `ThreatNamingPolicy.cs`) define:
>   - `Difficulty_1` = Default (默认), `Difficulty_2` = Adventure (冒险), `Difficulty_3` = Apocalypse (天启)
>   - `completedEndlessStruggle > 0` indicates Apocalypse+ (`+1` .. `+25`).
>   - `progress[levelId]` fields are `{ completedDifficulty, completedThreatLevel, completedEndlessStruggle }`.
> - `mcdungeons-charactermod` (`linux/dungeons_cli_linux.py`) sets `difficulties.* = "Difficulty_2"`, `threatLevels.unlocked = "Threat_25"`, and `progress[levelId] = { completed: true, unlocked: true }` — likely either a newer/different patch assumption or script error. **Preserve whatever structure already exists in the loaded save**, and default new `progress` edits to the `MCDSaveEdit` schema unless the loaded save uses `{ completed, unlocked }`!

### 4.7 `Cosmetic`

```ts
{
  id: string;   // e.g. "HeroCape", "BabyChicken", "ParrotPet", "ArcticFox"
  type: string; // "Cape" | "Pet" (plus any future types like "Emote"/"Flair" preserved as-is)
}
```

### 4.8 `MerchantDef` (`merchantData[merchantId]`)

```ts
{
  everInteracted: boolean;
  pricing: { timesRestocked: number };
  quests: Record<string, { dynamicQuestState: unknown; questState: unknown }>;
  slots: Record<string, { item: Item; priceMultiplier: number; rebateFraction: number; reserved: boolean }>;
}
```

---

## 5. Game Math Formulas (`MCDSaveEdit/Logic/GameCalculator.cs`)

All formulas below match `MCDSaveEditTests/GameCalculatorTests.cs`:

- **Item display level from internal float `power`**:
  ```ts
  level = power <= 0 ? 0 : Math.floor((Math.max(1, power) - 1 + 0.00001) * 10) + 1;
  ```
  Examples: `11.42291355133057 → 105`, `11.49747276306152 → 105`, `11.5050516128540 → 106`, `20.89999961853027 → 200`, `20.9 → 200`.
- **Internal float `power` from desired integer item level**:
  ```ts
  power = level <= 0 ? 0 : (Math.max(1, level) - 1) / 10 + 1 + 0.00001;
  ```
  *(Note: the `+ 0.00001` avoids IEEE-754 floor boundary drift like `20.899999999999999` rounding down to 199! Verified for all integers `0..999,999` in `TestLevelToPowerToLevel`.)*
- **Hero level from cumulative `xp`**:
  ```ts
  level = Math.floor((1 / 30) * (Math.sqrt(3 * xp + 100) + 20));
  ```
- **Cumulative `xp` required for hero level `L`**:
  ```ts
  xp = 100 * (L - 1) * (3 * L - 1);
  ```
  Examples: `L=1 → 0`, `L=2 → 500`, `L=10 → 26,100`, `L=50 → 730,100`, `L=100 → 2,960,100`, `L=200 → 11,920,100`, `L=1000 → 299,600,000`.
- **Equipped Hero Power (weighted average of raw `power` floats)**:
  ```ts
  heroPowerFloat = (melee + armor + ranged) / 4 + (slot1 + slot2 + slot3) / 12;
  heroPowerDisplay = levelFromPower(heroPowerFloat);
  ```
- **Enchantment Point Cost (per enchantment tier `level` ∈ `0..3`)**:
  - Common normal: `level === 0 ? 0 : (level * (level + 1)) / 2` → `0, 1, 3, 6`
  - Powerful normal: `level === 0 ? 0 : (level * (level + 3)) / 2` → `0, 2, 5, 9`
  - On **Gilded** items (`item.netheriteEnchant != null`): add `+ level` → Common `0, 2, 5, 9`; Powerful `0, 3, 7, 12`
- **Remaining Enchantment Points (`ProfileExtensions.cs`)**:
  ```ts
  used = 1 + sum(item.enchantmentPoints() for item in [...items, ...(storageChestItems ?? [])]);
  remaining = heroLevel - used;
  ```
  *(Level 1 starts with 0 spendable points, so `used` is initialized to `1`.)*

---

## 6. Reference IDs (From `MCDSaveEdit` & `DungeonTools`)

*(User-specific IDs actually found in the user's iOS save are cataloged in **§7** below.)*

### 6.1 Currencies
- `Emerald`, `Gold`, `EyeOfEnder`

### 6.2 Equipment Slots
- `MeleeGear`, `ArmorGear`, `RangedGear`, `HotbarSlot1`, `HotbarSlot2`, `HotbarSlot3`

### 6.3 Rarities
- `Common`, `Rare`, `Unique`

### 6.4 Default Item IDs (`Constants.ItemData.cs`)
- Melee: `Sword`
- Armor: `ArchersStrappings`
- Ranged: `Bow`
- Artifact: `FireworksArrowItem`
- Default Armor Property: `AllyDamageBoost`

### 6.5 Powerful Enchantment IDs (`Constants.EnchantmentData.cs`)
`Backstabber`, `FinalShout`, `Chilling`, `Protection`, `PotionThirstMelee`, `PotionThirstRanged`, `GravityPulse`, `CriticalHit`, `Exploding`, `RadianceMelee`, `GravityMelee`, `Shockwave`, `Swirling`, `Gravity`, `TempoTheft`, `ChainReaction`, `RadianceRanged`, `ShockWeb`, `VoidTouchedMelee`, `VoidTouchedRanged`, `MultiCharge`, `DeathBarter`, `FireFocus`, `LightningFocus`, `MultiDodge`, `PoisonFocus`, `SoulFocus`.

*(Known ID casing quirks from `Constants.StringData.cs`: `Powerbow` vs `PowerBow`, `LongBow` vs `Longbow`, `Beenest` vs `BeeNest`, `Daggers_unique2` vs `Daggers_Unique2`, `TwistingVineBow_UNique1` vs `TwistingVineBow_Unique1`, `OakWoodBrew` vs `OakwoodBrew`, `Firetrail` vs `FireTrail`, `CorruptedSeeds` vs `CorruptedSeeds_Unique1` — case-insensitive catalog lookup is essential!)*

### 6.6 Mission / Level IDs (`Constants.MapData.cs`)
- **Mainland**: `squidcoast`, `creeperwoods`, `creepycrypt` (secret), `mooshroomisland` (secret), `soggycave` (secret), `soggyswamp`, `mooncorecaverns`, `cacticanyon`, `pumpkinpastures`, `archhaven` (secret), `deserttemple`, `fieryforge`, `lowertemple` (secret), `highblockhalls`, `obsidianpinnacle`, `underhalls` (secret)
- **Jungle Awakens**: `dingyjungle`, `overgrowntemple`, `bamboobluff` (secret)
- **Creeping Winter**: `frozenfjord`, `lonelyfortress`, `lostsettlement` (secret)
- **Howling Peaks**: `windsweptpeaks`, `galesanctum`, `gauntletgales`, `endlessrampart` (secret)
- **Hidden Depths (Oceans)**: `coralrise`, `abyssalmonument`, `radiantravine` (secret)
- **Flames of the Nether**: `netherwastes`, `warpedforest`, `basaltdeltas`, `crimsonforest` (secret), `netherfortress` (secret), `soulsandvalley` (secret)
- **Echoing Void**: `thestronghold`, `blightedcitadel`, `enderwilds`

### 6.7 Armor Properties (`DungeonTools/ArmorPropertyType.cs`)
`SoulGatheringBoost`, `SuperbDamageAbsorption`, `MissChance`, `TeleportChance`, `ItemDamageBoost`, `ItemCooldownDecrease`, `AllyDamageBoost`, `IncreasedArrowBundleSize`, `MeleeDamageBoost`, `RangedDamageBoost`, `LifeStealAura`, `MoveSpeedAura`, `PetBat`, `AreaHeal`, `MoveSpeedReduction`, `IncreasedMobTargeting`, `PotionCooldownDecrease`, `DodgeCooldownIncrease`, `DodgeSpeedIncrease`, `DodgeInvulnerability`, `DamageAbsorption`, `SlowResistance`, `MeleeAttackSpeedBoost`.

### 6.8 Cosmetics (`DungeonTools` `Skin.cs`, `Cape.cs`, `Pet.cs`)
- **Skins (snake_case)**: `alex`, `annika`, `archeologist`, `baako`, `bediako`, `darian`, `elaine`, `eshe`, `esperanza`, `explorer`, `frosty`, `fuego`, `greta`, `hal`, `hedwig`, `hex`, `igor`, `jade`, `mayeso`, `morris`, `neo`, `nuru`, `pake`, `qamar`, `sam`, `sergey`, `shikoba`, `steve`, `sven`, `valorie`, `violet`, `wargen`, `winter_warrior`, `zola`.
- **Capes**: `BaseCape`, `HeroCape`, `HammerCape`, `IronGolemCape`, `SinisterCape`.
- **Pets**: `BabyChicken`, `ParrotPet`, `ArcticFox` (alt: `SnowFox`).

### 6.9 Camp Merchant Progression Keys (observed in `mcdungeons-charactermod`)
`blacksmith_unlocked`, `luxurymerchant_unlocked`, `mysterymerchant_unlocked`, `giftwrapper_unlocked`, `enchantmentmerchant_unlocked`, `shopkeeper_unlocked`.

---

## 7. User Save Specifics (Real iOS Save — Analyzed)

### 7.1 Archive & Files (redacted reference iOS save)

- **Source**: Reference iOS `Saved.zip` archive (not included in repository).
- **Platform**: **iOS** (confirmed by `Saved/Config/CrashReportClient/UE4CC-IOS-.../` and `Saved/Config/IOS/*.ini`).
- **Save files inside `Saved/SaveGames/`**:
  1. **`Character<GUID>.sav`** (`59,729` bytes)
     - **Format**: **Unencrypted compact UTF-8 JSON** with trailing `\n` (`LF`), **no** `D001` header, **no** BOM, **no** null bytes, **no** CRLF.
     - **UE4 float formatting**: Trailing zeros kept (e.g. `1.68161666393280`, `1.0`, `1.586862444877625`).
  2. **`GlobalSave.sav`** (`4,120` bytes)
     - **Format**: Same unencrypted compact UTF-8 JSON + trailing `\n`. Account-wide settings, keybinds, `trackedStats` (65 keys), `skinsSelected` (12 skins), `reconnect` (`guid`/`sessionId` — masked), `recentFiles`. **NOT** a character save!

### 7.2 Roundtrip & Math Verification (`src/core` + `src/data`)

- `decodeSaveFile(Character*.sav)` auto-detected `container: "raw-json-utf8"`, `jsonIndent: 0`, `trailingWhitespace: "\n"`, `lineEnding: "\n"`, `hasBom: false`, `trailingNullBytes: 0`.
- `encodeSaveFile` produced `58,506` bytes (vs `59,729` bytes original):
  - **Byte-identical**: `false` — strictly because JS `JSON.stringify` drops UE4 trailing decimal zeros (`1.68161666393280` → `1.6816166639328`, `1.0` → `1`).
  - **Semantic JSON deep-equal (parsed)**: **`true`**. All unknown/extra fields and `missionStatesMap.thetower` (`50,649` bytes, 85% of the file!) preserved intact.
- **`validateSaveData(Character*.sav)`**: `[]` (no issues).
- **`validateSaveData(GlobalSave.sav)`**: `[]` (**BUG/GAP** — should flag GlobalSave as non-character file!).
- **Level / XP / Power / Enchantment Points**:
  - `xp`: `17533` → `xpToLevel(17533) = 8` (exact).
  - Equipped raw floats → display levels:
    - `MeleeGear` (`Daggers`): `2.344629764556885` → `14`
    - `ArmorGear` (`PiglinArmor`): `1.961207985877991` → `10`
    - `RangedGear` (`ScatterCrossbow`): `1.586862444877625` → `6`
    - `HotbarSlot1` (`BootsOfSwiftness`): `1.384487152099609` → `4`
    - `HotbarSlot2` (`BootsOfSwiftness`): `1.763969898223877` → `8`
    - `HotbarSlot3` (`BeeNest`): `2.008209943771362` → `11`
  - Saved `totalGearPower`: `9`.
    - `calculateHeroPowerFloat(data)` = `9.4167` → `calculateHeroPower(data)` = **`9`** (**exact match** via weighted average of integer slot levels!).
    - *(Note: `levelFromPower(weightedRawFloat = 1.9029)` gives `10`, so MCD1/iOS v3 matches the weighted integer display average here.)*
  - Enchantment points: `total = 7` (`Lv.8 - 1`), `spent = 5` (`Leeching` lvl 1 = 1, `BeastSurge` lvl 2 = 3, `BonusShot` lvl 1 = 1), `available = 2`.

### 7.3 Observed Top-Level Schema & Personal Field Masking

- `version`: `3`
- `timestamp`: `1797741423`, `creationDate`: `"Dec 20, 2026"`
- `playerId`: `<MASKED 36-char uppercase hyphenated GUID>`
- `uniqueSaveId`: `<MASKED 32-char uppercase hex string, no hyphens>`
- `name`: `""`, `skin`: `"wargen"`, `clone`: `false`, `customized`: `false`, `legendaryStatus`: `0` (integer)
- `difficulties`: `{"selected":"Difficulty_1","unlocked":"Difficulty_1"}` *(note: `announced` omitted)*
- `threatLevels`: `{"unlocked":"Threat_4"}`
- `currency`: `[{"count":677,"type":"Emerald"},{"count":2,"type":"EyeOfEnder"}]` (`currenciesFound`: `["Emerald","EyeOfEnder"]`)
- `bonus_prerequisites`: `[]`, `trialsCompleted`: `[]`, `pendingRewardItems`: `[]`, `cosmetics`: `[]`, `storageChestItems`: `[]`, `lobbychest_progress`: `null` *(note: `pendingRewardItem` singular omitted)*
- `finishedObjectiveTags`: `{"Objective_RescuedVillager":8}`
- `progressStatCounters`: `{"DEFEAT_ENCHANTED_MOBS":2,"DEFEAT_EVENT_MOBS":4,"WIN_MISSIONS":4,"WIN_MISSIONS_DEFAULT":4}`
- `endGameContentProgress`: `{"announcedUnlockedContent":["EmergentDifficulty"]}`
- `storageChestAnnouncement`: `{"inventoryAnnounced":false,"storageAnnounced":false}`
- `mapUIState`: `{"panPosition":{"x":"1028.000000","y":"36.000000"},"selectedDifficulty":"Difficulty_1","selectedRealm":"ArchIllagerRealm","selectedThreatLevel":"Threat_2"}` *(note: `panPosition` coords are stringified decimals)*
- `videosPlayed`: `["file://../../../Dungeons/Content/Movies/DLC6/End_C1_Stronghold_Intro.mp4"]`
- `missionStatesMap`: `{"thetower":{"missionStates":[{...19 floors in towerConfig...}]}}` (**`50,649` bytes — 85% of the entire file!**)
- `strongholdProgress` (13 keys): `strongholdDeepwoodBrookUnlocked`, `strongholdHasDeepwoodBrookEye` (`true`), `strongholdHasHighblockHideawayEye`, `strongholdHasOldTownHallEye`, `strongholdHasSunkenWatchtowerEye` (`true`), `strongholdHasTheTrialOfTheNamelessEye`, `strongholdHasTheUndercroftEye`, `strongholdHighblockHideawayUnlocked`, `strongholdOldTownHallUnlocked`, `strongholdSunkenWatchtowerUnlocked`, `strongholdTheTrialOfTheNamelessUnlocked`, `strongholdTheUndercroftUnlocked`, `strongholdUsedPortal`.
- `progressionKeys` (5 keys): `EndOwner`, `EnderEyeDeepwoodBrook`, `shopkeeper_unlocked`, `EnderEyeSunkenWatchtower`, `giftwrapper_unlocked`.
- `merchantData` (10 keys, UE4 `Default__` prefix): `Default__AdventureHubMerchantDef`, `Default__GiftWrapperMerchantDef`, `Default__HyperMissionMerchantDef`, `Default__StorageChestMerchantDef`, `Default__TowerArtisanMerchantDef`, `Default__TowerBlacksmithMerchantDef`, `Default__TowerCompleteMerchantDef`, `Default__TowerFloorCompleteMerchantDef`, `Default__TowerGilderMerchantDef`, `Default__VillageMerchantDef`.
  - Merchant slot items carry extra keys: `gifted`, `modified`, `timesmodified`.
- **Backpack/Item structural nuances**:
  - `items` has `23` entries: indices `0..5` are the 6 equipped slots (no `inventoryIndex`), indices `6..22` have `inventoryIndex: 1..17` (**1-based!**).
  - Early-game gear items have **`enchantments.length === 3`** (1 chunk × 3 choices, NOT 9!). Artifacts omit `enchantments`.
  - Every enchantment object explicitly carries `{ id, investedPoints, level }` (even when `level: 0`).
  - Item keys observed: `armorproperties`, `enchantments`, `equipmentSlot`, `inventoryIndex`, `power`, `rarity`, `type`, `upgraded` (plus `gifted`, `modified`, `timesmodified` on merchant items).
  - Rarities observed: `Common`, `Rare`.

### 7.4 Unique IDs Actually Found in the Real Save

- **Currencies (2)**: `Emerald`, `EyeOfEnder`
- **Items (`items` + `itemsFound` + merchant slots = 19)**: `ArchersStrappings`, `Axe`, `Axe_Unique1`, `BeeNest`, `BootsOfSwiftness`, `Bow`, `Bow_Unique1`, `Daggers`, `Daggers_Unique3`, `FireworksArrowItem`, `FishingRod`, `GiftBox` *(merchant only — **MISSING from catalog**)*, `Glaive`, `HuntingBow`, `Longbow` *(merchant)*, `PiglinArmor`, `ScatterCrossbow`, `Sword`, `WolfArmor` *(breakdown: `items` has 13 unique, `itemsFound` adds 4 [`ArchersStrappings`, `Axe_Unique1`, `Bow_Unique1`, `Daggers_Unique3`], merchant slots add 2 [`GiftBox`, `Longbow`] = 19)*
- **Enchantments (`items` + merchant slots = 28)**: `Backstabber`, `BeastSurge`, `BonusShot`, `BurstBowstring`, `Committed`, `DippingPoison`, `DynamoMelee`, `DynamoRanged` *(merchant)*, `Flee`, `Frenzied`, `Leeching`, `Looting`, `MultiShot`, `PainCycle`, `PoisonedMelee`, `PoisonedRanged`, `PotionFortification`, `Power`, `Prospector` *(**MISSING bare ID from catalog** — rolled on `WolfArmor`, `Sword`, `Glaive`!)*, `ResurrectionSurge`, `ShadowFlash`, `Smiting` *(rolled on `ScatterCrossbow` ranged — **slot mismatch**!)*, `Supercharge`, `Thorns`, `Thundering`, `TumbleBee`, `Unchanting` *(rolled on `Bow` ranged — **slot mismatch**!)*, `Unset`
- **Armor Properties (4)**: `AllyDamageBoost`, `AreaHeal`, `ItemCooldownReset`, `ItemDamageBoost`
- **Missions (`progress` + `missionStatesMap` = 5)**: `creeperwoods`, `netherwastes`, `soggyswamp`, `squidcoast`, `thetower`
- **Cosmetics (`cosmetics` is `[]`, `cosmeticsEverEquipped` = 11, `skin` = 1)**: `wargen`, `HeroCape`, `SinisterCape`, `IceologerCape`, `ParrotPet`, `BabyChicken`, `BabyPig`, `BabyGhast`, `BabyGoat`, `ArcticFox`, `BabyTurtle`, `Friendermite`
- **`GlobalSave.sav` `skinsSelected` (12)**: `baako`, `eshe`, `wargen`, `skelly`, `Loge`, `striderboy` *(**MISSING from catalog**)*, `corrupted_defender`, `voyager` *(**MISSING from catalog**)*, `monumental`, `igor`, `zola`, `steve`
- **UI Hints Expired (12)**: `Movement`, `Objective`, `DefeatZombie`, `Map`, `PickupArrow`, `RangedAttack`, `LowHealth`, `Artifact_Pickup`, `Artifact_OpenInventory`, `Artifact_Equip`, `MissionSelect_Marker`, `Enchanting_ItemEnchanted`
- **Mob Kills (45)**: `babyzombie`, `blaze`, `blazespawner`, `cauldronboss`, `cow`, `creeper`, `enchanter`, `enderman`, `endersent_thornblight`, `endersent_writherot`, `endling`, `hoglin`, `husk`, `junglezombie`, `magmacube-large`, `magmacube-medium`, `magmacube-small`, `piggybank`, `piglinrangedvariant0`, `piglinrangedvariant2`, `piglinvariant0`, `piglinvariant1`, `piglinvariant2`, `sheep`, `skeletonvariant0`, `skeletonvariant1`, `skeletonvariant2`, `slimelarge`, `slimemedium`, `slimesmall`, `spider`, `vindicatorvariant0`, `vindicatorvariant1`, `vindicatorvariant2`, `wavewhisperer`, `witch`, `witherskeleton`, `witherskeletonranged`, `zombievariant0`, `zombievariant1`, `zombievariant2`, `zombifiedpiglinrangedvariant0`, `zombifiedpiglinrangedvariant1`, `zombifiedpiglinvariant0`, `zombifiedpiglinvariant1`

### 7.5 Actionable Gaps Found Against Current Editor

1. **`@catalog-data` (`src/data/`)**:
   - Add bare enchantment ID **`Prospector`** with `slots: ['melee', 'ranged', 'armor']` (real save rolled `Prospector` on `WolfArmor`, `Sword`, `Glaive` — catalog currently only has `ProspectorMelee`/`ProspectorRanged`/`ProspectorArmor`).
   - Add `'ranged'` slot to bare **`Smiting`** (rolled on `ScatterCrossbow`) and bare **`Unchanting`** (rolled on `Bow`).
   - Add item **`GiftBox`** (Gift Wrapper merchant item, `artifact` or special/misc).
   - Add skins **`striderboy`** and **`voyager`** (seen in `GlobalSave.sav` `skinsSelected`).
2. **`@core-codec` (`src/core/`)**:
   - Update `validateSaveData` to emit an `'error'` when a JSON file is clearly **`GlobalSave.sav`** (has `trackedStats`/`settings`/`keybinds2` and lacks `items`/`xp`/`currency`/`playerId`).
   - Keep `missionStatesMap` (50 KB+), `strongholdProgress` (13 keys), `merchantData` (`Default__*`), `cosmeticsEverEquipped` untouched; support 1-chunk (`length === 3`) `enchantments[]` cleanly and `inventoryIndex` 1-based numbering.
   - Add regression test verifying semantic roundtrip of real iOS `Character*.sav` (read-only) and detection of `GlobalSave.sav`.
3. **`@ui-app` (`src/components/`)**:
   - Add **`.sav`** to file picker `accept` (`LandingView.tsx:107`, `App.tsx:446`) and document iOS path `Saved/SaveGames/Character*.sav`.
   - When an unencrypted `.sav` is loaded (`format.container === 'raw-json-utf8'` and filename ends with `.sav`), primary export button in `HeaderBar.tsx` should export **`.sav` 明文存档** (`encodeSaveFile(data, format)`, compact JSON + trailing `\n`) rather than forcing encryption to `.dat` (offer secondary "导出为 PC 加密 .dat" option!).
   - Show a friendly error message if the user accidentally opens `GlobalSave.sav` telling them to select `Character*.sav` instead.
   - Verify `ItemInspector` renders 1-chunk (`3` choices) items cleanly and allows adding a 2nd/3rd chunk.

