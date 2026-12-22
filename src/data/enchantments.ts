import type { CatalogEnchantment, ItemCategory } from './types.ts';

/**
 * Comprehensive Minecraft Dungeons 1 (我的世界：地下城) enchantment catalog.
 * Internal IDs and tier classifications verified against Minecraft Wiki.
 */
export const ENCHANTMENTS: CatalogEnchantment[] = [
  // =========================================================================
  // Melee Enchantments
  // =========================================================================
  { id: 'Backstabber', nameZh: '伏击', nameEn: 'Ambush', tier: 'Common', slots: ['melee'], maxLevel: 3, descZh: '攻击未以你为仇恨目标的敌人造成20/40/60%额外伤害' },
  { id: 'AnimaConduitMelee', nameZh: '灵魂输导', nameEn: 'Anima Conduit', tier: 'Common', slots: ['melee'], maxLevel: 3, soulOnly: true, descZh: '每吸收一个灵魂回复2/4/6%最大生命值' },
  { id: 'DamageSynergy', nameZh: '法器协同', nameEn: 'Artifact Synergy', tier: 'Common', slots: ['melee'], maxLevel: 3, descZh: '使用法器后下一击造成40/60/80%额外伤害' },
  { id: 'BusyBee', nameZh: '忙碌蜜蜂', nameEn: 'Busy Bee', tier: 'Common', slots: ['melee'], maxLevel: 3, descZh: '击杀敌人后有20/30/40%概率召唤蜜蜂协助战斗（上限3只）' },
  { id: 'Chains', nameZh: '链锁', nameEn: 'Chains', tier: 'Common', slots: ['melee'], maxLevel: 3, stackable: true, descZh: '30%概率用锁链束缚一群敌人1/2/3秒' },
  { id: 'Committed', nameZh: '进伤', nameEn: 'Committed', tier: 'Common', slots: ['melee'], maxLevel: 3, descZh: '对已受伤敌人造成最高50/75/100%额外伤害' },
  { id: 'CriticalHit', nameZh: '暴击', nameEn: 'Critical Hit', tier: 'Powerful', slots: ['melee'], maxLevel: 3, descZh: '10/15/20%概率打出3倍伤害暴击' },
  { id: 'DynamoMelee', nameZh: '精力充沛', nameEn: 'Dynamo', tier: 'Common', slots: ['melee'], maxLevel: 3, descZh: '每次翻滚后叠加下次近战攻击伤害（最多20层）' },
  { id: 'Echo', nameZh: '回击', nameEn: 'Echo', tier: 'Common', slots: ['melee'], maxLevel: 3, descZh: '每5/4/3秒可在攻击后迅速额外发动一次攻击' },
  { id: 'EnigmaResonatorMelee', nameZh: '灵魂共振', nameEn: 'Enigma Resonator', tier: 'Common', slots: ['melee'], maxLevel: 3, soulOnly: true, descZh: '根据灵魂数量获得0-15/20/25%概率造成3倍伤害' },
  { id: 'Exploding', nameZh: '爆炸', nameEn: 'Exploding', tier: 'Powerful', slots: ['melee'], maxLevel: 3, descZh: '被击败的敌人爆炸，造成其生命值20/40/60%的伤害' },
  { id: 'FireAspect', nameZh: '火焰附加', nameEn: 'Fire Aspect', tier: 'Common', slots: ['melee'], maxLevel: 3, stackable: true, descZh: '点燃敌人3秒，造成持续燃烧伤害' },
  { id: 'Freezing', nameZh: '霜冻', nameEn: 'Freezing', tier: 'Common', slots: ['melee'], maxLevel: 3, descZh: '击中后减缓敌人30/40/50%速度，持续3秒' },
  { id: 'GravityMelee', nameZh: '引力', nameEn: 'Gravity', tier: 'Powerful', slots: ['melee'], maxLevel: 3, descZh: '将周围敌人拉向武器命中点1.0/1.5/2.0秒' },
  { id: 'GuardingStrike', nameZh: '守卫攻击', nameEn: 'Guarding Strike', tier: 'Common', slots: ['melee'], maxLevel: 3, descZh: '击败敌人后获得2/3/4秒减伤50%的护盾' },
  { id: 'BaneOfIllagers', nameZh: '灾厄克星', nameEn: "Illager's Bane", tier: 'Common', slots: ['melee'], maxLevel: 3, descZh: '对灾厄村民造成25/35/45%额外伤害' },
  { id: 'Leeching', nameZh: '吸血', nameEn: 'Leeching', tier: 'Common', slots: ['melee'], maxLevel: 3, stackable: true, descZh: '击败敌人回复其最大生命值的5/7/9%' },
  { id: 'Looting', nameZh: '抢夺', nameEn: 'Looting', tier: 'Common', slots: ['melee'], maxLevel: 3, stackable: true, descZh: '提高消耗品掉落概率100/200/300%' },
  { id: 'PainCycle', nameZh: '痛苦循环', nameEn: 'Pain Cycle', tier: 'Common', slots: ['melee'], maxLevel: 3, descZh: '攻击消耗生命叠层，第5层造成3/4/5倍伤害' },
  { id: 'PoisonedMelee', nameZh: '毒雾', nameEn: 'Poison Cloud', tier: 'Common', slots: ['melee'], maxLevel: 3, aliases: ['PoisonCloud'], descZh: '30%概率召唤持续3秒的毒雾造成范围伤害' },
  { id: 'Prospector', nameZh: '探矿者', nameEn: 'Prospector', tier: 'Common', slots: ['melee', 'ranged', 'armor'], maxLevel: 3, stackable: true, descZh: '击败敌人掉落绿宝石概率提升100/200/300%' },
  { id: 'ProspectorMelee', nameZh: '探矿者', nameEn: 'Prospector', tier: 'Common', slots: ['melee'], maxLevel: 3, stackable: true, descZh: '击败敌人掉落绿宝石概率提升100/200/300%' },
  { id: 'RadianceMelee', nameZh: '治愈光辉', nameEn: 'Radiance', tier: 'Powerful', slots: ['melee'], maxLevel: 3, stackable: true, descZh: '20%概率在攻击时生成治疗光环回复附近友军生命' },
  { id: 'Rampaging', nameZh: '狂怒', nameEn: 'Rampaging', tier: 'Common', slots: ['melee'], maxLevel: 3, stackable: true, descZh: '击杀后10%概率提高50%攻速，持续5/10/15秒' },
  { id: 'PotionThirstMelee', nameZh: '精神焕发', nameEn: 'Refreshment', tier: 'Powerful', slots: ['melee'], maxLevel: 3, descZh: '每击败一名敌人减少治疗药水1/2/3秒冷却' },
  { id: 'Sharpness', nameZh: '锋利', nameEn: 'Sharpness', tier: 'Common', slots: ['melee'], maxLevel: 3, stackable: true, descZh: '提升近战伤害10/21/33%' },
  { id: 'Shockwave', nameZh: '冲击波', nameEn: 'Shockwave', tier: 'Powerful', slots: ['melee'], maxLevel: 3, descZh: '连击最后一击向前发射远程冲击波' },
  { id: 'Smiting', nameZh: '亡灵杀手', nameEn: 'Smiting', tier: 'Common', slots: ['melee', 'ranged'], maxLevel: 3, stackable: true, descZh: '对亡灵生物造成25/35/45%额外伤害' },
  { id: 'SoulSiphon', nameZh: '灵魂虹吸', nameEn: 'Soul Siphon', tier: 'Common', slots: ['melee'], maxLevel: 3, soulOnly: true, descZh: '击中敌人有20%概率额外获得1/3/5个灵魂' },
  { id: 'Stunning', nameZh: '眩晕', nameEn: 'Stunning', tier: 'Common', slots: ['melee'], maxLevel: 3, descZh: '击中时有5/10/15%概率短暂眩晕敌人' },
  { id: 'Swirling', nameZh: '旋涡', nameEn: 'Swirling', tier: 'Powerful', slots: ['melee'], maxLevel: 3, descZh: '连击最后一击对周围造成旋风范围伤害' },
  { id: 'Thundering', nameZh: '引雷', nameEn: 'Thundering', tier: 'Common', slots: ['melee'], maxLevel: 3, descZh: '30%概率召唤落雷劈击附近敌人' },
  { id: 'Unchanting', nameZh: '祛魔', nameEn: 'Unchanting', tier: 'Common', slots: ['melee', 'ranged'], maxLevel: 3, descZh: '对附魔生物造成50/75/100%额外伤害' },
  { id: 'VoidTouchedMelee', nameZh: '虚空强袭', nameEn: 'Void Strike', tier: 'Powerful', slots: ['melee'], maxLevel: 3, aliases: ['VoidStrikeMelee'], descZh: '施加随时间递增的易伤倍率，最高200/400/600%' },
  { id: 'Weakening', nameZh: '虚弱', nameEn: 'Weakening', tier: 'Common', slots: ['melee'], maxLevel: 3, stackable: true, descZh: '攻击使附近敌人攻击力降低20/30/40%，持续5秒' },

  // =========================================================================
  // Ranged Enchantments
  // =========================================================================
  { id: 'Accelerating', nameZh: '加速', nameEn: 'Accelerate', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '连续射击每次提升8/10/12%射速（停射1秒重置）' },
  { id: 'AnimaConduitRanged', nameZh: '灵魂输导', nameEn: 'Anima Conduit', tier: 'Common', slots: ['ranged'], maxLevel: 3, soulOnly: true, descZh: '每吸收一个灵魂回复4/6/8%最大生命值' },
  { id: 'ArtifactCharge', nameZh: '法器蓄力', nameEn: 'Artifact Charge', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '使用法器后接下来的1/2/3次射击变为蓄力射击' },
  { id: 'BonusShot', nameZh: '奖励射击', nameEn: 'Bonus Shot', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '射击时额外向附近敌人射出一箭（10/17/24%伤害）' },
  { id: 'BurstBowstring', nameZh: '爆裂弓弦', nameEn: 'Burst Bowstring', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '翻滚时消耗1箭向附近1/2/3个目标发射蓄力箭' },
  { id: 'ChainReaction', nameZh: '连锁反应', nameEn: 'Chain Reaction', tier: 'Powerful', slots: ['ranged'], maxLevel: 3, descZh: '命中后有10/20/30%概率向四周发射5支箭' },
  { id: 'CommittedRanged', nameZh: '进伤', nameEn: 'Committed', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '对已受伤敌人造成最高50/75/100%额外伤害' },
  { id: 'CooldownShot', nameZh: '冷却射击', nameEn: 'Cooldown Shot', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '蓄力射击命中减少法器冷却0.5/1.0/1.5秒' },
  { id: 'CriticalHitRanged', nameZh: '暴击', nameEn: 'Critical Hit', tier: 'Powerful', slots: ['ranged'], maxLevel: 3, descZh: '10/15/20%概率打出3倍伤害暴击' },
  { id: 'DippingPoison', nameZh: '蘸毒', nameEn: 'Dipping Poison', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '饮用治疗药水后获得6/8/12支毒箭' },
  { id: 'DynamoRanged', nameZh: '精力充沛', nameEn: 'Dynamo', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '每次翻滚后叠加下次远程攻击伤害（最多20层）' },
  { id: 'EnigmaResonatorRanged', nameZh: '灵魂共振', nameEn: 'Enigma Resonator', tier: 'Common', slots: ['ranged'], maxLevel: 3, soulOnly: true, descZh: '根据灵魂数量获得0-15/20/25%概率造成3倍伤害' },
  { id: 'ExplodingRanged', nameZh: '爆炸', nameEn: 'Exploding', tier: 'Powerful', slots: ['ranged'], maxLevel: 3, descZh: '被击败的敌人爆炸，造成其生命值20/40/60%的伤害' },
  { id: 'FireAspectRanged', nameZh: '火焰附加', nameEn: 'Fire Aspect', tier: 'Common', slots: ['ranged'], maxLevel: 3, stackable: true, descZh: '点燃敌人3秒，造成持续燃烧伤害' },
  { id: 'FuseShot', nameZh: '导火索', nameEn: 'Fuse Shot', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '每第5/4/3发箭命中1秒后爆炸造成范围伤害' },
  { id: 'GravityRanged', nameZh: '引力', nameEn: 'Gravity', tier: 'Powerful', slots: ['ranged'], maxLevel: 3, aliases: ['Gravity'], descZh: '将附近敌人拉向箭矢命中点1.0/1.5/2.0秒' },
  { id: 'Growing', nameZh: '变大', nameEn: 'Growing', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '箭矢飞行中变大，远距离最高增加25/50/75%伤害' },
  { id: 'Infinity', nameZh: '无限', nameEn: 'Infinity', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '射击时有16/32/48%概率不消耗箭矢' },
  { id: 'LevitationShot', nameZh: '飘浮射击', nameEn: 'Levitation Shot', tier: 'Powerful', slots: ['ranged'], maxLevel: 3, descZh: '翻滚后下一箭使目标飘浮并承受100/200/300%摔落伤害' },
  { id: 'LootingRanged', nameZh: '抢夺', nameEn: 'Looting', tier: 'Common', slots: ['ranged'], maxLevel: 3, stackable: true, descZh: '提高消耗品掉落概率100/200/300%' },
  { id: 'MultiShot', nameZh: '多重射击', nameEn: 'Multishot', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '20/30/40%概率一次射出5支箭' },
  { id: 'MultiCharge', nameZh: '多级蓄力', nameEn: 'Overcharge', tier: 'Powerful', slots: ['ranged'], maxLevel: 3, aliases: ['Overcharge'], descZh: '长按弓可进行2/3/4段蓄力，大幅提升箭矢伤害' },
  { id: 'Piercing', nameZh: '穿透', nameEn: 'Piercing', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '每第3/2/1支箭可穿透多个敌人' },
  { id: 'PoisonedRanged', nameZh: '毒雾', nameEn: 'Poison Cloud', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '30%概率召唤持续3秒的毒雾造成范围伤害' },
  { id: 'Power', nameZh: '力量', nameEn: 'Power', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '提升箭矢伤害10/21/33%' },
  { id: 'ProspectorRanged', nameZh: '探矿者', nameEn: 'Prospector', tier: 'Common', slots: ['ranged'], maxLevel: 3, stackable: true, descZh: '击败敌人掉落绿宝石概率提升100/200/300%' },
  { id: 'Punch', nameZh: '冲击', nameEn: 'Punch', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '提升箭矢击退力度200/300/400%' },
  { id: 'RadianceRanged', nameZh: '治愈光束', nameEn: 'Radiance Shot', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '命中时有概率生成治疗光环回复周围友军生命' },
  { id: 'RapidFire', nameZh: '快速射击', nameEn: 'Rapid Fire', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '提升远程攻击速度10/15/20%' },
  { id: 'PotionThirstRanged', nameZh: '精神焕发', nameEn: 'Refreshment', tier: 'Powerful', slots: ['ranged'], maxLevel: 3, descZh: '远程击败敌人减少治疗药水1/2/3秒冷却' },
  { id: 'Ricochet', nameZh: '反弹', nameEn: 'Ricochet', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '箭矢命中后有20/40/60%概率弹射至其他目标' },
  { id: 'RollCharge', nameZh: '蓄力翻滚', nameEn: 'Roll Charge', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '翻滚后1/2/3秒内发射的箭矢自动蓄满力' },
  { id: 'ShockWeb', nameZh: '电网', nameEn: 'Shock Web', tier: 'Powerful', slots: ['ranged'], maxLevel: 3, descZh: '在最近蓄力箭之间生成最多1/2/3道雷电光束' },
  { id: 'SmitingRanged', nameZh: '亡灵杀手', nameEn: 'Smiting', tier: 'Common', slots: ['ranged'], maxLevel: 3, stackable: true, descZh: '对亡灵生物造成25/35/45%额外伤害' },
  { id: 'SoulSiphonRanged', nameZh: '灵魂虹吸', nameEn: 'Soul Siphon', tier: 'Common', slots: ['ranged'], maxLevel: 3, soulOnly: true, descZh: '击中敌人有20%概率额外获得1/3/5个灵魂' },
  { id: 'Supercharge', nameZh: '超级蓄力', nameEn: 'Supercharge', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '蓄力射击提升20/30/40%伤害与击退' },
  { id: 'TempoTheft', nameZh: '速度窃取', nameEn: 'Tempo Theft', tier: 'Powerful', slots: ['ranged'], maxLevel: 3, descZh: '窃取目标17/33/50%移动速度并赋予自身4秒' },
  { id: 'UnchantingRanged', nameZh: '祛魔', nameEn: 'Unchanting', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '对附魔生物造成50/75/100%额外伤害' },
  { id: 'VoidTouchedRanged', nameZh: '虚空强袭', nameEn: 'Void Strike', tier: 'Powerful', slots: ['ranged'], maxLevel: 3, aliases: ['VoidStrikeRanged'], descZh: '施加随时间递增的易伤倍率，最高100/200/300%' },
  { id: 'WeakeningRanged', nameZh: '虚弱', nameEn: 'Weakening', tier: 'Common', slots: ['ranged'], maxLevel: 3, stackable: true, descZh: '攻击使附近敌人攻击力降低20/30/40%，持续5秒' },
  { id: 'WildRage', nameZh: '挑衅', nameEn: 'Wild Rage', tier: 'Common', slots: ['ranged'], maxLevel: 3, descZh: '20/30/40%概率激怒敌人，使其敌视所有生物' },

  // =========================================================================
  // Armor Enchantments
  // =========================================================================
  { id: 'Acrobat', nameZh: '杂技', nameEn: 'Acrobat', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '翻滚冷却时间降低15/30/45%' },
  { id: 'BagOfSouls', nameZh: '束魂', nameEn: 'Bag of Souls', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '可携带灵魂上限提高50/100/150%' },
  { id: 'BeastBoss', nameZh: '万兽之王', nameEn: 'Beast Boss', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '召唤宠物造成的伤害提升20/40/60%' },
  { id: 'BeastBurst', nameZh: '万兽之烈', nameEn: 'Beast Burst', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '饮用治疗药水使宠物所在位置发生爆炸' },
  { id: 'BeastSurge', nameZh: '万兽之力', nameEn: 'Beast Surge', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '饮用药水后提升宠物50/100/150%攻速与移速10秒' },
  { id: 'Burning', nameZh: '灼烧', nameEn: 'Burning', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '每0.5秒对附近敌人造成火焰伤害' },
  { id: 'Chilling', nameZh: '冻结', nameEn: 'Chilling', tier: 'Powerful', slots: ['armor'], maxLevel: 3, descZh: '每2秒释放寒气降低附近敌人20/40/60%速度' },
  { id: 'Celerity', nameZh: '冷却', nameEn: 'Cool Down', tier: 'Common', slots: ['armor'], maxLevel: 3, stackable: true, aliases: ['CoolDown'], descZh: '法器冷却时间降低18/29/38%' },
  { id: 'Cowardice', nameZh: '胆怯', nameEn: 'Cowardice', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '满血时近战与远程伤害提高20/30/40%' },
  { id: 'DeathBarter', nameZh: '死亡交易', nameEn: 'Death Barter', tier: 'Powerful', slots: ['armor'], maxLevel: 3, descZh: '消耗150/100/50颗已封存绿宝石抵消一次致死伤害' },
  { id: 'Deflecting', nameZh: '转向', nameEn: 'Deflect', tier: 'Common', slots: ['armor'], maxLevel: 3, aliases: ['Deflect'], descZh: '25/35/45%概率偏转飞来的投射物' },
  { id: 'Electrified', nameZh: '电击', nameEn: 'Electrified', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '翻滚时用闪电劈击附近最多3个敌人' },
  { id: 'Explorer', nameZh: '探险家', nameEn: 'Explorer', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '每探索100个方块回复0.3/0.7/1.0%生命值' },
  { id: 'FinalShout', nameZh: '拼死一搏', nameEn: 'Final Shout', tier: 'Powerful', slots: ['armor'], maxLevel: 3, descZh: '生命低于25%时忽略冷却自动释放全部法器（12/10/8秒内置冷却）' },
  { id: 'FireFocus', nameZh: '烈焰汇聚', nameEn: 'Fire Focus', tier: 'Powerful', slots: ['armor'], maxLevel: 3, descZh: '造成的所有火焰伤害提高25/50/75%' },
  { id: 'Firetrail', nameZh: '焰尾', nameEn: 'Fire Trail', tier: 'Common', slots: ['armor'], maxLevel: 3, aliases: ['FireTrail'], descZh: '翻滚后在身后留下持续4秒的灼烧火径' },
  { id: 'FoodReserves', nameZh: '食物储备', nameEn: 'Food Reserves', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '使用治疗药水时额外生成1/2/3份随机食物' },
  { id: 'Frenzied', nameZh: '狂暴', nameEn: 'Frenzied', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '生命值低于50%时提升10/20/30%近战与远程攻速' },
  { id: 'GravityPulse', nameZh: '引力脉冲', nameEn: 'Gravity Pulse', tier: 'Powerful', slots: ['armor'], maxLevel: 3, descZh: '每3秒释放脉冲将周围敌人拉近' },
  { id: 'HealthSynergy', nameZh: '生命协同', nameEn: 'Health Synergy', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '使用任意法器回复3/4/5%生命值' },
  { id: 'ResurrectionSurge', nameZh: '生命加成', nameEn: 'Life Boost', tier: 'Common', slots: ['armor'], maxLevel: 3, aliases: ['LifeBoost'], descZh: '每次失去一条命后本关最大生命值提升11/22/33%' },
  { id: 'LightningFocus', nameZh: '雷霆汇聚', nameEn: 'Lightning Focus', tier: 'Powerful', slots: ['armor'], maxLevel: 3, descZh: '造成的所有雷电伤害提高25/50/75%' },
  { id: 'LuckOfTheSea', nameZh: '海之眷顾', nameEn: 'Luck of the Sea', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '幸运提升10/20/30%，提高稀有装备变独特的概率' },
  { id: 'EmeraldDivination', nameZh: '幸运探险家', nameEn: 'Lucky Explorer', tier: 'Common', slots: ['armor'], maxLevel: 3, aliases: ['LuckyExplorer'], descZh: '探索地图时有概率生成1/3/5颗绿宝石' },
  { id: 'MultiDodge', nameZh: '多重翻滚', nameEn: 'Multi-Roll', tier: 'Powerful', slots: ['armor'], maxLevel: 3, aliases: ['MultiRoll'], descZh: '获得2/3/4次连续翻滚充能' },
  { id: 'PoisonFocus', nameZh: '剧毒汇聚', nameEn: 'Poison Focus', tier: 'Powerful', slots: ['armor'], maxLevel: 3, descZh: '造成的所有剧毒伤害提高25/50/75%' },
  { id: 'PotionFortification', nameZh: '药水护盾', nameEn: 'Potion Barrier', tier: 'Common', slots: ['armor'], maxLevel: 3, aliases: ['PotionBarrier'], descZh: '使用治疗药水后获得5/7/9秒90%减伤' },
  { id: 'ProspectorArmor', nameZh: '探矿者', nameEn: 'Prospector', tier: 'Common', slots: ['armor'], maxLevel: 3, stackable: true, descZh: '击败敌人掉落绿宝石概率提升100/200/300%' },
  { id: 'Protection', nameZh: '保护', nameEn: 'Protection', tier: 'Powerful', slots: ['armor'], maxLevel: 3, descZh: '受到的所有伤害降低6/11/15%' },
  { id: 'Reckless', nameZh: '莽撞', nameEn: 'Reckless', tier: 'Powerful', slots: ['armor'], maxLevel: 3, descZh: '最大生命值降低40%，但近战伤害提升50/70/90%' },
  { id: 'Recycler', nameZh: '回收', nameEn: 'Recycler', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '每被投射物击中30/20/10次生成一小捆箭矢' },
  { id: 'Flee', nameZh: '冲刺', nameEn: 'Rush', tier: 'Common', slots: ['armor'], maxLevel: 3, aliases: ['Rush'], descZh: '受伤后1秒内移动速度提升30/60/90%' },
  { id: 'ShadowFlash', nameZh: '暗影爆破', nameEn: 'Shadow Blast', tier: 'Common', slots: ['armor'], maxLevel: 3, aliases: ['ShadowBlast'], descZh: '脱离暗影形态时触发2/3/4格半径爆炸' },
  { id: 'ShadowSurge', nameZh: '暗影之烈', nameEn: 'Shadow Surge', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '在暗影形态下击杀敌人额外获得6/12/16个灵魂' },
  { id: 'Snowing', nameZh: '雪球', nameEn: 'Snowball', tier: 'Common', slots: ['armor'], maxLevel: 3, aliases: ['Snowball'], descZh: '每5/3/1秒向附近敌人发射雪球并短暂眩晕' },
  { id: 'SoulFocus', nameZh: '灵魂汇聚', nameEn: 'Soul Focus', tier: 'Powerful', slots: ['armor'], maxLevel: 3, descZh: '造成的所有灵魂伤害提高10/20/30%' },
  { id: 'SpiritSpeed', nameZh: '灵魂疾行', nameEn: 'Soul Speed', tier: 'Common', slots: ['armor'], maxLevel: 3, soulOnly: true, aliases: ['SoulSpeed'], descZh: '收集灵魂时短暂叠加移动速度（持续3/5/7秒）' },
  { id: 'SpeedSynergy', nameZh: '速度协同', nameEn: 'Speed Synergy', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '使用任意法器提升20%移速，持续1/2/3秒' },
  { id: 'SurpriseGift', nameZh: '惊喜礼物', nameEn: 'Surprise Gift', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '使用治疗药水有50/100/150%概率生成随机消耗品' },
  { id: 'Swiftfooted', nameZh: '疾行', nameEn: 'Swiftfooted', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '翻滚后3秒内移动速度提升30/40/50%' },
  { id: 'Thorns', nameZh: '荆棘', nameEn: 'Thorns', tier: 'Common', slots: ['armor'], maxLevel: 3, stackable: true, descZh: '受伤时将100/150/200%伤害反弹给攻击者' },
  { id: 'TumbleBee', nameZh: '翻滚蜜蜂', nameEn: 'Tumblebee', tier: 'Common', slots: ['armor'], maxLevel: 3, descZh: '翻滚时有33/67/100%概率召唤蜜蜂（上限3只）' },

  // =========================================================================
  // Built-in / Item-Exclusive Enchantments
  // =========================================================================
  { id: 'EmeraldShield', nameZh: '绿宝石护盾', nameEn: 'Emerald Shield', tier: 'Common', slots: ['armor'], maxLevel: 1, exclusive: true, descZh: '华丽盔甲自带：收集绿宝石时获得短暂无敌' },
  { id: 'EnvironmentalProtection', nameZh: '环境抗性', nameEn: 'Environmental Protection', tier: 'Common', slots: ['armor'], maxLevel: 1, exclusive: true, descZh: '坚固登山装自带：减少环境伤害' },
  { id: 'JunglePoisonMelee', nameZh: '剧毒（近战）', nameEn: 'Jungle Poison', tier: 'Common', slots: ['melee'], maxLevel: 1, exclusive: true, descZh: '藤蔓长鞭/覆藤船锚自带：攻击附加持续剧毒' },
  { id: 'JunglePoisonRanged', nameZh: '剧毒（远程）', nameEn: 'Jungle Poison (Ranged)', tier: 'Common', slots: ['ranged'], maxLevel: 1, exclusive: true, descZh: '自带效果：命中附加持续剧毒' },
  { id: 'ReliableRicochet', nameZh: '可信反弹', nameEn: 'Reliable Ricochet', tier: 'Common', slots: ['ranged'], maxLevel: 1, exclusive: true, descZh: '气泡爆裂弓/黏液弓自带：蓄力箭矢稳定弹射最多3次' },
  { id: 'Rushdown', nameZh: '奔腾', nameEn: 'Rushdown', tier: 'Powerful', slots: ['melee'], maxLevel: 3, exclusive: true, descZh: '暴风之刃系列自带：击杀后短暂提高100%移速' },
  { id: 'ShadowShot', nameZh: '暗影射击', nameEn: 'Shadow Shot', tier: 'Common', slots: ['ranged'], maxLevel: 1, exclusive: true, descZh: '暗影弩系列自带：击杀时有概率进入暗影形态' },
  { id: 'ShadowBarb', nameZh: '暗影倒刺', nameEn: 'Shadow Barb', tier: 'Common', slots: ['ranged'], maxLevel: 1, exclusive: true, descZh: '隐翳弩/尖啸弩自带：第一发射击不会解除暗影形态' },
  { id: 'SharedPain', nameZh: '伤害共享', nameEn: 'Shared Pain', tier: 'Common', slots: ['melee'], maxLevel: 1, exclusive: true, descZh: '无星之夜自带：溢出伤害传递给周围敌人' },
  { id: 'ThriveUnderPressure', nameZh: '砥砺奋进', nameEn: 'Thrive Under Pressure', tier: 'Common', slots: ['armor'], maxLevel: 1, exclusive: true, descZh: '潜影贝盔甲系列自带：被4名以上敌人包围时减伤50%' },
  { id: 'HuntingBowEnchantment', nameZh: '猎手标记', nameEn: 'Hunting Bow Effect', tier: 'Common', slots: ['ranged'], maxLevel: 1, exclusive: true, aliases: ['HuntingBowTaggedEnchantment'], descZh: '猎手弓系列自带：标记敌人使宠物优先攻击' },
  { id: 'SlowBowEnchantment', nameZh: '寒冰箭', nameEn: 'Snow Bow Effect', tier: 'Common', slots: ['ranged'], maxLevel: 1, exclusive: true, aliases: ['SlowBowFreezing'], descZh: '冰雪之弓系列自带：命中时冻结目标' },

  // =========================================================================
  // Unused / Mob-only / Fail-safe Enchantments
  // =========================================================================
  { id: 'Altruistic', nameZh: '舍己为人（未实装）', nameEn: 'Altruistic', tier: 'Powerful', slots: ['armor'], maxLevel: 3, unobtainable: true, stackable: true, descZh: '受伤时将25/50/75%伤害转化为附近友军治疗' },
  { id: 'Barrier', nameZh: '屏障（未实装）', nameEn: 'Barrier', tier: 'Powerful', slots: ['armor'], maxLevel: 3, unobtainable: true, descZh: '周围每有一名敌人提升3/6/10%减伤' },
  { id: 'Knockback', nameZh: '击退（未实装）', nameEn: 'Knockback', tier: 'Common', slots: ['melee'], maxLevel: 3, unobtainable: true, descZh: '10/20/30%概率击退敌人' },
  { id: 'Regeneration', nameZh: '生命恢复（未实装）', nameEn: 'Regeneration', tier: 'Common', slots: ['armor'], maxLevel: 3, unobtainable: true, stackable: true, descZh: '脱战10秒后每秒恢复0.8/1.0/1.2%生命值' },
  { id: 'Shielding', nameZh: '屏蔽护盾（未实装）', nameEn: 'Shielding', tier: 'Common', slots: ['armor'], maxLevel: 3, unobtainable: true, descZh: '减少自身与附近队友受到的5/10/14%伤害' },
  { id: 'Unset', nameZh: '未设置', nameEn: 'Unset', tier: 'Common', slots: ['melee', 'ranged', 'armor'], maxLevel: 3, unobtainable: true, descZh: '空槽位 / 占位附魔 ID' },
];

/**
 * Default enchantment IDs assigned when creating a new item by category.
 * Uses canonical exact internal IDs matching `ENCHANTMENTS` (e.g. `MultiShot`
 * for Multishot, `Celerity` for Cool Down).
 */
export const DEFAULT_ENCHANTMENTS_BY_CATEGORY: Record<ItemCategory, readonly string[]> = {
  melee: ['CriticalHit', 'Leeching', 'Sharpness'],
  ranged: ['MultiShot', 'ChainReaction', 'TempoTheft'],
  armor: ['Celerity', 'PotionFortification', 'Chilling'],
  artifact: [],
};

