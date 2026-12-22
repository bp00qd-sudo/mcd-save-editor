import { useState } from 'react';
import {
  calculateHeroPower,
  getAllCurrencies,
  getCurrency,
  getEnchantmentPointSummary,
  getEquippedItems,
  powerFromFloat,
  xpProgress,
  type McdDifficulty,
  type McdEquipmentSlot,
  type McdSaveData,
} from '../core';
import { lookupEnchantment, lookupItem, resolveCurrencyLabel, resolveItemLabel } from '../data';
import {
  StarXpIcon,
  PowerIcon,
  EnchantIcon,
  BackpackIcon,
  SparklesIcon,
  ShieldIcon,
  GildedIcon,
  PlusIcon,
} from '../icons/Icons';
import { CurrencySprite, ItemSprite } from './Sprites';
import {
  DIFFICULTY_LABELS,
  SLOT_LABELS,
  formatNumber,
  normalizeRarity,
  rarityBadgeClass,
  parseThreatNumber,
} from './uiHelpers';

interface OverviewTabProps {
  data: McdSaveData;
  onSetCurrency: (type: string, value: number) => void;
  onAddCurrency: (type: string, delta: number) => void;
  onSetLevel: (level: number) => void;
  onSetXp: (xp: number) => void;
  onSetPlayerName: (name: string) => void;
  onSetUnlockedDifficulty: (diff: McdDifficulty) => void;
  onSetSelectedDifficulty: (diff: McdDifficulty, threatLevel?: number) => void;
  onSetUnlockedThreat: (threat: number) => void;
  onInspectEquippedSlot: (slot: McdEquipmentSlot, itemIndex: number) => void;
  onRequestBatchUpgrade: (powerLevel: number, equippedOnly: boolean) => void;
  onRequestMaxEnchants: (equippedOnly: boolean) => void;
}

const KNOWN_DIFFICULTY_OPTIONS_LEGACY: McdDifficulty[] = ['DEFAULT', 'ADVENTURE', 'APOCALYPSE'];
const KNOWN_DIFFICULTY_OPTIONS_NUMERIC: McdDifficulty[] = [
  'Difficulty_1',
  'Difficulty_2',
  'Difficulty_3',
];

function getDiffOptionsForSave(data: McdSaveData): McdDifficulty[] {
  const sample =
    data.difficulties?.unlocked ??
    data.difficulties?.selected?.difficulty ??
    data.difficulties?.announced ??
    '';
  if (String(sample).startsWith('Difficulty_')) {
    return KNOWN_DIFFICULTY_OPTIONS_NUMERIC;
  }
  return KNOWN_DIFFICULTY_OPTIONS_LEGACY;
}

function getDiffLabel(diff?: string): string {
  if (!diff) return '未知';
  if (diff === 'Difficulty_1') return '默认 (I)';
  if (diff === 'Difficulty_2') return '冒险 (II)';
  if (diff === 'Difficulty_3') return '末日 (III)';
  return DIFFICULTY_LABELS[diff] ?? diff;
}

function getCurrencyPlateClass(type: string): string {
  const k = type.toLowerCase();
  if (k.includes('emerald')) return 'currency-card currency-card-emerald';
  if (k.includes('gold')) return 'currency-card currency-card-gold';
  if (k.includes('eye') || k.includes('ender')) return 'currency-card currency-card-eye';
  return 'currency-card';
}

