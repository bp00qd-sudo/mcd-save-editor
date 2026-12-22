import { useEffect, useState } from 'react';
import {
  ENCHANT_CHOICES_PER_CHUNK,
  enchantmentPointCost,
  powerFromFloat,
  powerToFloat,
  type McdEnchantment,
  type McdEquipmentSlot,
  type McdItem,
  type McdRarity,
} from '../core';
import {
  DEFAULT_ENCHANTMENTS_BY_CATEGORY,
  lookupEnchantment,
  lookupItem,
  resolveEnchantmentLabel,
  resolveItemLabel,
  type EnchantmentSlot,
  type ItemCategory,
} from '../data';
import {
  CloseIcon,
  CopyIcon,
  TrashIcon,
  GildedIcon,
  GiftIcon,
  PlusIcon,
  CodeIcon,
  SparklesIcon,
  CheckIcon,
} from '../icons/Icons';
import { EnchantSprite, ItemSprite } from './Sprites';
import {
  RARITY_LABELS,
  inferSlotOptionsForCategory,
  normalizeRarity,
  rarityBadgeClass,
} from './uiHelpers';
import { ItemPickerModal } from './ItemPickerModal';
import { EnchantmentPickerModal } from './EnchantmentPickerModal';
import { BufferedNumberInput, BufferedRange } from './BufferedInputs';

interface ItemInspectorProps {
  item: McdItem;
  itemIndex: number;
  showCloseButton?: boolean;
  onClose?: () => void;
  onUpdateItem: (index: number, patch: Partial<McdItem>) => void;
  onReplaceItemRaw: (index: number, nextItem: McdItem) => void;
  onEquip: (index: number, slot: McdEquipmentSlot) => void;
  onUnequip: (index: number) => void;
  onDuplicate: (index: number) => void;
  onDelete: (index: number) => void;
  onUpdateEnchantSlot: (index: number, enchantIndex: number, patch: Partial<McdEnchantment>) => void;
  onAddEnchantChunk: (index: number, defaultIds?: readonly string[]) => void;
  onRemoveEnchantChunk: (index: number, chunkIndex: number) => void;
  onSetGilded: (index: number, enchantId: string, level: number) => void;
  onRemoveGilded: (index: number) => void;
  onNotify: (kind: 'success' | 'warning' | 'error' | 'info', msg: string) => void;
}

const ROMAN_NUMERALS = ['', 'I', 'II', 'III'] as const;

