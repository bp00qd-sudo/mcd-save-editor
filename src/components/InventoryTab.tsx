import { useEffect, useMemo, useState } from 'react';
import {
  EQUIPMENT_SLOTS,
  getEquippedItems,
  powerFromFloat,
  type McdEnchantment,
  type McdEquipmentSlot,
  type McdItem,
  type McdSaveData,
} from '../core';
import { lookupItem, resolveItemLabel, type ItemCategory, type ItemRarity } from '../data';
import {
  SearchIcon,
  PlusIcon,
  GildedIcon,
  GiftIcon,
  ShieldIcon,
  BackpackIcon,
} from '../icons/Icons';
import { ItemSprite } from './Sprites';
import {
  CATEGORY_LABELS,
  RARITY_LABELS,
  SLOT_LABELS,
  normalizeRarity,
  rarityBadgeClass,
} from './uiHelpers';
import { ItemInspector } from './ItemInspector';
import { ItemPickerModal } from './ItemPickerModal';

type SortKey = 'order' | 'power-desc' | 'power-asc' | 'rarity' | 'name';

const RARITY_RANK: Record<string, number> = {
  Unique: 3,
  Rare: 2,
  Common: 1,
};

interface InventoryTabProps {
  data: McdSaveData;
  selectedIndex: number | null;
  onSelectIndex: (index: number | null) => void;
  onAddItemFromCatalog: (id: string, rarity?: ItemRarity, category?: ItemCategory) => void;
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

export function InventoryTab({
  data,
  selectedIndex,
  onSelectIndex,
  onAddItemFromCatalog,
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
}: InventoryTabProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ItemCategory | 'all'>('all');
  const [rarityFilter, setRarityFilter] = useState<ItemRarity | 'all'>('all');
  const [gildedOnly, setGildedOnly] = useState(false);
  const [equippedOnly, setEquippedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('order');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [isNarrow, setIsNarrow] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1080
  );

  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 1080);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const items = Array.isArray(data.items) ? data.items : [];
  const storageChestCount = Array.isArray(data.storageChestItems) ? data.storageChestItems.length : 0;
  const equippedMap = getEquippedItems(data);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items
      .map((item, index) => {
        const meta = lookupItem(item.type);
        const label = resolveItemLabel(item.type);
        const rarity = normalizeRarity(item.rarity ?? meta?.rarity);
        const isGilded = Boolean(item.gilded || item.netheriteEnchant);
        return {
          item,
          index,
          meta,
          label,
          rarity,
          category: meta?.category,
          isGilded,
          powerLevel: powerFromFloat(item.power),
        };
      })
      .filter((entry) => {
        if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
        if (rarityFilter !== 'all' && entry.rarity !== rarityFilter) return false;
        if (gildedOnly && !entry.isGilded) return false;
        if (equippedOnly && !entry.item.equipmentSlot) return false;
        if (q) {
          const hay = `${entry.label.nameZh} ${entry.label.nameEn} ${entry.item.type}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'power-desc':
          return b.item.power - a.item.power || a.index - b.index;
        case 'power-asc':
          return a.item.power - b.item.power || a.index - b.index;
        case 'rarity':
          return (
            (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0) ||
            b.item.power - a.item.power
          );
        case 'name':
          return a.label.nameZh.localeCompare(b.label.nameZh, 'zh-CN');
        case 'order':
        default:
          return a.index - b.index;
      }
    });

    return list;
  }, [items, query, categoryFilter, rarityFilter, gildedOnly, equippedOnly, sortBy]);

  const selectedItem =
    selectedIndex !== null && selectedIndex >= 0 && selectedIndex < items.length
      ? items[selectedIndex]
      : null;

  const inspectorNode =
    selectedItem && selectedIndex !== null ? (
      <ItemInspector
        item={selectedItem}
        itemIndex={selectedIndex}
        showCloseButton={isNarrow}
        onClose={() => onSelectIndex(null)}
        onUpdateItem={onUpdateItem}
        onReplaceItemRaw={onReplaceItemRaw}
        onEquip={onEquip}
        onUnequip={onUnequip}
        onDuplicate={onDuplicate}
        onDelete={onDelete}
        onUpdateEnchantSlot={onUpdateEnchantSlot}
        onAddEnchantChunk={onAddEnchantChunk}
        onRemoveEnchantChunk={onRemoveEnchantChunk}
        onSetGilded={onSetGilded}
        onRemoveGilded={onRemoveGilded}
        onNotify={onNotify}
      />
    ) : null;

  return (
    <div className="inventory-view">
      {storageChestCount > 0 && (
        <div
          className="validation-bar"
          style={{
            marginBottom: 0,
            background: 'var(--rare-soft)',
            borderColor: 'var(--rare-border)',
            color: '#9de5e1',
          }}
        >
          <span>
            检测到储物箱仓库（<code>storageChestItems</code>）中有 <strong>{storageChestCount}</strong> 件物品，
            其已投入附魔点已计入总消耗，导出时将完整保留（如需编辑可在「原始 JSON」中查看）。
          </span>
        </div>
      )}

      {/* Equipped Loadout Band */}
      <section className="loadout-band" aria-label="已装备槽位">
        <div className="loadout-band-title">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ShieldIcon size={14} style={{ color: 'var(--emerald-bright)' }} />
            <span>已装备栏位</span>
          </span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            点击快速选中并编辑详情
          </span>
        </div>
        <div className="mini-loadout-grid">
          {EQUIPMENT_SLOTS.map((slot) => {
            const entry = equippedMap[slot];
            if (!entry) {
              return (
                <div key={slot} className="mini-slot is-empty">
                  <div className="mini-slot-label">
                    <span>{SLOT_LABELS[slot] ?? slot}</span>
                  </div>
                  <div className="mini-slot-name" style={{ color: 'var(--text-muted)' }}>
                    空槽位
                  </div>
                </div>
              );
            }
            const meta = lookupItem(entry.item.type);
            const label = resolveItemLabel(entry.item.type);
            const rarity = normalizeRarity(entry.item.rarity ?? meta?.rarity);
            const isSelected = selectedIndex === entry.index;
            return (
              <button
                key={slot}
                type="button"
                className={`mini-slot rarity-${rarity}${isSelected ? ' is-selected' : ''}`}
                onClick={() => onSelectIndex(entry.index)}
              >
                <div className="mini-slot-label">
                  <span>{SLOT_LABELS[slot] ?? slot}</span>
                  <span className="mono tabular" style={{ color: 'var(--text-primary)', fontWeight: 800 }}>
                    {powerFromFloat(entry.item.power)}
                  </span>
                </div>
                <div className="mini-slot-sprite">
                  <ItemSprite id={entry.item.type} category={meta?.category} size={52} eager />
                </div>
                <div className="mini-slot-name" title={`${label.nameZh} (${entry.item.type})`}>
                  {label.nameZh}
                </div>
                <div className="mini-slot-meta">
                  <span>{RARITY_LABELS[rarity]}</span>
                  {(entry.item.gilded || entry.item.netheriteEnchant) && (
                    <GildedIcon size={11} style={{ color: 'var(--gold-bright)' }} />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <section className="toolbar-panel" aria-label="背包筛选与操作">
        <div className="toolbar-row">
          <div className="search-box">
            <SearchIcon size={15} className="search-box-icon" />
            <input
              type="text"
              className="input"
              placeholder="搜索装备中文名、英文名或内部 ID..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              id="inventory-search-input"
            />
          </div>

          <select
            className="select toolbar-select"
            value={rarityFilter}
            onChange={(e) => setRarityFilter(e.target.value as ItemRarity | 'all')}
            aria-label="按稀有度筛选"
          >
            <option value="all">全部稀有度</option>
            <option value="Unique">独特 (Unique)</option>
            <option value="Rare">稀有 (Rare)</option>
            <option value="Common">普通 (Common)</option>
          </select>

          <select
            className="select toolbar-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="排序方式"
          >
            <option value="order">默认顺序</option>
            <option value="power-desc">战力从高到低</option>
            <option value="power-asc">战力从低到高</option>
            <option value="rarity">按稀有度</option>
            <option value="name">按名称排序</option>
          </select>

          <button
            type="button"
            className="btn btn-sm btn-emerald"
            onClick={() => setAddModalOpen(true)}
            id="btn-add-item"
          >
            <PlusIcon size={15} />
            <span>新增物品</span>
          </button>
        </div>

        <div className="toolbar-row" style={{ justifyContent: 'space-between' }}>
          <div className="filter-chip-group">
            {(['all', 'melee', 'ranged', 'armor', 'artifact'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`chip-btn${categoryFilter === cat ? ' active' : ''}`}
                onClick={() => setCategoryFilter(cat)}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
            <button
              type="button"
              className={`chip-btn${gildedOnly ? ' active-gold' : ''}`}
              onClick={() => setGildedOnly((v) => !v)}
            >
              <GildedIcon size={12} /> 仅镀金
            </button>
            <button
              type="button"
              className={`chip-btn${equippedOnly ? ' active' : ''}`}
              onClick={() => setEquippedOnly((v) => !v)}
            >
              仅已装备
            </button>
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            显示 {filteredItems.length} / {items.length} 件
          </span>
        </div>
      </section>

      {/* Split Master-Detail */}
      <div className="inventory-split">
        <div>
          {filteredItems.length === 0 ? (
            <div className="empty-state">
              <BackpackIcon size={28} />
              <p>没有符合筛选条件的装备</p>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setQuery('');
                  setCategoryFilter('all');
                  setRarityFilter('all');
                  setGildedOnly(false);
                  setEquippedOnly(false);
                }}
              >
                重置筛选条件
              </button>
            </div>
          ) : (
            <div className="inventory-grid">
              {filteredItems.map((entry) => {
                const isSelected = selectedIndex === entry.index;
                const activeEnchants = Array.isArray(entry.item.enchantments)
                  ? entry.item.enchantments.filter((e) => e && e.level > 0).length
                  : 0;
                const totalChunks = Array.isArray(entry.item.enchantments)
                  ? Math.min(3, Math.ceil(entry.item.enchantments.length / 3))
                  : 0;

                return (
                  <button
                    key={entry.index}
                    type="button"
                    className={`item-card rarity-${entry.rarity}${entry.isGilded ? ' is-gilded' : ''}${
                      isSelected ? ' selected' : ''
                    }`}
                    onClick={() => onSelectIndex(entry.index)}
                  >
                    <div className={`item-card-stage rarity-${entry.rarity}`}>
                      {entry.isGilded && (
                        <span className="item-gilded-ribbon" title="镀金装备">
                          <GildedIcon size={10} /> 镀金
                        </span>
                      )}
                      <span className="item-power-crest">{entry.powerLevel}</span>
                      {entry.item.equipmentSlot && (
                        <span className="item-equipped-dot">已装备</span>
                      )}
                      <ItemSprite id={entry.item.type} category={entry.category} size={74} />
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <div className="item-card-name" title={entry.label.nameZh}>
                        {entry.label.nameZh}
                      </div>
                      <div className="item-card-sub mono" title={entry.item.type}>
                        {entry.item.type}
                      </div>
                    </div>

                    <div className="item-card-badges">
                      <span className={rarityBadgeClass(entry.rarity)} style={{ fontSize: 10, padding: '0 5px' }}>
                        {RARITY_LABELS[entry.rarity]}
                      </span>
                      {entry.item.gifted && (
                        <GiftIcon size={12} style={{ color: 'var(--rare-bright)' }} />
                      )}
                      {totalChunks > 0 && (
                        <span className="enchant-pips" title={`已激活 ${activeEnchants} / ${totalChunks} 个附魔槽`}>
                          {Array.from({ length: totalChunks }).map((_, idx) => (
                            <span
                              key={idx}
                              className={`enchant-pip${idx < activeEnchants ? ' filled' : ''}`}
                            />
                          ))}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop Sticky Inspector */}
        <aside className="inspector-sticky inspector-desktop-only" aria-label="物品详情编辑器">
          {inspectorNode ?? (
            <div className="inspector-placeholder">
              <BackpackIcon size={32} />
              <p style={{ fontSize: 13 }}>
                在左侧选择任意一件装备或点击上方出战槽位，即可编辑战力、稀有度、镀金与附魔。
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* Narrow / Mobile Modal Drawer Inspector */}
      {isNarrow && inspectorNode && (
        <div
          className="drawer-backdrop"
          onClick={() => onSelectIndex(null)}
          role="presentation"
        >
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="物品详情编辑器">
            {inspectorNode}
          </div>
        </div>
      )}

      {/* Add New Item Modal */}
      <ItemPickerModal
        open={addModalOpen}
        title="新增装备到背包"
        onSelect={(id, defaultRarity, category) => {
          onAddItemFromCatalog(id, defaultRarity, category);
        }}
        onClose={() => setAddModalOpen(false)}
      />
    </div>
  );
}
