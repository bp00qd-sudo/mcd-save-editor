import type { CatalogItem } from './types';

/**
 * Comprehensive Minecraft Dungeons 1 (我的世界：地下城) item catalog.
 * Internal IDs are verified against Minecraft Wiki (Data values / Level ID)
 * and Dungeon Collector file names.
 */

export const MELEE_ITEMS: CatalogItem[] = [
  // Anchor (Hidden Depths)
  { id: 'Anchor', nameZh: '船锚', nameEn: 'Anchor', category: 'melee', rarity: 'Common', dlc: 'Hidden Depths' },
  { id: 'Anchor_Unique1', nameZh: '覆藤船锚', nameEn: 'Encrusted Anchor', category: 'melee', rarity: 'Unique', dlc: 'Hidden Depths', baseItem: 'Anchor', unique: true },

  // Axe
  { id: 'Axe', nameZh: '斧', nameEn: 'Axe', category: 'melee', rarity: 'Common' },
  { id: 'Axe_Unique1', nameZh: '烙火', nameEn: 'Firebrand', category: 'melee', rarity: 'Unique', baseItem: 'Axe', unique: true },
  { id: 'Axe_Unique2', nameZh: '高地之斧', nameEn: 'Highland Axe', category: 'melee', rarity: 'Unique', baseItem: 'Axe', unique: true },

  // Backstabber (Echoing Void)
  { id: 'Backstabber', nameZh: '背刺利刃', nameEn: 'Backstabber', category: 'melee', rarity: 'Common', dlc: 'Echoing Void' },
  { id: 'Backstabber_Unique1', nameZh: '迅捷刺刃', nameEn: 'Swift Striker', category: 'melee', rarity: 'Unique', dlc: 'Echoing Void', baseItem: 'Backstabber', unique: true },

  // Battlestaff
  { id: 'Battlestaff', nameZh: '战斗之杖', nameEn: 'Battlestaff', category: 'melee', rarity: 'Common' },
  { id: 'Battlestaff_Unique1', nameZh: '生长之杖', nameEn: 'Growing Staff', category: 'melee', rarity: 'Unique', baseItem: 'Battlestaff', unique: true },
  { id: 'Battlestaff_Unique2', nameZh: '恐怖之杖', nameEn: 'Battlestaff of Terror', category: 'melee', rarity: 'Unique', baseItem: 'Battlestaff', unique: true },

  // Boneclub (Flames of the Nether)
  { id: 'Boneclub', nameZh: '大骨棍', nameEn: 'Boneclub', category: 'melee', rarity: 'Common', dlc: 'Flames of the Nether' },
  { id: 'Boneclub_Unique1', nameZh: '大骨棒', nameEn: 'Bone Cudgel', category: 'melee', rarity: 'Unique', dlc: 'Flames of the Nether', baseItem: 'Boneclub', unique: true },

  // Broken Sawblade (Flames of the Nether)
  { id: 'Chainsword', nameZh: '破损锯剑', nameEn: 'Broken Sawblade', category: 'melee', rarity: 'Common', dlc: 'Flames of the Nether', aliases: ['BrokenSawblade'] },
  { id: 'Chainsword_Unique1', nameZh: '机械锯剑', nameEn: 'Mechanized Sawblade', category: 'melee', rarity: 'Unique', dlc: 'Flames of the Nether', baseItem: 'Chainsword', unique: true, aliases: ['MechanizedSawblade'] },

  // Claymore
  { id: 'Claymore', nameZh: '阔剑', nameEn: 'Claymore', category: 'melee', rarity: 'Common' },
  { id: 'Claymore_Unique1', nameZh: '窃心者', nameEn: 'Heartstealer', category: 'melee', rarity: 'Unique', baseItem: 'Claymore', unique: true },
  { id: 'Claymore_Unique2', nameZh: '大剑', nameEn: 'Broadsword', category: 'melee', rarity: 'Unique', baseItem: 'Claymore', unique: true },
  { id: 'Claymore_Unique3', nameZh: '斧阔剑', nameEn: 'Great Axeblade', category: 'melee', rarity: 'Unique', baseItem: 'Claymore', unique: true },
  { id: 'Claymore_Winter1', nameZh: '冰霜杀手', nameEn: 'Frost Slayer', category: 'melee', rarity: 'Unique', baseItem: 'Claymore', unique: true, event: 'Chills & Thrills' },

  // Coral Blade (Hidden Depths)
  { id: 'CoralBlade', nameZh: '珊瑚之刃', nameEn: 'Coral Blade', category: 'melee', rarity: 'Common', dlc: 'Hidden Depths', aliases: ['CoralBladeSword'] },
  { id: 'CoralBlade_Unique1', nameZh: '海绵刺刃', nameEn: 'Sponge Striker', category: 'melee', rarity: 'Unique', dlc: 'Hidden Depths', baseItem: 'CoralBlade', unique: true },

  // Cutlass
  { id: 'Cutlass', nameZh: '弯刀', nameEn: 'Cutlass', category: 'melee', rarity: 'Common' },
  { id: 'Cutlass_Unique1', nameZh: '无名之刃', nameEn: 'Nameless Blade', category: 'melee', rarity: 'Unique', baseItem: 'Cutlass', unique: true },
  { id: 'Cutlass_Unique2', nameZh: '舞者之剑', nameEn: "Dancer's Sword", category: 'melee', rarity: 'Unique', baseItem: 'Cutlass', unique: true },
  { id: 'Cutlass_Year1', nameZh: '烟花棒', nameEn: 'Sparkler', category: 'melee', rarity: 'Unique', baseItem: 'Cutlass', unique: true, event: 'Anniversary' },

  // Daggers
  { id: 'Daggers', nameZh: '双持匕首', nameEn: 'Daggers', category: 'melee', rarity: 'Common' },
  { id: 'Daggers_Unique1', nameZh: '寒霜獠牙', nameEn: 'Fangs of Frost', category: 'melee', rarity: 'Unique', baseItem: 'Daggers', unique: true },
  { id: 'Daggers_Unique2', nameZh: '月之匕首', nameEn: 'Moon Daggers', category: 'melee', rarity: 'Unique', baseItem: 'Daggers', unique: true, soul: true },
  { id: 'Daggers_Unique3', nameZh: '纯正匕首', nameEn: 'Sheer Daggers', category: 'melee', rarity: 'Unique', baseItem: 'Daggers', unique: true },

  // Double Axe
  { id: 'DoubleAxe', nameZh: '双刃斧', nameEn: 'Double Axe', category: 'melee', rarity: 'Common' },
  { id: 'DoubleAxe_Unique1', nameZh: '旋风斧', nameEn: 'Whirlwind', category: 'melee', rarity: 'Unique', baseItem: 'DoubleAxe', unique: true },
  { id: 'DoubleAxe_Unique2', nameZh: '诅咒之斧', nameEn: 'Cursed Axe', category: 'melee', rarity: 'Unique', baseItem: 'DoubleAxe', unique: true },

  // Gauntlets
  { id: 'Gauntlets', nameZh: '护手', nameEn: 'Gauntlets', category: 'melee', rarity: 'Common' },
  { id: 'Gauntlets_Unique1', nameZh: '灵魂拳套', nameEn: 'Soul Fists', category: 'melee', rarity: 'Unique', baseItem: 'Gauntlets', unique: true, soul: true },
  { id: 'Gauntlets_Unique2', nameZh: '撕裂者', nameEn: 'Maulers', category: 'melee', rarity: 'Unique', baseItem: 'Gauntlets', unique: true },
  { id: 'Gauntlets_Unique3', nameZh: '战士之缚', nameEn: "Fighter's Bindings", category: 'melee', rarity: 'Unique', baseItem: 'Gauntlets', unique: true },

  // Glaive
  { id: 'Glaive', nameZh: '长柄刀', nameEn: 'Glaive', category: 'melee', rarity: 'Common' },
  { id: 'Glaive_Unique1', nameZh: '弑墓者', nameEn: 'Grave Bane', category: 'melee', rarity: 'Unique', baseItem: 'Glaive', unique: true },
  { id: 'Glaive_Unique2', nameZh: '剧毒长刀', nameEn: 'Venom Glaive', category: 'melee', rarity: 'Unique', baseItem: 'Glaive', unique: true },
  { id: 'Glaive_Spooky2', nameZh: '咯笑扫帚', nameEn: 'Cackling Broom', category: 'melee', rarity: 'Unique', baseItem: 'Glaive', unique: true, event: 'Spookier Fall' },

  // Great Hammer
  { id: 'Hammer', nameZh: '大锤', nameEn: 'Great Hammer', category: 'melee', rarity: 'Common', aliases: ['GreatHammer'] },
  { id: 'Hammer_Unique1', nameZh: '雷霆之锤', nameEn: 'Stormlander', category: 'melee', rarity: 'Unique', baseItem: 'Hammer', unique: true },
  { id: 'Hammer_Unique2', nameZh: '引力之锤', nameEn: 'Hammer of Gravity', category: 'melee', rarity: 'Unique', baseItem: 'Hammer', unique: true },
  { id: 'SkeletonHammer', nameZh: '头骨锤', nameEn: 'Bonehead Hammer', category: 'melee', rarity: 'Unique', baseItem: 'Hammer', unique: true, event: 'Spooky Fall 2022', aliases: ['Hammer_Spooky2'] },

  // Katana
  { id: 'Katana', nameZh: '武士刀', nameEn: 'Katana', category: 'melee', rarity: 'Common' },
  { id: 'Katana_Unique1', nameZh: '大师的武士刀', nameEn: "Master's Katana", category: 'melee', rarity: 'Unique', baseItem: 'Katana', unique: true },
  { id: 'Katana_Unique2', nameZh: '暗黑武士刀', nameEn: 'Dark Katana', category: 'melee', rarity: 'Unique', baseItem: 'Katana', unique: true },

  // Mace
  { id: 'Mace', nameZh: '锤子', nameEn: 'Mace', category: 'melee', rarity: 'Common' },
  { id: 'Mace_Unique1', nameZh: '日之恩惠', nameEn: "Sun's Grace", category: 'melee', rarity: 'Unique', baseItem: 'Mace', unique: true },
  { id: 'Mace_Unique2', nameZh: '链锤', nameEn: 'Flail', category: 'melee', rarity: 'Unique', baseItem: 'Mace', unique: true },

  // Obsidian Claymore (Echoing Void)
  { id: 'ObsidianClaymore', nameZh: '黑曜石阔剑', nameEn: 'Obsidian Claymore', category: 'melee', rarity: 'Common', dlc: 'Echoing Void', aliases: ['Obsidian Claymore'] },
  { id: 'ObsidianClaymore_Unique1', nameZh: '无星之夜', nameEn: 'The Starless Night', category: 'melee', rarity: 'Unique', dlc: 'Echoing Void', baseItem: 'ObsidianClaymore', unique: true },

  // Pickaxe
  { id: 'Pickaxe_Steel', nameZh: '镐', nameEn: 'Pickaxe', category: 'melee', rarity: 'Common', aliases: ['Pickaxe'] },
  { id: 'Pickaxe_Unique1_Steel', nameZh: '钻石镐', nameEn: 'Diamond Pickaxe', category: 'melee', rarity: 'Unique', baseItem: 'Pickaxe_Steel', unique: true, aliases: ['Pickaxe_Unique1'] },

  // Rapier (Daily Trial)
  { id: 'Rapier', nameZh: '西洋剑', nameEn: 'Rapier', category: 'melee', rarity: 'Common' },
  { id: 'Rapier_Unique1', nameZh: '蜂之螫针', nameEn: 'Bee Stinger', category: 'melee', rarity: 'Unique', baseItem: 'Rapier', unique: true },
  { id: 'Rapier_Unique2', nameZh: '霜冻花剑', nameEn: 'Freezing Foil', category: 'melee', rarity: 'Unique', baseItem: 'Rapier', unique: true },

  // Sickles
  { id: 'Sickles', nameZh: '镰刀', nameEn: 'Sickles', category: 'melee', rarity: 'Common' },
  { id: 'Sickles_Unique1', nameZh: '梦魇之噬', nameEn: "Nightmare's Bite", category: 'melee', rarity: 'Unique', baseItem: 'Sickles', unique: true },
  { id: 'Sickles_Unique2', nameZh: '笑到最后', nameEn: 'The Last Laugh', category: 'melee', rarity: 'Unique', baseItem: 'Sickles', unique: true },

  // Soul Knife
  { id: 'SoulKnife', nameZh: '灵魂之刃', nameEn: 'Soul Knife', category: 'melee', rarity: 'Common', soul: true },
  { id: 'SoulKnife_Unique1', nameZh: '求真者', nameEn: 'Truthseeker', category: 'melee', rarity: 'Unique', baseItem: 'SoulKnife', unique: true, soul: true },
  { id: 'SoulKnife_Unique2', nameZh: '永恒之刃', nameEn: 'Eternal Knife', category: 'melee', rarity: 'Unique', baseItem: 'SoulKnife', unique: true, soul: true },

  // Soul Scythe
  { id: 'SoulScythe', nameZh: '灵魂长镰', nameEn: 'Soul Scythe', category: 'melee', rarity: 'Common', soul: true },
  { id: 'SoulScythe_Unique1', nameZh: '狱卒之镰', nameEn: "Jailor's Scythe", category: 'melee', rarity: 'Unique', baseItem: 'SoulScythe', unique: true, soul: true },
  { id: 'SoulScythe_Unique2', nameZh: '冰霜长镰', nameEn: 'Frost Scythe', category: 'melee', rarity: 'Unique', baseItem: 'SoulScythe', unique: true, soul: true },
  { id: 'SoulScythe_Spooky2', nameZh: '骷髅长镰', nameEn: 'Skull Scythe', category: 'melee', rarity: 'Unique', baseItem: 'SoulScythe', unique: true, soul: true, event: 'Spookier Fall' },

  // Spear
  { id: 'Spear', nameZh: '长矛', nameEn: 'Spear', category: 'melee', rarity: 'Common' },
  { id: 'Spear_Unique1', nameZh: '呢喃矛', nameEn: 'Whispering Spear', category: 'melee', rarity: 'Unique', baseItem: 'Spear', unique: true },
  { id: 'Spear_Unique2', nameZh: '幸运长矛', nameEn: 'Fortune Spear', category: 'melee', rarity: 'Unique', baseItem: 'Spear', unique: true },
  { id: 'Spear_Spooky2', nameZh: '脊寒矛', nameEn: 'Spine-Chill Spear', category: 'melee', rarity: 'Unique', baseItem: 'Spear', unique: true, event: 'Spooky Fall 2022' },

  // Sword
  { id: 'Sword_Steel', nameZh: '剑', nameEn: 'Sword', category: 'melee', rarity: 'Common', aliases: ['Sword'] },
  { id: 'Sword_Unique1', nameZh: '钻石剑', nameEn: 'Diamond Sword', category: 'melee', rarity: 'Unique', baseItem: 'Sword_Steel', unique: true },
  { id: 'Sword_Unique2', nameZh: '鹰身大剑', nameEn: 'Hawkbrand', category: 'melee', rarity: 'Unique', baseItem: 'Sword_Steel', unique: true },
  { id: 'Sword_Spooky1', nameZh: '邪恶之剑', nameEn: 'Sinister Sword', category: 'melee', rarity: 'Unique', baseItem: 'Sword_Steel', unique: true, event: 'Spooky Fall' },

  // Tempest Knife (Howling Peaks)
  { id: 'TempestKnife', nameZh: '暴风之刃', nameEn: 'Tempest Knife', category: 'melee', rarity: 'Common', dlc: 'Howling Peaks' },
  { id: 'TempestKnife_Unique1', nameZh: '坚挺暴风刃', nameEn: 'Resolute Tempest Knife', category: 'melee', rarity: 'Unique', dlc: 'Howling Peaks', baseItem: 'TempestKnife', unique: true },
  { id: 'TempestKnife_Unique2', nameZh: '霜风之刃', nameEn: 'Chill Gale Knife', category: 'melee', rarity: 'Unique', dlc: 'Howling Peaks', baseItem: 'TempestKnife', unique: true },

  // Void Touched Blades (Echoing Void)
  { id: 'VoidTouchedBlades', nameZh: '虚空之蚀', nameEn: 'Void Touched Blades', category: 'melee', rarity: 'Common', dlc: 'Echoing Void' },
  { id: 'VoidTouchedBlades_Unique1', nameZh: '始与末', nameEn: 'The Beginning and The End', category: 'melee', rarity: 'Unique', dlc: 'Echoing Void', baseItem: 'VoidTouchedBlades', unique: true },

  // Whip (Jungle Awakens)
  { id: 'Whip', nameZh: '鞭子', nameEn: 'Whip', category: 'melee', rarity: 'Common', dlc: 'Jungle Awakens' },
  { id: 'Whip_Unique1', nameZh: '藤蔓长鞭', nameEn: 'Vine Whip', category: 'melee', rarity: 'Unique', dlc: 'Jungle Awakens', baseItem: 'Whip', unique: true },

  // Unobtainable / Mob-only melee items
  { id: 'GoldenAxe', nameZh: '金斧（生物专用）', nameEn: 'Golden Axe', category: 'melee', rarity: 'Common', dlc: 'Flames of the Nether', unobtainable: true },
  { id: 'GoldenSword', nameZh: '金剑（生物专用）', nameEn: 'Golden Sword', category: 'melee', rarity: 'Common', dlc: 'Flames of the Nether', unobtainable: true },
  { id: 'StoneSword', nameZh: '石剑（生物专用）', nameEn: 'Stone Sword', category: 'melee', rarity: 'Common', dlc: 'Flames of the Nether', unobtainable: true },
  { id: 'Ladle', nameZh: '长柄勺（未实装）', nameEn: 'Ladle', category: 'melee', rarity: 'Common', unobtainable: true },
  { id: 'MountaineerAxe', nameZh: '登山者之斧（生物专用）', nameEn: 'Mountaineer Pick', category: 'melee', rarity: 'Common', dlc: 'Howling Peaks', unobtainable: true },
  { id: 'TheMonkeyMotivator', nameZh: '招猴灵镐（未实装）', nameEn: 'The Monkey Motivator', category: 'melee', rarity: 'Unique', dlc: 'Jungle Awakens', unique: true, unobtainable: true },
];