export function ItemInspector({
  item,
  itemIndex,
  showCloseButton = false,
  onClose,
  onUpdateItem,
  onReplaceItemRaw,
  onEquip,
  onUnequip,
  onDuplicate,
  onDelete,
  onUpdateEnchantSlot,
  onAddEnchantChunk,
  onRemoveEnchantChunk,
  onSetGilded,
  onRemoveGilded,
  onNotify,
}: ItemInspectorProps) {
  const [itemPickerOpen, setItemPickerOpen] = useState(false);
  const [enchantPickerTarget, setEnchantPickerTarget] = useState<
    { mode: 'gilded' } | { mode: 'slot'; enchantIndex: number } | null
  >(null);
  const [showRawJson, setShowRawJson] = useState(false);
  const [rawText, setRawText] = useState('');
  const [rawError, setRawError] = useState<string | null>(null);
  const [previewPowerLevel, setPreviewPowerLevel] = useState<number | null>(null);

  useEffect(() => {
    setRawText(JSON.stringify(item, null, 2));
    setRawError(null);
  }, [item, itemIndex]);

  useEffect(() => {
    setPreviewPowerLevel(null);
  }, [itemIndex, item.power]);

  const meta = lookupItem(item.type);
  const label = resolveItemLabel(item.type);
  const rarity = normalizeRarity(item.rarity ?? meta?.rarity);
  const category: ItemCategory | undefined = meta?.category;
  const displayPower = powerFromFloat(item.power);
  const activePowerLevel = previewPowerLevel ?? displayPower;
  const activePowerFloat = previewPowerLevel !== null ? powerToFloat(previewPowerLevel) : item.power;
  const slotOptions = inferSlotOptionsForCategory(category);
  const isGilded = Boolean(item.gilded || item.netheriteEnchant);
  const gildedEnchant =
    item.netheriteEnchant && typeof item.netheriteEnchant === 'object' ? item.netheriteEnchant : null;
  const gildedMeta = gildedEnchant ? lookupEnchantment(gildedEnchant.id) : undefined;
  const gildedLabel = gildedEnchant ? resolveEnchantmentLabel(gildedEnchant.id) : null;

  const enchantList = Array.isArray(item.enchantments) ? item.enchantments : [];
  const chunkCount = Math.ceil(enchantList.length / ENCHANT_CHOICES_PER_CHUNK);
  const enchantSlotFilter: EnchantmentSlot | 'all' =
    category === 'melee' || category === 'ranged' || category === 'armor' ? category : 'all';

  const investedTotal = enchantList.reduce((sum, e) => {
    if (!e || e.level <= 0) return sum;
    const isPow = lookupEnchantment(e.id)?.tier === 'Powerful';
    return (
      sum +
      (typeof e.investedPoints === 'number'
        ? e.investedPoints
        : enchantmentPointCost(e.level, isPow, gildedEnchant !== null))
    );
  }, 0);

  const handleApplyRawItem = () => {
    try {
      const parsed = JSON.parse(rawText) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setRawError('物品 JSON 必须是对象');
        return;
      }
      onReplaceItemRaw(itemIndex, parsed as McdItem);
      setRawError(null);
      onNotify('success', '已应用单项原始 JSON 修改');
    } catch (err) {
      setRawError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleGildedToggle = () => {
    if (isGilded) {
      onRemoveGilded(itemIndex);
    } else {
      const fallback = DEFAULT_ENCHANTMENTS_BY_CATEGORY[category ?? 'melee'][0] ?? 'CriticalHit';
      onSetGilded(itemIndex, fallback, 3);
    }
  };

  return (
    <div className="inspector-content">
      {/* Dramatic Floating Sprite Showcase Header */}
      <div className={`inspector-showcase rarity-${rarity}`}>
        {showCloseButton && onClose && (
          <button
            type="button"
            className="btn btn-ghost btn-icon inspector-close-btn"
            onClick={onClose}
            aria-label="关闭详情面板"
          >
            <CloseIcon size={18} />
          </button>
        )}

        <div className="inspector-pedestal">
          <ItemSprite id={item.type} category={category} size={98} eager />
        </div>

        <div>
          <div className="inspector-name">{label.nameZh}</div>
          <div className="inspector-subtitle">
            {label.matched ? `${label.nameEn} · ` : ''}
            <span className="mono">{item.type}</span>
          </div>
        </div>

        <div className="inspector-meta-row">
          <span className={rarityBadgeClass(rarity)}>{RARITY_LABELS[rarity]}</span>
          <span className="badge mono tabular">战力 {activePowerLevel}</span>
          {isGilded && (
            <span className="badge badge-gold">
              <GildedIcon size={11} /> 镀金
            </span>
          )}
          {item.gifted && (
            <span className="badge badge-rare">
              <GiftIcon size={11} /> 礼物
            </span>
          )}
        </div>
      </div>

      <div className="inspector-body">
        {/* Item Type Change */}
        <div className="inspector-section">
          <div className="inspector-label">
            <span>物品类型 (type)</span>
            <button
              type="button"
              className="btn btn-xs"
              onClick={() => setItemPickerOpen(true)}
              id="btn-change-item-type"
            >
              <SparklesIcon size={12} /> 检索图鉴更换
            </button>
          </div>
          <input
            type="text"
            className="input mono"
            value={item.type}
            onChange={(e) => onUpdateItem(itemIndex, { type: e.target.value })}
            aria-label="物品内部 ID"
          />
        </div>

        {/* Power Level Slider + Exact Float (widened so 15-digit UE4 floats don't clip) */}
        <div className="inspector-section">
          <div className="inspector-label">
            <span>装备战力等级</span>
            <span className="mono tabular" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              原始 float: {Number(activePowerFloat).toFixed(4)}
            </span>
          </div>
          <div className="power-control-grid">
            <BufferedRange
              className="range"
              min={1}
              max={263}
              value={Math.min(263, Math.max(1, displayPower))}
              onPreviewChange={setPreviewPowerLevel}
              onCommit={(pl) => {
                onUpdateItem(itemIndex, { power: powerToFloat(pl) });
              }}
              aria-label="调整战力等级滑块"
            />
            <BufferedNumberInput
              className="input tabular"
              style={{ textAlign: 'right', fontWeight: 700 }}
              min={1}
              max={999}
              integer
              value={activePowerLevel}
              onCommit={(pl) => {
                onUpdateItem(itemIndex, { power: powerToFloat(pl) });
              }}
              aria-label="输入战力等级"
            />
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            {[113, 251, 263].map((preset) => (
              <button
                key={preset}
                type="button"
                className="btn btn-xs"
                onClick={() => onUpdateItem(itemIndex, { power: powerToFloat(preset) })}
              >
                {preset} 战力
              </button>
            ))}
            <BufferedNumberInput
              step="0.01"
              className="input mono tabular"
              style={{ width: 168, maxWidth: '100%', padding: '3px 7px', fontSize: 11, marginLeft: 'auto' }}
              clamp={false}
              validate={(f) => f > 0}
              value={activePowerFloat}
              onCommit={(f) => {
                onUpdateItem(itemIndex, { power: f });
              }}
              title="直接编辑底层 float power 数值"
              aria-label="底层 power 浮点数"
            />
          </div>
        </div>

        {/* Rarity Selector */}
        <div className="inspector-section">
          <div className="inspector-label">
            <span>稀有度 (rarity)</span>
          </div>
          <div className="segmented">
            {(['Common', 'Rare', 'Unique'] as McdRarity[]).map((r) => (
              <button
                key={r}
                type="button"
                className={`seg-btn${rarity === r ? ` active-${r}` : ''}`}
                onClick={() => onUpdateItem(itemIndex, { rarity: r })}
              >
                {RARITY_LABELS[r]}
              </button>
            ))}
          </div>
        </div>

        {/* Equipment Slot & Flags */}
        <div className="inspector-section">
          <div className="inspector-label">
            <span>装备槽位与标记</span>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <select
              className="select"
              style={{ flex: 1, minWidth: 140 }}
              value={item.equipmentSlot ?? ''}
              onChange={(e) => {
                const next = e.target.value;
                if (!next) onUnequip(itemIndex);
                else onEquip(itemIndex, next as McdEquipmentSlot);
              }}
              aria-label="装备槽位"
            >
              <option value="">未装备（放入背包）</option>
              {slotOptions.map((opt) => (
                <option key={opt.slot} value={opt.slot}>
                  装备到：{opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="toggle-grid">
            <button
              type="button"
              className={`toggle-pill${isGilded ? ' active-gold' : ''}`}
              onClick={handleGildedToggle}
            >
              <GildedIcon size={13} />
              <span>镀金 {isGilded ? '已开启' : '未开启'}</span>
            </button>
            <button
              type="button"
              className={`toggle-pill${item.gifted ? ' active-emerald' : ''}`}
              onClick={() => onUpdateItem(itemIndex, { gifted: !item.gifted })}
            >
              <GiftIcon size={13} />
              <span>礼物 {item.gifted ? '是' : '否'}</span>
            </button>
            {'markedNew' in item && (
              <button
                type="button"
                className={`toggle-pill${item.markedNew ? ' active-emerald' : ''}`}
                onClick={() => onUpdateItem(itemIndex, { markedNew: !item.markedNew })}
              >
                <span>新物品标记</span>
              </button>
            )}
            {'upgraded' in item && (
              <button
                type="button"
                className={`toggle-pill${item.upgraded ? ' active-emerald' : ''}`}
                onClick={() => onUpdateItem(itemIndex, { upgraded: !item.upgraded })}
              >
                <span>已升级标记</span>
              </button>
            )}
          </div>
        </div>

        {/* Gilded (netheriteEnchant) */}
        {(isGilded || gildedEnchant) && (
          <>
            <div className="inspector-divider" />
            <div className="inspector-section">
              <div className="inspector-label">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--gold-bright)' }}>
                  <GildedIcon size={14} /> 镀金附魔 (netheriteEnchant)
                </span>
                <button
                  type="button"
                  className="btn btn-xs btn-danger"
                  onClick={() => onRemoveGilded(itemIndex)}
                >
                  移除镀金
                </button>
              </div>
              {gildedEnchant ? (
                <div className="enchant-slot-row invested">
                  <button
                    type="button"
                    className="enchant-pick-btn"
                    onClick={() => setEnchantPickerTarget({ mode: 'gilded' })}
                    title={gildedMeta?.descZh ?? '点击更换镀金附魔'}
                  >
                    <div
                      className={`enchant-diamond-socket is-invested${
                        gildedMeta?.tier === 'Powerful' ? ' tier-powerful' : ''
                      }`}
                    >
                      <EnchantSprite id={gildedEnchant.id} size={26} />
                      {gildedEnchant.level > 0 && (
                        <span className="enchant-tier-num">
                          {ROMAN_NUMERALS[gildedEnchant.level] ?? gildedEnchant.level}
                        </span>
                      )}
                    </div>
                    <div className="enchant-pick-text">
                      <span className="enchant-pick-name">
                        <span>{gildedLabel?.nameZh ?? gildedEnchant.id}</span>
                        {gildedMeta && (
                          <span
                            className={gildedMeta.tier === 'Powerful' ? 'badge badge-gold' : 'badge badge-common'}
                            style={{ fontSize: 9, padding: '0 4px' }}
                          >
                            {gildedMeta.tier === 'Powerful' ? '强力' : '普通'}
                          </span>
                        )}
                      </span>
                      <span className="enchant-pick-id">
                        {gildedEnchant.id}（点击更换）
                      </span>
                    </div>
                  </button>
                  <div className="level-btns">
                    {[1, 2, 3].map((lv) => (
                      <button
                        key={lv}
                        type="button"
                        className={`lvl-btn${gildedEnchant.level === lv ? ' active' : ''}`}
                        onClick={() => onSetGilded(itemIndex, gildedEnchant.id, lv)}
                      >
                        {lv}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-gold"
                  onClick={() => setEnchantPickerTarget({ mode: 'gilded' })}
                >
                  <PlusIcon size={13} /> 选择镀金附魔词条
                </button>
              )}
            </div>
          </>
        )}

        {/* Enchantment Slots (3 chunks × 3 choices) */}
        {category !== 'artifact' && (
          <>
            <div className="inspector-divider" />
            <div className="inspector-section">
              <div className="inspector-label">
                <span>附魔槽位（已投入 {investedTotal} 点）</span>
                {chunkCount < 3 && (
                  <button
                    type="button"
                    className="btn btn-xs btn-emerald"
                    onClick={() =>
                      onAddEnchantChunk(
                        itemIndex,
                        DEFAULT_ENCHANTMENTS_BY_CATEGORY[category ?? 'melee']
                      )
                    }
                  >
                    <PlusIcon size={12} /> 添加槽位
                  </button>
                )}
              </div>

              {chunkCount === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '10px 0' }}>
                  该物品暂无附魔槽位，点击上方「添加槽位」可添加 3 选 1 附魔组。
                </div>
              ) : (
                <div className="enchant-chunks">
                  {Array.from({ length: chunkCount }).map((_, chunkIdx) => {
                    const start = chunkIdx * ENCHANT_CHOICES_PER_CHUNK;
                    const slice = enchantList.slice(start, start + ENCHANT_CHOICES_PER_CHUNK);
                    return (
                      <div key={chunkIdx} className="enchant-chunk-card">
                        <div className="enchant-chunk-head">
                          <span>槽位 #{chunkIdx + 1}（三选一）</span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            style={{ color: '#f28b87' }}
                            onClick={() => onRemoveEnchantChunk(itemIndex, chunkIdx)}
                            title="移除该附魔槽位"
                          >
                            <TrashIcon size={11} /> 移除
                          </button>
                        </div>
                        {slice.map((enc, localIdx) => {
                          const globalIdx = start + localIdx;
                          const eMeta = lookupEnchantment(enc.id);
                          const eLabel = resolveEnchantmentLabel(enc.id);
                          const isPowerful = eMeta?.tier === 'Powerful';
                          const invested = enc.level > 0;
                          return (
                            <div
                              key={globalIdx}
                              className={`enchant-slot-row${invested ? ' invested' : ''}`}
                            >
                              <button
                                type="button"
                                className="enchant-pick-btn"
                                onClick={() =>
                                  setEnchantPickerTarget({ mode: 'slot', enchantIndex: globalIdx })
                                }
                                title={eMeta?.descZh ?? '点击更换附魔'}
                              >
                                <div
                                  className={`enchant-diamond-socket${
                                    isPowerful ? ' tier-powerful' : ''
                                  }${invested ? ' is-invested' : ''}`}
                                >
                                  <EnchantSprite id={enc.id} size={26} />
                                  {invested && (
                                    <span className="enchant-tier-num">
                                      {ROMAN_NUMERALS[enc.level] ?? enc.level}
                                    </span>
                                  )}
                                </div>
                                <div className="enchant-pick-text">
                                  <span className="enchant-pick-name">
                                    <span>{eLabel.nameZh}</span>
                                    {eMeta && (
                                      <span
                                        className={isPowerful ? 'badge badge-gold' : 'badge badge-common'}
                                        style={{ fontSize: 9, padding: '0 4px' }}
                                      >
                                        {isPowerful ? '强力' : '普通'}
                                      </span>
                                    )}
                                  </span>
                                  <span className="enchant-pick-id">
                                    {enc.id}
                                    {invested && typeof enc.investedPoints === 'number'
                                      ? ` · ${enc.investedPoints} 点`
                                      : ''}
                                  </span>
                                </div>
                              </button>
                              <div className="level-btns">
                                {[0, 1, 2, 3].map((lv) => {
                                  const isActive = (enc.level ?? 0) === lv;
                                  return (
                                    <button
                                      key={lv}
                                      type="button"
                                      className={`lvl-btn${
                                        isActive ? (lv === 0 ? ' active-zero' : ' active') : ''
                                      }`}
                                      onClick={() =>
                                        onUpdateEnchantSlot(itemIndex, globalIdx, {
                                          level: lv,
                                          investedPoints: enchantmentPointCost(
                                            lv,
                                            isPowerful,
                                            gildedEnchant !== null
                                          ),
                                        })
                                      }
                                      title={`设为 ${lv} 级`}
                                    >
                                      {lv}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        <div className="inspector-divider" />

        {/* Actions Footer */}
        <div className="inspector-footer-actions">
          <button type="button" className="btn btn-sm" onClick={() => onDuplicate(itemIndex)}>
            <CopyIcon size={13} /> 复制物品
          </button>
          <button
            type="button"
            className={`btn btn-sm${showRawJson ? ' btn-gold' : ''}`}
            onClick={() => setShowRawJson((v) => !v)}
          >
            <CodeIcon size={13} /> {showRawJson ? '隐藏 JSON' : '单项 JSON'}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            style={{ marginLeft: 'auto' }}
            onClick={() => onDelete(itemIndex)}
          >
            <TrashIcon size={13} /> 删除
          </button>
        </div>

        {/* Toggleable per-item Raw JSON */}
        {showRawJson && (
          <div className="inspector-section">
            <textarea
              className="textarea mono"
              style={{ minHeight: 190, fontSize: 11.5, lineHeight: 1.5 }}
              spellCheck={false}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              aria-label="当前物品原始 JSON"
            />
            {rawError && (
              <div style={{ fontSize: 11, color: 'var(--danger-bright)', fontFamily: 'var(--font-mono)' }}>
                {rawError}
              </div>
            )}
            <button type="button" className="btn btn-xs btn-emerald" onClick={handleApplyRawItem}>
              <CheckIcon size={12} /> 应用物品 JSON
            </button>
          </div>
        )}
      </div>

      {/* Picker Modals */}
      <ItemPickerModal
        open={itemPickerOpen}
        title="更换物品类型"
        currentId={item.type}
        initialCategory={category ?? 'all'}
        onSelect={(newId, defaultRarity) => {
          onUpdateItem(itemIndex, {
            type: newId,
            ...(defaultRarity ? { rarity: defaultRarity } : {}),
          });
        }}
        onClose={() => setItemPickerOpen(false)}
      />

      <EnchantmentPickerModal
        open={enchantPickerTarget !== null}
        title={enchantPickerTarget?.mode === 'gilded' ? '选择镀金附魔' : '选择槽位附魔'}
        currentId={
          enchantPickerTarget?.mode === 'gilded'
            ? gildedEnchant?.id
            : enchantPickerTarget
              ? enchantList[enchantPickerTarget.enchantIndex]?.id
              : undefined
        }
        initialSlot={enchantSlotFilter}
        onSelect={(newId, tier) => {
          if (!enchantPickerTarget) return;
          if (enchantPickerTarget.mode === 'gilded') {
            onSetGilded(itemIndex, newId, gildedEnchant?.level || 3);
          } else {
            const existingLevel = enchantList[enchantPickerTarget.enchantIndex]?.level ?? 0;
            onUpdateEnchantSlot(itemIndex, enchantPickerTarget.enchantIndex, {
              id: newId,
              investedPoints: enchantmentPointCost(
                existingLevel,
                tier === 'Powerful',
                gildedEnchant !== null
              ),
            });
          }
        }}
        onClose={() => setEnchantPickerTarget(null)}
      />
    </div>
  );
}