export function OverviewTab({
  data,
  onSetCurrency,
  onAddCurrency,
  onSetLevel,
  onSetXp,
  onSetPlayerName,
  onSetUnlockedDifficulty,
  onSetSelectedDifficulty,
  onSetUnlockedThreat,
  onInspectEquippedSlot,
  onRequestBatchUpgrade,
  onRequestMaxEnchants,
}: OverviewTabProps) {
  const [targetPower, setTargetPower] = useState<number>(251);
  const [newCurrencyType, setNewCurrencyType] = useState('');

  const xp = typeof data.xp === 'number' ? data.xp : 0;
  const prog = xpProgress(xp);
  const heroPower = calculateHeroPower(data);
  const enchantSummary = getEnchantmentPointSummary(
    data,
    (id) => lookupEnchantment(id)?.tier === 'Powerful'
  );
  const equippedMap = getEquippedItems(data);
  const items = Array.isArray(data.items) ? data.items : [];
  const gildedCount = items.filter((it) => Boolean(it?.gilded || it?.netheriteEnchant)).length;
  const storageCount = Array.isArray(data.storageChestItems) ? data.storageChestItems.length : 0;
  const completedMissions = data.progress ? Object.keys(data.progress).length : 0;

  const existingCurrencies = getAllCurrencies(data);
  const seenKeys = new Set(existingCurrencies.map((c) => (c.type ?? '').toLowerCase()));
  const displayCurrencies = [
    ...existingCurrencies,
    ...(['Emerald', 'Gold', 'EyeOfEnder'] as const)
      .filter((t) => !seenKeys.has(t.toLowerCase()))
      .map((t) => ({ type: t, count: getCurrency(data, t) })),
  ];

  const diffOptions = getDiffOptionsForSave(data);
  const unlockedDiff = data.difficulties?.unlocked ?? diffOptions[0];
  const selectedDiff = data.difficulties?.selected?.difficulty ?? diffOptions[0];
  const currentThreat = parseThreatNumber(data.difficulties?.selected?.threatLevel);
  const unlockedThreat = parseThreatNumber(data.threatLevels?.unlocked);

  const handleAddCustomCurrency = () => {
    const trimmed = newCurrencyType.trim();
    if (!trimmed) return;
    onAddCurrency(trimmed, 100);
    setNewCurrencyType('');
  };

  const renderPedestalSlot = (slot: McdEquipmentSlot) => {
    const entry = equippedMap[slot];
    if (!entry) {
      return (
        <div key={slot} className="pedestal-slot is-empty">
          <div className="pedestal-slot-media">
            <ShieldIcon size={24} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
          </div>
          <div className="pedestal-slot-info">
            <span className="pedestal-slot-type">{SLOT_LABELS[slot] ?? slot}</span>
            <span className="pedestal-slot-name" style={{ color: 'var(--text-muted)' }}>
              空槽位
            </span>
          </div>
        </div>
      );
    }

    const meta = lookupItem(entry.item.type);
    const label = resolveItemLabel(entry.item.type);
    const rarity = normalizeRarity(entry.item.rarity ?? meta?.rarity);
    const pl = powerFromFloat(entry.item.power);
    const isGilded = Boolean(entry.item.gilded || entry.item.netheriteEnchant);
    const activeEnchants = Array.isArray(entry.item.enchantments)
      ? entry.item.enchantments.filter((e) => e && e.level > 0).length
      : 0;
    const totalChunks = Array.isArray(entry.item.enchantments)
      ? Math.min(3, Math.ceil(entry.item.enchantments.length / 3))
      : 0;

    return (
      <button
        key={slot}
        type="button"
        className={`pedestal-slot rarity-${rarity}`}
        onClick={() => onInspectEquippedSlot(slot, entry.index)}
        title={`点击编辑 ${label.nameZh}`}
      >
        <div className="pedestal-slot-media">
          <ItemSprite id={entry.item.type} category={meta?.category} size={56} eager />
        </div>
        <div className="pedestal-slot-info">
          <div className="pedestal-slot-top">
            <span className="pedestal-slot-type">{SLOT_LABELS[slot] ?? slot}</span>
            <span className="pedestal-slot-power">{pl}</span>
          </div>
          <div className="pedestal-slot-name" title={`${label.nameZh} (${entry.item.type})`}>
            {label.nameZh}
          </div>
          <div className="pedestal-slot-meta">
            <span className={rarityBadgeClass(rarity)} style={{ fontSize: 10, padding: '0 5px' }}>
              {rarity === 'Unique' ? '独特' : rarity === 'Rare' ? '稀有' : '普通'}
            </span>
            {isGilded && (
              <span className="badge badge-gold" style={{ fontSize: 9.5, padding: '0 4px' }}>
                <GildedIcon size={10} /> 镀金
              </span>
            )}
            {totalChunks > 0 && (
              <span className="enchant-pips" title={`已激活 ${activeEnchants} / ${totalChunks} 个附魔槽`}>
                {Array.from({ length: totalChunks }).map((_, i) => (
                  <span key={i} className={`enchant-pip${i < activeEnchants ? ' filled' : ''}`} />
                ))}
              </span>
            )}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="overview-grid">
      {/* Equipment Paper-Doll Pedestal Centerpiece */}
      <section className="altar-panel" aria-label="角色祭坛与出战装备">
        <div className="altar-top-grid">
          {/* Left Flank: Melee + Armor */}
          <div className="altar-flank">
            {renderPedestalSlot('MeleeGear')}
            {renderPedestalSlot('ArmorGear')}
          </div>

          {/* Center Altar Pedestal */}
          <div className="hero-pedestal-card">
            <div className="hero-pedestal-stage">
              <img
                src="./assets/character_pedestal.webp"
                alt=""
                aria-hidden="true"
                className="hero-pedestal-img"
                decoding="async"
              />
              <div className="hero-power-crest">
                <PowerIcon size={16} style={{ color: 'var(--emerald-bright)' }} />
                <span className="hero-power-label">战力</span>
                <span className="hero-power-num">{heroPower}</span>
              </div>
            </div>

            <div className="hero-pedestal-footer">
              <div className="hero-identity-row">
                <span className="hero-level-badge">
                  <StarXpIcon size={13} />
                  <span>Lv.{formatNumber(prog.level)}</span>
                </span>
                <input
                  type="text"
                  className="input"
                  style={{ padding: '5px 9px', fontSize: 13, fontWeight: 700 }}
                  value={data.name ?? ''}
                  placeholder="角色昵称 (name)"
                  onChange={(e) => onSetPlayerName(e.target.value)}
                  aria-label="角色名称"
                  id="input-hero-name"
                />
              </div>

              <div className="xp-bar-wrap">
                <div className="xp-bar-track">
                  <div
                    className="xp-bar-fill"
                    style={{ width: `${Math.round(prog.ratio * 100)}%` }}
                  />
                </div>
                <div className="xp-bar-meta tabular">
                  <span>经验 XP：{formatNumber(xp)}</span>
                  <span>
                    升级进度 {Math.round(prog.ratio * 100)}%
                    {typeof data.totalGearPower === 'number'
                      ? ` · 存档战力 ${
                          Number.isInteger(data.totalGearPower)
                            ? data.totalGearPower
                            : data.totalGearPower.toFixed(1)
                        }`
                      : ''}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Flank: Ranged + Enchantment Points Crystal */}
          <div className="altar-flank">
            {renderPedestalSlot('RangedGear')}
            <div className="enchant-crystal-card">
              <div className="crystal-head">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <EnchantIcon size={16} />
                  <span>可用附魔点数</span>
                </span>
                <span className="badge badge-gold">1 级 = 1 点</span>
              </div>
              <div
                className="crystal-value"
                style={{
                  color: enchantSummary.available < 0 ? 'var(--danger-bright)' : 'var(--gold-bright)',
                }}
              >
                {formatNumber(enchantSummary.available)}
              </div>
              <div className="crystal-meta tabular">
                总计 {formatNumber(enchantSummary.total)} · 已投入 {formatNumber(enchantSummary.spent)}
                {enchantSummary.spentStorage > 0
                  ? `（背包 ${formatNumber(enchantSummary.spentInventory)} + 仓库 ${formatNumber(enchantSummary.spentStorage)}）`
                  : ''}
              </div>
            </div>
          </div>
        </div>

        {/* Artifacts Bottom Row */}
        <div className="altar-artifacts-row">
          {renderPedestalSlot('HotbarSlot1')}
          {renderPedestalSlot('HotbarSlot2')}
          {renderPedestalSlot('HotbarSlot3')}
        </div>

        {/* Compact Stat Controls */}
        <div className="altar-hero-controls">
          <div className="stat-card">
            <div className="stat-head">
              <span>调整角色等级 / 经验</span>
              <StarXpIcon size={15} style={{ color: 'var(--gold-bright)' }} />
            </div>
            <div className="stat-control-row">
              <input
                type="number"
                className="input input-compact tabular"
                min={1}
                max={2980}
                value={prog.level}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (Number.isFinite(v) && v >= 1) onSetLevel(v);
                }}
                aria-label="修改角色等级"
                id="input-hero-level"
              />
              <button type="button" className="btn btn-xs" onClick={() => onSetLevel(prog.level + 10)}>
                +10 级
              </button>
              <button type="button" className="btn btn-xs" onClick={() => onSetXp(xp + 100000)}>
                +10万 XP
              </button>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-head">
              <span>背包物品统计</span>
              <BackpackIcon size={15} style={{ color: 'var(--rare-bright)' }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
              <span className="stat-value-sm">{items.length} 件</span>
              <span className="badge badge-gold">
                <GildedIcon size={11} /> 镀金 {gildedCount}
              </span>
              {storageCount > 0 && <span className="badge badge-rare">仓库 {storageCount} 件</span>}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-head">
              <span>战役通关进度</span>
              <ShieldIcon size={15} style={{ color: 'var(--emerald-bright)' }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
              <span className="stat-value-sm">{completedMissions} 关</span>
              <span className="badge badge-unique">{getDiffLabel(unlockedDiff)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Currency Vault Plates + Quick Boosts & Difficulty */}
      <div className="overview-two-col">
        <section className="panel" aria-label="货币管理">
          <div className="panel-header">
            <div className="panel-title">
              <CurrencySprite type="Emerald" size={20} />
              <span>货币金库</span>
            </div>
            <span className="badge">{displayCurrencies.length} 项</span>
          </div>
          <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="currency-grid">
              {displayCurrencies.map((c) => {
                const info = resolveCurrencyLabel(c.type);
                const count = typeof c.count === 'number' ? c.count : 0;
                return (
                  <div key={c.type} className={getCurrencyPlateClass(c.type)}>
                    <div className="currency-card-head">
                      <div className="currency-well">
                        <CurrencySprite type={c.type} size={30} />
                      </div>
                      <div className="currency-title-col">
                        <span className="currency-name">{info.nameZh}</span>
                        <span className="currency-type-tag">{c.type}</span>
                      </div>
                    </div>
                    <input
                      type="number"
                      className="input tabular"
                      style={{ fontSize: 15, fontWeight: 700 }}
                      min={0}
                      max={999999999}
                      value={count}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        onSetCurrency(c.type, Number.isFinite(v) ? v : 0);
                      }}
                      aria-label={`${info.nameZh} 数量`}
                    />
                    <div className="currency-quick-btns">
                      <button type="button" className="btn btn-xs" onClick={() => onAddCurrency(c.type, 1000)}>
                        +1,000
                      </button>
                      <button type="button" className="btn btn-xs" onClick={() => onAddCurrency(c.type, 10000)}>
                        +10,000
                      </button>
                      <button type="button" className="btn btn-xs" onClick={() => onSetCurrency(c.type, 0)}>
                        清零
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="toolbar-row" style={{ marginTop: 2 }}>
              <input
                type="text"
                className="input"
                style={{ maxWidth: 230 }}
                placeholder="添加自定义货币 ID..."
                value={newCurrencyType}
                onChange={(e) => setNewCurrencyType(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddCustomCurrency();
                }}
              />
              <button
                type="button"
                className="btn btn-sm"
                onClick={handleAddCustomCurrency}
                disabled={!newCurrencyType.trim()}
              >
                <PlusIcon size={14} />
                <span>添加货币</span>
              </button>
            </div>
          </div>
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="panel" aria-label="快捷强化预设">
            <div className="panel-header">
              <div className="panel-title">
                <SparklesIcon size={16} style={{ color: 'var(--gold-bright)' }} />
                <span>快捷强化（支持撤销）</span>
              </div>
            </div>
            <div className="panel-body boost-grid">
              <div className="boost-row">
                <div className="boost-row-label">
                  <span className="boost-row-title">快速补充资源</span>
                  <span className="boost-row-desc">一键增加常用营地货币</span>
                </div>
                <div className="boost-controls">
                  <button
                    type="button"
                    className="btn btn-sm btn-emerald"
                    onClick={() => onAddCurrency('Emerald', 10000)}
                  >
                    +10,000 绿宝石
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-gold"
                    onClick={() => onAddCurrency('Gold', 1000)}
                  >
                    +1,000 黄金
                  </button>
                </div>
              </div>

              <div className="boost-row">
                <div className="boost-row-label">
                  <span className="boost-row-title">装备战力一键同步</span>
                  <span className="boost-row-desc">常规上限 251（高塔最高 263）</span>
                </div>
                <div className="boost-controls">
                  <input
                    type="number"
                    className="input input-compact tabular"
                    min={1}
                    max={500}
                    value={targetPower}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (Number.isFinite(v)) setTargetPower(Math.max(1, v));
                    }}
                    aria-label="目标战力"
                  />
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onRequestBatchUpgrade(targetPower, true)}
                  >
                    仅已装备
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-gold"
                    onClick={() => onRequestBatchUpgrade(targetPower, false)}
                  >
                    全部装备
                  </button>
                </div>
              </div>

              <div className="boost-row">
                <div className="boost-row-label">
                  <span className="boost-row-title">已激活附魔升至 3 级</span>
                  <span className="boost-row-desc">同时更新 investedPoints 并保留镀金槽</span>
                </div>
                <div className="boost-controls">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onRequestMaxEnchants(true)}
                  >
                    已装备满级
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onRequestMaxEnchants(false)}
                  >
                    全部满级
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="panel" aria-label="难度与威胁等级">
            <div className="panel-header">
              <div className="panel-title">
                <ShieldIcon size={16} style={{ color: 'var(--unique-bright)' }} />
                <span>难度与末日威胁等级</span>
              </div>
            </div>
            <div className="panel-body boost-grid">
              <div className="inspector-section">
                <div className="inspector-label">
                  <span>已解锁最高难度</span>
                  <span className="badge badge-unique">{getDiffLabel(unlockedDiff)}</span>
                </div>
                <div className="segmented">
                  {diffOptions.map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`seg-btn${unlockedDiff === d ? ' active-Unique' : ''}`}
                      onClick={() => onSetUnlockedDifficulty(d)}
                    >
                      {getDiffLabel(d)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="inspector-section">
                <div className="inspector-label">
                  <span>当前选中难度</span>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {selectedDiff}
                  </span>
                </div>
                <div className="segmented">
                  {diffOptions.map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`seg-btn${selectedDiff === d ? ' active-Rare' : ''}`}
                      onClick={() => onSetSelectedDifficulty(d)}
                    >
                      {getDiffLabel(d)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="power-control-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div className="inspector-section">
                  <label className="inspector-label" htmlFor="input-selected-threat">
                    <span>当前威胁等级</span>
                  </label>
                  <input
                    id="input-selected-threat"
                    type="number"
                    className="input tabular"
                    min={0}
                    max={25}
                    value={currentThreat}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (Number.isFinite(v)) {
                        onSetSelectedDifficulty(selectedDiff, Math.max(0, v));
                      }
                    }}
                  />
                </div>
                <div className="inspector-section">
                  <label className="inspector-label" htmlFor="input-unlocked-threat">
                    <span>已解锁威胁等级</span>
                  </label>
                  <input
                    id="input-unlocked-threat"
                    type="number"
                    className="input tabular"
                    min={0}
                    max={25}
                    value={unlockedThreat}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (Number.isFinite(v)) {
                        onSetUnlockedThreat(Math.max(0, v));
                      }
                    }}
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