export const RANGED_ITEMS: CatalogItem[] = [
  // =========================================================================
  // Bows
  // =========================================================================
  { id: 'Bow', nameZh: '弓', nameEn: 'Bow', category: 'ranged', rarity: 'Common' },
  { id: 'Bow_Unique1', nameZh: '骨弓', nameEn: 'Bonebow', category: 'ranged', rarity: 'Unique', baseItem: 'Bow', unique: true },
  { id: 'Bow_Unique2', nameZh: '双子弓', nameEn: 'Twin Bow', category: 'ranged', rarity: 'Unique', baseItem: 'Bow', unique: true },
  { id: 'Bow_Spooky1', nameZh: '鬼魅弓', nameEn: 'Haunted Bow', category: 'ranged', rarity: 'Unique', baseItem: 'Bow', unique: true, event: 'Spooky Fall' },

  // Bubble Bow (Hidden Depths)
  { id: 'BubbleBow', nameZh: '气泡弓', nameEn: 'Bubble Bow', category: 'ranged', rarity: 'Common', dlc: 'Hidden Depths' },
  { id: 'BubbleBow_Unique1', nameZh: '气泡爆裂弓', nameEn: 'Bubble Burster', category: 'ranged', rarity: 'Unique', dlc: 'Hidden Depths', baseItem: 'BubbleBow', unique: true },
  { id: 'BubbleBow_Spooky2', nameZh: '黏液弓', nameEn: 'Gloopy Bow', category: 'ranged', rarity: 'Unique', baseItem: 'BubbleBow', unique: true, event: 'Spooky Fall 2022' },

  // Hunting Bow
  { id: 'HuntingBow', nameZh: '猎手弓', nameEn: 'Hunting Bow', category: 'ranged', rarity: 'Common' },
  { id: 'HuntingBow_Unique1', nameZh: '猎人之誓', nameEn: "Hunter's Promise", category: 'ranged', rarity: 'Unique', baseItem: 'HuntingBow', unique: true },
  { id: 'HuntingBow_Unique2', nameZh: '主宰之弓', nameEn: "Master's Bow", category: 'ranged', rarity: 'Unique', baseItem: 'HuntingBow', unique: true },
  { id: 'HuntingBow_Unique3', nameZh: '古代弓', nameEn: 'Ancient Bow', category: 'ranged', rarity: 'Unique', baseItem: 'HuntingBow', unique: true },

  // Longbow
  { id: 'Longbow', nameZh: '长弓', nameEn: 'Longbow', category: 'ranged', rarity: 'Common' },
  { id: 'Longbow_Unique1', nameZh: '守卫者之弓', nameEn: 'Guardian Bow', category: 'ranged', rarity: 'Unique', baseItem: 'Longbow', unique: true },
  { id: 'Longbow_Unique2', nameZh: '红蛇', nameEn: 'Red Snake', category: 'ranged', rarity: 'Unique', baseItem: 'Longbow', unique: true },

  // Power Bow
  { id: 'PowerBow', nameZh: '能量之弓', nameEn: 'Power Bow', category: 'ranged', rarity: 'Common' },
  { id: 'PowerBow_Unique1', nameZh: '精英力量弓', nameEn: 'Elite Power Bow', category: 'ranged', rarity: 'Unique', baseItem: 'PowerBow', unique: true },
  { id: 'PowerBow_Unique2', nameZh: '刀翅蜂鸟', nameEn: 'Sabrewing', category: 'ranged', rarity: 'Unique', baseItem: 'PowerBow', unique: true },
  { id: 'PowerBow_Spooky2', nameZh: '幻翼弓', nameEn: 'Phantom Bow', category: 'ranged', rarity: 'Unique', baseItem: 'PowerBow', unique: true, event: 'Spookier Fall' },

  // Shortbow
  { id: 'Shortbow', nameZh: '短弓', nameEn: 'Shortbow', category: 'ranged', rarity: 'Common' },
  { id: 'Shortbow_Unique1', nameZh: '紫色风暴', nameEn: 'Purple Storm', category: 'ranged', rarity: 'Unique', baseItem: 'Shortbow', unique: true },
  { id: 'Shortbow_Unique2', nameZh: '机械短弓', nameEn: 'Mechanical Shortbow', category: 'ranged', rarity: 'Unique', baseItem: 'Shortbow', unique: true },
  { id: 'Shortbow_Unique3', nameZh: '迷情咒弓', nameEn: 'Love Spell Bow', category: 'ranged', rarity: 'Unique', baseItem: 'Shortbow', unique: true },

  // Snow Bow (Creeping Winter)
  { id: 'SlowBow', nameZh: '冰雪之弓', nameEn: 'Snow Bow', category: 'ranged', rarity: 'Common', dlc: 'Creeping Winter', aliases: ['SnowBow'] },
  { id: 'SlowBow_Unique1', nameZh: '凛冬之触', nameEn: "Winter's Touch", category: 'ranged', rarity: 'Unique', dlc: 'Creeping Winter', baseItem: 'SlowBow', unique: true },
  { id: 'SlowBow_Spooky2', nameZh: '蛛网弓', nameEn: 'Webbed Bow', category: 'ranged', rarity: 'Unique', baseItem: 'SlowBow', unique: true, event: 'Spookier Fall' },

  // Soul Bow
  { id: 'SoulBow', nameZh: '灵魂之弓', nameEn: 'Soul Bow', category: 'ranged', rarity: 'Common', soul: true },
  { id: 'SoulBow_Unique1', nameZh: '光灵弓', nameEn: 'Nocturnal Bow', category: 'ranged', rarity: 'Unique', baseItem: 'SoulBow', unique: true, soul: true },
  { id: 'SoulBow_Unique2', nameZh: '亡魂之弓', nameEn: 'Bow of Lost Souls', category: 'ranged', rarity: 'Unique', baseItem: 'SoulBow', unique: true, soul: true },
  { id: 'SoulBow_Winter1', nameZh: '寒颤弓', nameEn: 'Shivering Bow', category: 'ranged', rarity: 'Unique', baseItem: 'SoulBow', unique: true, soul: true, event: 'Chills & Thrills' },

  // Trickbow
  { id: 'TrickBow', nameZh: '捣蛋弓', nameEn: 'Trickbow', category: 'ranged', rarity: 'Common' },
  { id: 'Trickbow_Unique1', nameZh: '翠绿之殇', nameEn: 'The Green Menace', category: 'ranged', rarity: 'Unique', baseItem: 'TrickBow', unique: true },
  { id: 'Trickbow_Unique2', nameZh: '粉红恶棍', nameEn: 'The Pink Scoundrel', category: 'ranged', rarity: 'Unique', baseItem: 'TrickBow', unique: true },
  { id: 'TrickBow_Year1', nameZh: '甜蜜疾箭', nameEn: 'Sugar Rush', category: 'ranged', rarity: 'Unique', baseItem: 'TrickBow', unique: true, event: 'Anniversary' },

  // Twisting Vine Bow (Flames of the Nether)
  { id: 'TwistingVineBow', nameZh: '缠怨藤蔓弓', nameEn: 'Twisting Vine Bow', category: 'ranged', rarity: 'Common', dlc: 'Flames of the Nether' },
  { id: 'TwistingVineBow_Unique1', nameZh: '垂泪藤蔓弓', nameEn: 'Weeping Vine Bow', category: 'ranged', rarity: 'Unique', dlc: 'Flames of the Nether', baseItem: 'TwistingVineBow', unique: true, aliases: ['TwistingVineBow_UNique1'] },

  // Void Bow (Echoing Void)
  { id: 'VoidBow', nameZh: '虚空之弓', nameEn: 'Void Bow', category: 'ranged', rarity: 'Common', dlc: 'Echoing Void' },
  { id: 'VoidBow_Unique1', nameZh: '虚空召唤', nameEn: 'Call of the Void', category: 'ranged', rarity: 'Unique', dlc: 'Echoing Void', baseItem: 'VoidBow', unique: true, aliases: ['Void_Bow_Unique1'] },

  // Wind Bow (Howling Peaks)
  { id: 'WindBow', nameZh: '狂风之弓', nameEn: 'Wind Bow', category: 'ranged', rarity: 'Common', dlc: 'Howling Peaks' },
  { id: 'WindBow_Unique1', nameZh: '空谷回声', nameEn: 'Echo of the Valley', category: 'ranged', rarity: 'Unique', dlc: 'Howling Peaks', baseItem: 'WindBow', unique: true },
  { id: 'WindBow_Unique2', nameZh: '爆裂风弓', nameEn: 'Burst Gale Bow', category: 'ranged', rarity: 'Unique', dlc: 'Howling Peaks', baseItem: 'WindBow', unique: true },

  // =========================================================================
  // Crossbows
  // =========================================================================
  // Burst Crossbow (Daily Trial)
  { id: 'BurstCrossbow', nameZh: '爆裂弩', nameEn: 'Burst Crossbow', category: 'ranged', rarity: 'Common' },
  { id: 'BurstCrossbow_Unique1', nameZh: '猎魂弩', nameEn: 'Soul Hunter Crossbow', category: 'ranged', rarity: 'Unique', baseItem: 'BurstCrossbow', unique: true, soul: true },
  { id: 'BurstCrossbow_Unique2', nameZh: '腐化弩', nameEn: 'Corrupted Crossbow', category: 'ranged', rarity: 'Unique', baseItem: 'BurstCrossbow', unique: true },

  // Cog Crossbow (Flames of the Nether)
  { id: 'CogCrossbow', nameZh: '齿轮弩', nameEn: 'Cog Crossbow', category: 'ranged', rarity: 'Common', dlc: 'Flames of the Nether' },
  { id: 'CogCrossbow_Unique1', nameZh: '猪灵之傲', nameEn: 'Pride of the Piglins', category: 'ranged', rarity: 'Unique', dlc: 'Flames of the Nether', baseItem: 'CogCrossbow', unique: true },

  // Crossbow
  { id: 'Crossbow', nameZh: '弩', nameEn: 'Crossbow', category: 'ranged', rarity: 'Common' },
  { id: 'Crossbow_Unique1', nameZh: '穿刺者', nameEn: 'The Slicer', category: 'ranged', rarity: 'Unique', baseItem: 'Crossbow', unique: true },
  { id: 'Crossbow_Unique2', nameZh: '蔚蓝探索者', nameEn: 'Azure Seeker', category: 'ranged', rarity: 'Unique', baseItem: 'Crossbow', unique: true },

  // Dual Crossbows
  { id: 'DualCrossbows', nameZh: '双持弩', nameEn: 'Dual Crossbows', category: 'ranged', rarity: 'Common' },
  { id: 'DualCrossbows_Unique1', nameZh: '祛魔弩', nameEn: 'Spellbound Crossbows', category: 'ranged', rarity: 'Unique', baseItem: 'DualCrossbows', unique: true },
  { id: 'DualCrossbows_Unique2', nameZh: '幼体弩', nameEn: 'Baby Crossbows', category: 'ranged', rarity: 'Unique', baseItem: 'DualCrossbows', unique: true },

  // Exploding Crossbow
  { id: 'ExplodingCrossbow', nameZh: '爆炸弩', nameEn: 'Exploding Crossbow', category: 'ranged', rarity: 'Common' },
  { id: 'ExplodingCrossbow_Unique1', nameZh: '聚爆弩', nameEn: 'Imploding Crossbow', category: 'ranged', rarity: 'Unique', baseItem: 'ExplodingCrossbow', unique: true },
  { id: 'ExplodingCrossbow_Unique2', nameZh: '火弩箭', nameEn: 'Firebolt Thrower', category: 'ranged', rarity: 'Unique', baseItem: 'ExplodingCrossbow', unique: true },

  // Harpoon Crossbow (Hidden Depths)
  { id: 'HarpoonCrossbow', nameZh: '渔叉弩', nameEn: 'Harpoon Crossbow', category: 'ranged', rarity: 'Common', dlc: 'Hidden Depths' },
  { id: 'HarpoonCrossbow_Unique1', nameZh: '航海弩', nameEn: 'Nautical Crossbow', category: 'ranged', rarity: 'Unique', dlc: 'Hidden Depths', baseItem: 'HarpoonCrossbow', unique: true },

  // Heavy Crossbow
  { id: 'HeavyCrossbow', nameZh: '重弩', nameEn: 'Heavy Crossbow', category: 'ranged', rarity: 'Common' },
  { id: 'HeavyCrossbow_Unique1', nameZh: '末日弩', nameEn: 'Doom Crossbow', category: 'ranged', rarity: 'Unique', baseItem: 'HeavyCrossbow', unique: true },
  { id: 'HeavyCrossbow_Unique2', nameZh: '杀戮之弩', nameEn: 'Slayer Crossbow', category: 'ranged', rarity: 'Unique', baseItem: 'HeavyCrossbow', unique: true },

  // Rapid Crossbow
  { id: 'RapidCrossbow', nameZh: '迅捷弩', nameEn: 'Rapid Crossbow', category: 'ranged', rarity: 'Common' },
  { id: 'RapidCrossbow_Unique1', nameZh: '蝴蝶弩', nameEn: 'Butterfly Crossbow', category: 'ranged', rarity: 'Unique', baseItem: 'RapidCrossbow', unique: true },
  { id: 'RapidCrossbow_Unique2', nameZh: '自动弩', nameEn: 'Auto Crossbow', category: 'ranged', rarity: 'Unique', baseItem: 'RapidCrossbow', unique: true },

  // Scatter Crossbow
  { id: 'ScatterCrossbow', nameZh: '散射弩', nameEn: 'Scatter Crossbow', category: 'ranged', rarity: 'Common' },
  { id: 'ScatterCrossbow_Unique1', nameZh: '竖琴弩', nameEn: 'Harp Crossbow', category: 'ranged', rarity: 'Unique', baseItem: 'ScatterCrossbow', unique: true },
  { id: 'ScatterCrossbow_Unique2', nameZh: '雷电琴弩', nameEn: 'Lightning Harp Crossbow', category: 'ranged', rarity: 'Unique', baseItem: 'ScatterCrossbow', unique: true },

  // Shadow Crossbow (Echoing Void)
  { id: 'Shadow_Crossbow', nameZh: '暗影弩', nameEn: 'Shadow Crossbow', category: 'ranged', rarity: 'Common', dlc: 'Echoing Void', aliases: ['ShadowCrossbow'] },
  { id: 'Veiled_Crossbow', nameZh: '隐翳弩', nameEn: 'Veiled Crossbow', category: 'ranged', rarity: 'Unique', dlc: 'Echoing Void', baseItem: 'Shadow_Crossbow', unique: true, aliases: ['VeiledCrossbow', 'ShadowCrossbow_Unique1'] },
  { id: 'BatCrossbow', nameZh: '尖啸弩', nameEn: 'Shrieking Crossbow', category: 'ranged', rarity: 'Unique', baseItem: 'Shadow_Crossbow', unique: true, event: 'Spooky Fall 2022', aliases: ['ShriekingCrossbow'] },

  // Soul Crossbow
  { id: 'SoulCrossbow', nameZh: '灵魂弩', nameEn: 'Soul Crossbow', category: 'ranged', rarity: 'Common', soul: true },
  { id: 'SoulCrossbow_Unique1', nameZh: '野性灵魂弩', nameEn: 'Feral Soul Crossbow', category: 'ranged', rarity: 'Unique', baseItem: 'SoulCrossbow', unique: true, soul: true },
  { id: 'SoulCrossbow_Unique2', nameZh: '虚空召唤者', nameEn: 'Voidcaller', category: 'ranged', rarity: 'Unique', baseItem: 'SoulCrossbow', unique: true, soul: true },
];

