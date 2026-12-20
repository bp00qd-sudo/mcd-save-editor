import { useEffect, useMemo, useState } from 'react';
import { DLC_LABELS_ZH, searchItems, type ItemCategory, type ItemRarity } from '../data';
import { CloseIcon, SearchIcon, PlusIcon } from '../icons/Icons';
import { CATEGORY_LABELS, CategoryIcon, RARITY_LABELS, rarityBadgeClass } from './uiHelpers';

interface ItemPickerModalProps {
  open: boolean;
  title: string;
  currentId?: string;
  initialCategory?: ItemCategory | 'all';
  onSelect: (id: string, defaultRarity?: ItemRarity, category?: ItemCategory) => void;
  onClose: () => void;
}

export function ItemPickerModal({
  open,
  title,
  currentId,
  initialCategory = 'all',
  onSelect,
  onClose,
}: ItemPickerModalProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ItemCategory | 'all'>(initialCategory);
  const [rarity, setRarity] = useState<ItemRarity | 'all'>('all');
  const [includeUnobtainable, setIncludeUnobtainable] = useState(false);
  const [customId, setCustomId] = useState('');

  useEffect(() => {
    if (open) {
      setQuery('');
      setCategory(initialCategory);
      setRarity('all');
      setCustomId('');
    }
  }, [open, initialCategory]);

  const results = useMemo(
    () =>
      searchItems(query, {
        category,
        rarity,
        includeUnobtainable,
      }),
    [query, category, rarity, includeUnobtainable]
  );

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-picker-title"
      >
        <div className="modal-head">
          <div className="modal-title" id="item-picker-title">
            {title}
          </div>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="关闭">
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="toolbar-row">
            <div className="search-box">
              <SearchIcon size={15} className="search-box-icon" />
              <input
                type="text"
                className="input"
                autoFocus
                placeholder="搜索中文名、英文名、ID 或 DLC..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <select
              className="select toolbar-select"
              value={rarity}
              onChange={(e) => setRarity(e.target.value as ItemRarity | 'all')}
              aria-label="筛选稀有度"
            >
              <option value="all">全部稀有度</option>
              <option value="Unique">独特 (Unique)</option>
              <option value="Rare">稀有 / 基础</option>
              <option value="Common">普通 (Common)</option>
            </select>
          </div>

          <div className="toolbar-row" style={{ justifyContent: 'space-between' }}>
            <div className="filter-chip-group">
              {(['all', 'melee', 'ranged', 'armor', 'artifact'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`chip-btn${category === cat ? ' active' : ''}`}
                  onClick={() => setCategory(cat)}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={includeUnobtainable}
                onChange={(e) => setIncludeUnobtainable(e.target.checked)}
              />
              <span>含未实装</span>
            </label>
          </div>

          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            匹配结果：{results.length} 件装备
          </div>

          <div className="picker-list">
            {results.map((item) => {
              const isCurrent = currentId?.toLowerCase() === item.id.toLowerCase();
              const dlcLabel = item.dlc ? DLC_LABELS_ZH[item.dlc] ?? item.dlc : null;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`picker-item${isCurrent ? ' active' : ''}`}
                  onClick={() => {
                    onSelect(item.id, item.rarity, item.category);
                    onClose();
                  }}
                >
                  <div className="picker-item-name">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                      <CategoryIcon category={item.category} size={14} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.nameZh}
                      </span>
                    </span>
                    <span className={rarityBadgeClass(item.rarity)} style={{ fontSize: 10, padding: '0 5px' }}>
                      {RARITY_LABELS[item.rarity] ?? item.rarity}
                    </span>
                  </div>
                  <div className="picker-item-sub">
                    {item.nameEn} · <span className="mono">{item.id}</span>
                  </div>
                  {(dlcLabel || item.event || item.soul) && (
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 2 }}>
                      {dlcLabel && <span className="badge" style={{ fontSize: 10, padding: '0 4px' }}>{dlcLabel}</span>}
                      {item.event && <span className="badge badge-gold" style={{ fontSize: 10, padding: '0 4px' }}>{item.event}</span>}
                      {item.soul && <span className="badge badge-rare" style={{ fontSize: 10, padding: '0 4px' }}>灵魂</span>}
                    </div>
                  )}
                </button>
              );
            })}
            {results.length === 0 && (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                未找到匹配装备，可在下方直接输入自定义内部 ID。
              </div>
            )}
          </div>

          <div className="inspector-divider" />
          <div className="toolbar-row">
            <input
              type="text"
              className="input mono"
              style={{ flex: 1 }}
              placeholder="或输入自定义物品 ID（例如 Sword_Unique1 或 Mod 物品）..."
              value={customId}
              onChange={(e) => setCustomId(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && customId.trim()) {
                  onSelect(customId.trim());
                  onClose();
                }
              }}
            />
            <button
              type="button"
              className="btn btn-sm btn-emerald"
              disabled={!customId.trim()}
              onClick={() => {
                onSelect(customId.trim());
                onClose();
              }}
            >
              <PlusIcon size={14} /> 使用自定义 ID
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
