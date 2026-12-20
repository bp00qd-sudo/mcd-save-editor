import type { CatalogMission } from './types';

/**
 * Verified Minecraft Dungeons 1 mission internal IDs.
 * Sourced from Minecraft Wiki (Mission Select / Data values).
 * Note: Redstone Mines uses "MooncoreCaverns", Panda Plateau uses "BambooBluff",
 * Colossal Rampart uses "EndlessRampart", and "???" uses "MooshroomIsland".
 */
export const MISSIONS: CatalogMission[] = [
  // Mainland (Base Game)
  {
    id: 'SquidCoast',
    nameZh: '乌贼海岸',
    nameEn: 'Squid Coast',
    dlc: 'Base',
  },
  {
    id: 'CreeperWoods',
    nameZh: '苦力怕森林',
    nameEn: 'Creeper Woods',
    dlc: 'Base',
  },
  {
    id: 'CreepyCrypt',
    nameZh: '苦力怕地穴',
    nameEn: 'Creepy Crypt',
    dlc: 'Base',
    isSecret: true,
  },
  {
    id: 'PumpkinPastures',
    nameZh: '南瓜牧场',
    nameEn: 'Pumpkin Pastures',
    dlc: 'Base',
  },
  {
    id: 'ArchHaven',
    nameZh: '灾厄港口',
    nameEn: 'Arch Haven',
    dlc: 'Base',
    isSecret: true,
  },
  {
    id: 'SoggySwamp',
    nameZh: '潮湿沼泽',
    nameEn: 'Soggy Swamp',
    dlc: 'Base',
  },
  {
    id: 'SoggyCave',
    nameZh: '潮湿洞穴',
    nameEn: 'Soggy Cave',
    dlc: 'Base',
    isSecret: true,
  },
  {
    id: 'MooncoreCaverns',
    nameZh: '红石矿山',
    nameEn: 'Redstone Mines',
    dlc: 'Base',
    aliases: ['RedstoneMines'],
  },
  {
    id: 'FieryForge',
    nameZh: '烈焰锻造厂',
    nameEn: 'Fiery Forge',
    dlc: 'Base',
  },
  {
    id: 'CactiCanyon',
    nameZh: '仙人掌峡谷',
    nameEn: 'Cacti Canyon',
    dlc: 'Base',
  },
  {
    id: 'DesertTemple',
    nameZh: '沙漠神殿',
    nameEn: 'Desert Temple',
    dlc: 'Base',
  },
  {
    id: 'LowerTemple',
    nameZh: '地下神殿',
    nameEn: 'Lower Temple',
    dlc: 'Base',
    isSecret: true,
  },
  {
    id: 'HighblockHalls',
    nameZh: '高墩大厅',
    nameEn: 'Highblock Halls',
    dlc: 'Base',
  },
  {
    id: 'Underhalls',
    nameZh: '大厅之下',
    nameEn: 'Underhalls',
    dlc: 'Base',
    isSecret: true,
  },
  {
    id: 'ObsidianPinnacle',
    nameZh: '黑曜之巅',
    nameEn: 'Obsidian Pinnacle',
    dlc: 'Base',
  },
  {
    id: 'MooshroomIsland',
    nameZh: '？？？',
    nameEn: '???',
    dlc: 'Base',
    isSecret: true,
    aliases: ['CowLevel', 'Mooshroom'],
  },

  // Jungle Awakens
  {
    id: 'DingyJungle',
    nameZh: '昏暗丛林',
    nameEn: 'Dingy Jungle',
    dlc: 'Jungle Awakens',
  },
  {
    id: 'OvergrownTemple',
    nameZh: '荒芜神庙',
    nameEn: 'Overgrown Temple',
    dlc: 'Jungle Awakens',
  },
  {
    id: 'BambooBluff',
    nameZh: '熊猫高原',
    nameEn: 'Panda Plateau',
    dlc: 'Jungle Awakens',
    isSecret: true,
    aliases: ['PandaPlateau'],
  },
  {
    id: 'TreetopTangle',
    nameZh: '树梢缠斗',
    nameEn: 'Treetop Tangle',
    dlc: 'Base',
  },

  // Creeping Winter
  {
    id: 'FrozenFjord',
    nameZh: '冰霜峡湾',
    nameEn: 'Frosted Fjord',
    dlc: 'Creeping Winter',
    aliases: ['FrostedFjord'],
  },
  {
    id: 'LoneFortress',
    nameZh: '孤寂要塞',
    nameEn: 'Lone Fortress',
    dlc: 'Creeping Winter',
    aliases: ['lonelyfortress'],
  },
  {
    id: 'LostSettlement',
    nameZh: '失落居所',
    nameEn: 'Lost Settlement',
    dlc: 'Creeping Winter',
    isSecret: true,
  },

  // Howling Peaks
  {
    id: 'WindsweptPeaks',
    nameZh: '迎风之巅',
    nameEn: 'Windswept Peaks',
    dlc: 'Howling Peaks',
  },
  {
    id: 'GauntletofGales',
    nameZh: '疾风试炼',
    nameEn: 'Gauntlet of Gales',
    dlc: 'Base',
    aliases: ['GauntletOfGales', 'gauntletgales'],
  },
  {
    id: 'GaleSanctum',
    nameZh: '烈风圣地',
    nameEn: 'Gale Sanctum',
    dlc: 'Howling Peaks',
  },
  {
    id: 'EndlessRampart',
    nameZh: '巍峨壁垒',
    nameEn: 'Colossal Rampart',
    dlc: 'Howling Peaks',
    isSecret: true,
    aliases: ['ColossalRampart'],
  },

  // Hidden Depths
  {
    id: 'CoralRise',
    nameZh: '群珊之地',
    nameEn: 'Coral Rise',
    dlc: 'Hidden Depths',
  },
  {
    id: 'AbyssalMonument',
    nameZh: '深渊神殿',
    nameEn: 'Abyssal Monument',
    dlc: 'Hidden Depths',
  },
  {
    id: 'RadiantRavine',
    nameZh: '璀璨沟谷',
    nameEn: 'Radiant Ravine',
    dlc: 'Hidden Depths',
    isSecret: true,
  },

  // Flames of the Nether
  {
    id: 'NetherWastes',
    nameZh: '下界荒原',
    nameEn: 'Nether Wastes',
    dlc: 'Flames of the Nether',
  },
  {
    id: 'WarpedForest',
    nameZh: '诡异森林',
    nameEn: 'Warped Forest',
    dlc: 'Flames of the Nether',
  },
  {
    id: 'CrimsonForest',
    nameZh: '绯红森林',
    nameEn: 'Crimson Forest',
    dlc: 'Flames of the Nether',
    isSecret: true,
  },
  {
    id: 'SoulsandValley',
    nameZh: '灵魂沙峡谷',
    nameEn: 'Soul Sand Valley',
    dlc: 'Flames of the Nether',
    isSecret: true,
    aliases: ['SoulSandValley'],
  },
  {
    id: 'BasaltDeltas',
    nameZh: '玄武岩三角洲',
    nameEn: 'Basalt Deltas',
    dlc: 'Flames of the Nether',
  },
  {
    id: 'NetherFortress',
    nameZh: '下界要塞',
    nameEn: 'Nether Fortress',
    dlc: 'Flames of the Nether',
    isSecret: true,
  },

  // Echoing Void
  {
    id: 'TheStronghold',
    nameZh: '要塞',
    nameEn: 'The Stronghold',
    dlc: 'Echoing Void',
    aliases: ['Stronghold'],
  },
  {
    id: 'EnderWilds',
    nameZh: '末地荒野',
    nameEn: 'End Wilds',
    dlc: 'Echoing Void',
    aliases: ['EndWilds'],
  },
  {
    id: 'EndCitadel',
    nameZh: '破碎城堡',
    nameEn: 'Broken Citadel',
    dlc: 'Echoing Void',
    aliases: ['BlightedCitadel', 'BrokenCitadel'],
  },

  // Camp & Endgame Modes
  {
    id: 'thetower',
    nameZh: '高塔',
    nameEn: 'The Tower',
    dlc: 'Tower',
    aliases: ['TheTower', 'Tower'],
  },
  {
    id: 'netherhypermission',
    nameZh: '远古狩猎',
    nameEn: 'Ancient Hunt',
    dlc: 'Ancient Hunt',
    aliases: ['AncientHunt'],
  },
  {
    id: 'hm_woodlandmansion',
    nameZh: '林地府邸（远古狩猎）',
    nameEn: 'Woodland Mansion',
    dlc: 'Ancient Hunt',
  },
  {
    id: 'hm_woodlandprison',
    nameZh: '林地监狱（远古狩猎）',
    nameEn: 'Woodland Prison',
    dlc: 'Ancient Hunt',
  },
  {
    id: 'hm_spidercave',
    nameZh: '蜘蛛洞穴（远古狩猎）',
    nameEn: 'Spider Cave',
    dlc: 'Ancient Hunt',
  },

  // Unused / Removed internal level IDs
  {
    id: 'AndesiteHills',
    nameZh: '安山岩丘陵（未实装）',
    nameEn: 'Andesite Hills',
    dlc: 'Unused',
    unobtainable: true,
  },
  {
    id: 'SlimySewers',
    nameZh: '粘液下水道（未实装）',
    nameEn: 'Slimy Sewers',
    dlc: 'Unused',
    unobtainable: true,
  },
  {
    id: 'NetherwartForest',
    nameZh: '下界疣森林（未实装）',
    nameEn: 'Netherwart Forest',
    dlc: 'Unused',
    unobtainable: true,
  },
  {
    id: 'ScorchedCrags',
    nameZh: '焦灼峭壁（未实装）',
    nameEn: 'Scorched Crags',
    dlc: 'Unused',
    unobtainable: true,
  },
  {
    id: 'Sub_Endcity',
    nameZh: '末地城（已移除）',
    nameEn: 'Sub Endcity',
    dlc: 'Unused',
    unobtainable: true,
  },
];