export const ARMOR_ITEMS: CatalogItem[] = [
  // Battle Robe
  { id: 'BattleRobe', nameZh: '战袍', nameEn: 'Battle Robe', category: 'armor', rarity: 'Common' },
  { id: 'BattleRobe_Unique1', nameZh: '华丽长袍', nameEn: 'Splendid Robe', category: 'armor', rarity: 'Unique', baseItem: 'BattleRobe', unique: true },

  // Beenest Armor (Daily Trial)
  { id: 'BeenestArmor', nameZh: '蜂巢护甲', nameEn: 'Beenest Armor', category: 'armor', rarity: 'Common' },
  { id: 'BeenestArmor_Unique1', nameZh: '蜂箱护甲', nameEn: 'Beehive Armor', category: 'armor', rarity: 'Unique', baseItem: 'BeenestArmor', unique: true },

  // Champion's Armor
  { id: 'ChampionsArmor', nameZh: '冠军之甲', nameEn: "Champion's Armor", category: 'armor', rarity: 'Common' },
  { id: 'ChampionsArmor_Unique1', nameZh: '英雄之甲', nameEn: "Hero's Armor", category: 'armor', rarity: 'Unique', baseItem: 'ChampionsArmor', unique: true },

  // Climbing Gear (Howling Peaks)
  { id: 'ClimbingGear', nameZh: '登山装', nameEn: 'Climbing Gear', category: 'armor', rarity: 'Common', dlc: 'Howling Peaks' },
  { id: 'ClimbingGear_Unique1', nameZh: '坚固登山装', nameEn: 'Rugged Climbing Gear', category: 'armor', rarity: 'Unique', dlc: 'Howling Peaks', baseItem: 'ClimbingGear', unique: true },
  { id: 'ClimbingGear_Unique2', nameZh: '山羊装', nameEn: 'Goat Gear', category: 'armor', rarity: 'Unique', dlc: 'Howling Peaks', baseItem: 'ClimbingGear', unique: true },

  // Dark Armor
  { id: 'DarkArmor', nameZh: '暗黑盔甲', nameEn: 'Dark Armor', category: 'armor', rarity: 'Common', soul: true },
  { id: 'DarkArmor_Unique1', nameZh: '泰坦钢盔', nameEn: "Titan's Shroud", category: 'armor', rarity: 'Unique', baseItem: 'DarkArmor', unique: true, soul: true },

  // Emerald Gear (Howling Peaks)
  { id: 'EmeraldArmor', nameZh: '绿宝石盔甲', nameEn: 'Emerald Gear', category: 'armor', rarity: 'Common', dlc: 'Howling Peaks' },
  { id: 'EmeraldArmor_Unique1', nameZh: '华丽盔甲', nameEn: 'Opulent Armor', category: 'armor', rarity: 'Unique', dlc: 'Howling Peaks', baseItem: 'EmeraldArmor', unique: true },
  { id: 'EmeraldArmor_Unique2', nameZh: '镶金荣光', nameEn: 'Gilded Glory', category: 'armor', rarity: 'Unique', dlc: 'Howling Peaks', baseItem: 'EmeraldArmor', unique: true },

  // Entertainer's Garb (Echoing Void)
  { id: 'BardsGarb', nameZh: '演出服', nameEn: "Entertainer's Garb", category: 'armor', rarity: 'Common', dlc: 'Echoing Void' },
  { id: 'BardsGarb_Unique1', nameZh: '游吟诗人', nameEn: 'The Troubadour', category: 'armor', rarity: 'Unique', dlc: 'Echoing Void', baseItem: 'BardsGarb', unique: true },

  // Evocation Robe
  { id: 'EvocationRobe', nameZh: '唤魔长袍', nameEn: 'Evocation Robe', category: 'armor', rarity: 'Common' },
  { id: 'EvocationRobe_Unique1', nameZh: '灰烬长袍', nameEn: 'Ember Robe', category: 'armor', rarity: 'Unique', baseItem: 'EvocationRobe', unique: true },
  { id: 'EvocationRobe_Unique2', nameZh: '碧绿长袍', nameEn: 'Verdant Robe', category: 'armor', rarity: 'Unique', baseItem: 'EvocationRobe', unique: true, soul: true },

  // Ghostly Armor (Daily Trial)
  { id: 'GhostArmor', nameZh: '幽灵盔甲', nameEn: 'Ghostly Armor', category: 'armor', rarity: 'Common' },
  { id: 'GhostArmor_Unique1', nameZh: '幽灵亲和者', nameEn: 'Ghost Kindler', category: 'armor', rarity: 'Unique', baseItem: 'GhostArmor', unique: true },
  { id: 'GhostArmor_Spooky2', nameZh: '头骨斗篷', nameEn: 'Cloaked Skull', category: 'armor', rarity: 'Unique', baseItem: 'GhostArmor', unique: true, event: 'Spooky Fall 2022' },

  // Grim Armor
  { id: 'GrimArmor', nameZh: '冷酷战甲', nameEn: 'Grim Armor', category: 'armor', rarity: 'Common', soul: true },
  { id: 'GrimArmor_Unique1', nameZh: '凋灵盔甲', nameEn: 'Wither Armor', category: 'armor', rarity: 'Unique', baseItem: 'GrimArmor', unique: true, soul: true },
  { id: 'GrimArmor_Spooky2', nameZh: '惊悚南瓜', nameEn: 'The Spooky Gourdian', category: 'armor', rarity: 'Unique', baseItem: 'GrimArmor', unique: true, soul: true, event: 'Spookier Fall' },

  // Guard's Armor
  { id: 'CowardsArmor', nameZh: '守卫之甲', nameEn: "Guard's Armor", category: 'armor', rarity: 'Common', aliases: ['GuardsArmor'] },
  { id: 'CowardsArmor_Unique1', nameZh: '奇特盔甲（末影盔甲）', nameEn: 'Curious Armor (Ender Armor)', category: 'armor', rarity: 'Unique', baseItem: 'CowardsArmor', unique: true, unobtainable: true, aliases: ['CuriousArmor', 'EnderArmor'] },

  // Hunter's Armor
  { id: 'ArchersStrappings', nameZh: '猎人之甲', nameEn: "Hunter's Armor", category: 'armor', rarity: 'Common' },
  { id: 'ArchersStrappings_Unique1', nameZh: '弓箭手护甲', nameEn: "Archer's Armor", category: 'armor', rarity: 'Unique', baseItem: 'ArchersStrappings', unique: true },

  // Mercenary Armor
  { id: 'MercenaryArmor', nameZh: '雇佣兵盔甲', nameEn: 'Mercenary Armor', category: 'armor', rarity: 'Common' },
  { id: 'MercenaryArmor_Unique1', nameZh: '叛节之甲', nameEn: 'Renegade Armor', category: 'armor', rarity: 'Unique', baseItem: 'MercenaryArmor', unique: true },
  { id: 'MercenaryArmor_Spooky1', nameZh: '饥饿怖鬼', nameEn: 'Hungry Horror', category: 'armor', rarity: 'Unique', baseItem: 'MercenaryArmor', unique: true, event: 'Spooky Fall' },
  { id: 'MercenaryArmor_Spooky2', nameZh: '饕餮怖鬼', nameEn: 'Hungriest Horror', category: 'armor', rarity: 'Unique', baseItem: 'MercenaryArmor', unique: true, event: 'Spooky Fall 2022' },

  // Mystery Armor
  { id: 'MysteryArmor', nameZh: '神秘战甲', nameEn: 'Mystery Armor', category: 'armor', rarity: 'Common' },

  // Ocelot Armor (Jungle Awakens)
  { id: 'OcelotArmor', nameZh: '豹猫护甲', nameEn: 'Ocelot Armor', category: 'armor', rarity: 'Common', dlc: 'Jungle Awakens' },
  { id: 'OcelotArmor_Unique1', nameZh: '暗影行者', nameEn: 'Shadow Walker', category: 'armor', rarity: 'Unique', dlc: 'Jungle Awakens', baseItem: 'OcelotArmor', unique: true },

  // Phantom Armor
  { id: 'PhantomArmor', nameZh: '幻翼护甲', nameEn: 'Phantom Armor', category: 'armor', rarity: 'Common', soul: true },
  { id: 'PhantomArmor_Unique1', nameZh: '冰霜之吻', nameEn: 'Frost Bite', category: 'armor', rarity: 'Unique', baseItem: 'PhantomArmor', unique: true, soul: true },

  // Piglin Armor (Flames of the Nether)
  { id: 'PiglinArmor', nameZh: '猪灵盔甲', nameEn: 'Piglin Armor', category: 'armor', rarity: 'Common', dlc: 'Flames of the Nether' },
  { id: 'PiglinArmor_Unique1', nameZh: '黄金猪灵盔甲', nameEn: 'Golden Piglin Armor', category: 'armor', rarity: 'Unique', dlc: 'Flames of the Nether', baseItem: 'PiglinArmor', unique: true },

  // Plate Armor
  { id: 'FullPlateArmor', nameZh: '板甲', nameEn: 'Plate Armor', category: 'armor', rarity: 'Common' },
  { id: 'FullPlateArmor_Unique1', nameZh: '全金属盔甲', nameEn: 'Full Metal Armor', category: 'armor', rarity: 'Unique', baseItem: 'FullPlateArmor', unique: true },
  { id: 'FullPlateArmor_Spooky2', nameZh: '锅釜怪盔甲', nameEn: 'Cauldron Armor', category: 'armor', rarity: 'Unique', baseItem: 'FullPlateArmor', unique: true, event: 'Spookier Fall' },

  // Reinforced Mail
  { id: 'ReinforcedMail', nameZh: '强化链甲', nameEn: 'Reinforced Mail', category: 'armor', rarity: 'Common' },
  { id: 'ReinforcedMail_Unique1', nameZh: '忠诚之甲', nameEn: 'Stalwart Armor', category: 'armor', rarity: 'Unique', baseItem: 'ReinforcedMail', unique: true },

  // Root Rot Armor
  { id: 'NatureArmor', nameZh: '腐根护甲', nameEn: 'Root Rot Armor', category: 'armor', rarity: 'Common' },
  { id: 'NatureArmour_unique1', nameZh: '黑斑盔甲', nameEn: 'Black Spot Armor', category: 'armor', rarity: 'Unique', baseItem: 'NatureArmor', unique: true, aliases: ['NatureArmor_Unique1'] },

  // Scale Mail
  { id: 'ScaleMail', nameZh: '鳞甲', nameEn: 'Scale Mail', category: 'armor', rarity: 'Common' },
  { id: 'ScaleMail_Unique1', nameZh: '高地护甲', nameEn: 'Highland Armor', category: 'armor', rarity: 'Unique', baseItem: 'ScaleMail', unique: true },

  // Shulker Armor (Echoing Void)
  { id: 'ShulkerArmor', nameZh: '潜影贝盔甲', nameEn: 'Shulker Armor', category: 'armor', rarity: 'Common', dlc: 'Echoing Void' },
  { id: 'ShulkerArmor_Unique1', nameZh: '坚固潜影贝盔甲', nameEn: 'Sturdy Shulker Armor', category: 'armor', rarity: 'Unique', dlc: 'Echoing Void', baseItem: 'ShulkerArmor', unique: true },

  // Snow Armor (Creeping Winter)
  { id: 'SnowArmor', nameZh: '雪之盔甲', nameEn: 'Snow Armor', category: 'armor', rarity: 'Common', dlc: 'Creeping Winter' },
  { id: 'SnowArmor_Unique1', nameZh: '冰霜盔甲', nameEn: 'Frost Armor', category: 'armor', rarity: 'Unique', dlc: 'Creeping Winter', baseItem: 'SnowArmor', unique: true },

  // Soul Robe
  { id: 'SoulRobe', nameZh: '灵魂长袍', nameEn: 'Soul Robe', category: 'armor', rarity: 'Common', soul: true },
  { id: 'SoulRobe_Unique1', nameZh: '魂舞长袍', nameEn: 'Souldancer Robe', category: 'armor', rarity: 'Unique', baseItem: 'SoulRobe', unique: true, soul: true },

  // Spelunker Armor
  { id: 'SpelunkersArmor', nameZh: '探穴者护甲', nameEn: 'Spelunker Armor', category: 'armor', rarity: 'Common' },
  { id: 'SpelunkersArmor_Unique1', nameZh: '深穴开拓者', nameEn: 'Cave Crawler', category: 'armor', rarity: 'Unique', baseItem: 'SpelunkersArmor', unique: true },
  { id: 'SpelunkersArmor_Year1', nameZh: '嗜甜之甲', nameEn: 'Sweet Tooth', category: 'armor', rarity: 'Unique', baseItem: 'SpelunkersArmor', unique: true, event: 'Anniversary' },

  // Sprout Armor (Flames of the Nether)
  { id: 'SproutArmor', nameZh: '嫩芽藤甲', nameEn: 'Sprout Armor', category: 'armor', rarity: 'Common', dlc: 'Flames of the Nether' },
  { id: 'SproutArmor_Unique1', nameZh: '生命藤甲', nameEn: 'Living Vines Armor', category: 'armor', rarity: 'Unique', dlc: 'Flames of the Nether', baseItem: 'SproutArmor', unique: true },

  // Squid Armor (Hidden Depths)
  { id: 'SquidArmor', nameZh: '鱿鱼甲', nameEn: 'Squid Armor', category: 'armor', rarity: 'Common', dlc: 'Hidden Depths' },
  { id: 'SquidArmor_Unique1', nameZh: '发光鱿鱼甲', nameEn: 'Glow Squid Armor', category: 'armor', rarity: 'Unique', dlc: 'Hidden Depths', baseItem: 'SquidArmor', unique: true },

  // Teleportation Robes (Echoing Void)
  { id: 'EndRobes', nameZh: '传送长袍', nameEn: 'Teleportation Robes', category: 'armor', rarity: 'Common', dlc: 'Echoing Void', soul: true },
  { id: 'EndRobes_Unique1', nameZh: '不稳定长袍', nameEn: 'Unstable Robes', category: 'armor', rarity: 'Unique', dlc: 'Echoing Void', baseItem: 'EndRobes', unique: true, soul: true },

  // Thief Armor
  { id: 'AssassinArmor', nameZh: '窃贼之甲', nameEn: 'Thief Armor', category: 'armor', rarity: 'Common' },
  { id: 'AssassinArmor_Unique1', nameZh: '蜘蛛盔甲', nameEn: 'Spider Armor', category: 'armor', rarity: 'Unique', baseItem: 'AssassinArmor', unique: true },

  // Turtle Armor (Hidden Depths)
  { id: 'TurtleArmor', nameZh: '龟甲', nameEn: 'Turtle Armor', category: 'armor', rarity: 'Common', dlc: 'Hidden Depths' },
  { id: 'TurtleArmor_Unique1', nameZh: '轻灵龟甲', nameEn: 'Nimble Turtle Armor', category: 'armor', rarity: 'Unique', dlc: 'Hidden Depths', baseItem: 'TurtleArmor', unique: true },

  // Wolf Armor
  { id: 'WolfArmor', nameZh: '狼甲', nameEn: 'Wolf Armor', category: 'armor', rarity: 'Common' },
  { id: 'WolfArmor_Unique1', nameZh: '狐狸甲', nameEn: 'Fox Armor', category: 'armor', rarity: 'Unique', baseItem: 'WolfArmor', unique: true },
  { id: 'WolfArmor_Unique2', nameZh: '黑狼之甲', nameEn: 'Black Wolf Armor', category: 'armor', rarity: 'Unique', baseItem: 'WolfArmor', unique: true },
  { id: 'WolfArmor_Winter1', nameZh: '北极狐护甲', nameEn: 'Arctic Fox Armor', category: 'armor', rarity: 'Unique', baseItem: 'WolfArmor', unique: true, event: 'Chills & Thrills' },
];

