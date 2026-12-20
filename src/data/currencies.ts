import type { CatalogCurrency, ItemRarity, RarityInfo } from './types';

/**
 * Currencies used in Minecraft Dungeons 1 save files.
 * Exact internal names will also be cross-checked against real save files.
 */
export const CURRENCIES: CatalogCurrency[] = [
  {
    id: 'Emerald',
    nameZh: '绿宝石',
    nameEn: 'Emerald',
    descZh: '基础交易货币，用于营地商人购买装备与补给',
    color: '#2ec27e',
    aliases: ['Emeralds'],
  },
  {
    id: 'Gold',
    nameZh: '黄金',
    nameEn: 'Gold',
    descZh: '猪灵商人货币，用于购买镀金装备与重铸附魔',
    color: '#e5a50a',
    aliases: ['Golds'],
  },
  {
    id: 'EyeOfEnder',
    nameZh: '末影之眼',
    nameEn: 'Eye of Ender',
    descZh: '虚空回响任务道具，用于激活要塞中的末地传送门',
    color: '#38b2ac',
    aliases: ['EyesOfEnder', 'EnderEye'],
  },
  {
    id: 'DiamondDust',
    nameZh: '钻石粉',
    nameEn: 'Diamond Dust',
    descZh: '未实装的废弃货币（原计划用于升级装备战力）',
    color: '#6ec5e9',
    aliases: ['Diamond_Dust'],
  },
];

export const RARITIES: RarityInfo[] = [
  {
    id: 'Common',
    nameZh: '普通',
    nameEn: 'Common',
    color: '#9aa5b1',
  },
  {
    id: 'Rare',
    nameZh: '稀有',
    nameEn: 'Rare',
    color: '#38b2ac',
  },
  {
    id: 'Unique',
    nameZh: '独特',
    nameEn: 'Unique',
    color: '#d97736',
  },
];

export const RARITY_MAP: Record<ItemRarity, RarityInfo> = {
  Common: RARITIES[0],
  Rare: RARITIES[1],
  Unique: RARITIES[2],
};

export const DLC_LABELS_ZH: Record<string, string> = {
  Base: '本体',
  'Jungle Awakens': '觉醒丛林',
  'Creeping Winter': '悚伏寒冬',
  'Howling Peaks': '嚎风山巅',
  'Flames of the Nether': '下界之焰',
  'Hidden Depths': '隐秘深渊',
  'Echoing Void': '虚空回响',
  'Ancient Hunt': '远古狩猎',
  Tower: '高塔',
  Event: '限时活动',
  Unused: '未实装',
};