export const ARTIFACT_ITEMS: CatalogItem[] = [
  // Damaging artifacts
  { id: 'NetherWartSporeGrenade', nameZh: '爆破菌', nameEn: 'Blast Fungus', category: 'artifact', rarity: 'Common', dlc: 'Flames of the Nether', aliases: ['BlastFungus'] },
  { id: 'CorruptedBeacon', nameZh: '腐化信标', nameEn: 'Corrupted Beacon', category: 'artifact', rarity: 'Common', soul: true },
  { id: 'CorruptedBeacon_Spooky1', nameZh: '腐化南瓜', nameEn: 'Corrupted Pumpkin', category: 'artifact', rarity: 'Unique', baseItem: 'CorruptedBeacon', unique: true, soul: true, event: 'Spooky Fall', aliases: ['CorruptedPumpkin'] },
  { id: 'GuardianEye', nameZh: '守卫者之眼', nameEn: 'Eye of the Guardian', category: 'artifact', rarity: 'Common', dlc: 'Hidden Depths', aliases: ['EyeOfTheGuardian'] },
  { id: 'Harvester', nameZh: '收割者', nameEn: 'Harvester', category: 'artifact', rarity: 'Common', soul: true },
  { id: 'LightningRod', nameZh: '雷霆法杖', nameEn: 'Lightning Rod', category: 'artifact', rarity: 'Common', soul: true },
  { id: 'ChargedRedstoneMines', nameZh: '撒布地雷', nameEn: 'Scatter Mines', category: 'artifact', rarity: 'Common', dlc: 'Howling Peaks', aliases: ['ScatterMines'] },
  { id: 'SpinWheel', nameZh: '回旋之刃', nameEn: 'Spinblade', category: 'artifact', rarity: 'Common', dlc: 'Flames of the Nether', aliases: ['Spinblade', 'SpinWheelGadget'] },
  { id: 'UpdraftTome', nameZh: '鼓风之典', nameEn: 'Updraft Tome', category: 'artifact', rarity: 'Common', dlc: 'Howling Peaks' },

  // Status-inflicting artifacts
  { id: 'CorruptedSeeds', nameZh: '腐化种子', nameEn: 'Corrupted Seeds', category: 'artifact', rarity: 'Common', dlc: 'Jungle Awakens', aliases: ['CorruptedSeeds_Unique1'] },
  { id: 'FishingRod', nameZh: '钓鱼竿', nameEn: 'Fishing Rod', category: 'artifact', rarity: 'Common' },
  { id: 'GongOfWeakening', nameZh: '弱化之锣', nameEn: 'Gong of Weakening', category: 'artifact', rarity: 'Common' },
  { id: 'IceWand', nameZh: '寒冰魔杖', nameEn: 'Ice Wand', category: 'artifact', rarity: 'Common', dlc: 'Creeping Winter' },
  { id: 'LoveMedallion', nameZh: '迷情挂坠', nameEn: 'Love Medallion', category: 'artifact', rarity: 'Common' },
  { id: 'SatchelOfTheElements', nameZh: '元素背袋', nameEn: 'Satchel of Elements', category: 'artifact', rarity: 'Common', dlc: 'Howling Peaks', aliases: ['SatchelOfElements'] },
  { id: 'ShockPowder', nameZh: '休克粉末', nameEn: 'Shock Powder', category: 'artifact', rarity: 'Common' },

  // Quivers & arrow artifacts
  { id: 'FireworksArrowItem', nameZh: '烟火之箭', nameEn: 'Fireworks Arrow', category: 'artifact', rarity: 'Common', aliases: ['FireworksArrow'] },
  { id: 'FlamingQuiver', nameZh: '燃烧箭袋', nameEn: 'Flaming Quiver', category: 'artifact', rarity: 'Common' },
  { id: 'HeavyHarpoonQuiver', nameZh: '渔叉箭袋', nameEn: 'Harpoon Quiver', category: 'artifact', rarity: 'Common', dlc: 'Hidden Depths', aliases: ['HarpoonQuiver'] },
  { id: 'ThunderingQuiver', nameZh: '雷霆箭袋', nameEn: 'Thundering Quiver', category: 'artifact', rarity: 'Common', dlc: 'Flames of the Nether', aliases: ['ThunderingArrow'] },
  { id: 'TormentQuiver', nameZh: '苦痛箭袋', nameEn: 'Torment Quiver', category: 'artifact', rarity: 'Common', soul: true },
  { id: 'VoidQuiver', nameZh: '虚空箭袋', nameEn: 'Void Quiver', category: 'artifact', rarity: 'Common', dlc: 'Echoing Void', aliases: ['VoidArrow'] },

  // Summoning artifacts
  { id: 'BeeNest', nameZh: '嗡嗡蜂巢', nameEn: 'Buzzy Nest', category: 'artifact', rarity: 'Common', aliases: ['BuzzyNest'] },
  { id: 'RainbowGrass', nameZh: '附魔草', nameEn: 'Enchanted Grass', category: 'artifact', rarity: 'Common', aliases: ['EnchantedGrass'] },
  { id: 'GolemKit', nameZh: '傀儡用具', nameEn: 'Golem Kit', category: 'artifact', rarity: 'Common' },
  { id: 'SoulLantern', nameZh: '灵魂灯笼', nameEn: 'Soul Lantern', category: 'artifact', rarity: 'Common', soul: true },
  { id: 'TastyBone', nameZh: '美味骨肉', nameEn: 'Tasty Bone', category: 'artifact', rarity: 'Common' },
  { id: 'LostEvocation', nameZh: '恼鬼奏章', nameEn: 'Vexing Chant', category: 'artifact', rarity: 'Common', dlc: 'Echoing Void', aliases: ['VexingChant'] },
  { id: 'WonderfulWheat', nameZh: '优质小麦', nameEn: 'Wonderful Wheat', category: 'artifact', rarity: 'Common' },

  // Agility artifacts
  { id: 'BootsOfSwiftness', nameZh: '迅捷之靴', nameEn: 'Boots of Swiftness', category: 'artifact', rarity: 'Common' },
  { id: 'DeathCapMushroom', nameZh: '毒帽菇', nameEn: 'Death Cap Mushroom', category: 'artifact', rarity: 'Common' },
  { id: 'GhostCloak', nameZh: '幽灵战袍', nameEn: 'Ghost Cloak', category: 'artifact', rarity: 'Common' },
  { id: 'LightFeather', nameZh: '浮流之羽', nameEn: 'Light Feather', category: 'artifact', rarity: 'Common' },

  // Defensive, healing & cooperative artifacts
  { id: 'EnchantersTome', nameZh: '附魔师之典', nameEn: "Enchanter's Tome", category: 'artifact', rarity: 'Common', dlc: 'Howling Peaks' },
  { id: 'IronHideAmulet', nameZh: '铁皮护身符', nameEn: 'Iron Hide Amulet', category: 'artifact', rarity: 'Common' },
  { id: 'MobMasher', nameZh: '巨力沙锤', nameEn: 'Powershaker', category: 'artifact', rarity: 'Common', dlc: 'Flames of the Nether', aliases: ['Powershaker'] },
  { id: 'SatchelofNeed', nameZh: '药水背袋', nameEn: 'Satchel of Elixirs', category: 'artifact', rarity: 'Common', dlc: 'Hidden Depths', aliases: ['SatchelOfElixirs'] },
  { id: 'SatchelofNourishment', nameZh: '零食背袋', nameEn: 'Satchel of Snacks', category: 'artifact', rarity: 'Common', dlc: 'Hidden Depths', aliases: ['SatchelOfSnacks'] },
  { id: 'ShadowSplinter', nameZh: '暗影装置', nameEn: 'Shadow Shifter', category: 'artifact', rarity: 'Common', dlc: 'Echoing Void', soul: true, aliases: ['ShadowShifter'] },
  { id: 'SoulHealer', nameZh: '灵魂治疗器', nameEn: 'Soul Healer', category: 'artifact', rarity: 'Common', soul: true },
  { id: 'TomeOfDuplication', nameZh: '复制之典', nameEn: 'Tome of Duplication', category: 'artifact', rarity: 'Common', dlc: 'Echoing Void', soul: true },
  { id: 'TotemOfCasting', nameZh: '施法图腾', nameEn: 'Totem of Casting', category: 'artifact', rarity: 'Common', soul: true },
  { id: 'TotemOfRegeneration', nameZh: '再生图腾', nameEn: 'Totem of Regeneration', category: 'artifact', rarity: 'Common' },
  { id: 'TotemOfShielding', nameZh: '护盾图腾', nameEn: 'Totem of Shielding', category: 'artifact', rarity: 'Common' },
  { id: 'WindHorn', nameZh: '风之号角', nameEn: 'Wind Horn', category: 'artifact', rarity: 'Common' },

  // Unobtainable / Unused / Special items
  { id: 'TotemOfSoulProtection', nameZh: '卫魂图腾（未实装）', nameEn: 'Totem of Soul Protection', category: 'artifact', rarity: 'Common', soul: true, unobtainable: true },
  { id: 'GiftBox', nameZh: '礼物盒（商人包装）', nameEn: 'Gift Box', category: 'artifact', rarity: 'Common', unobtainable: true },
];

export const ITEMS: CatalogItem[] = [
  ...MELEE_ITEMS,
  ...RANGED_ITEMS,
  ...ARMOR_ITEMS,
  ...ARTIFACT_ITEMS,
];
