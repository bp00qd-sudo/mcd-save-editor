import { useMemo, useState } from 'react';
import type { McdCosmeticEntry, McdSaveData } from '../core';
import { COSMETICS, lookupCosmetic, resolveCosmeticLabel, type CosmeticCategory } from '../data';
import { CosmeticsIcon, PlusIcon, SearchIcon, TrashIcon, CheckIcon } from '../icons/Icons';
import { COSMETIC_CATEGORY_LABELS } from './uiHelpers';

interface CosmeticsTabProps {
  data: McdSaveData;
  onAddCosmetic: (id: string) => void;
  onRemoveCosmetic: (id: string) => void;
  onSelectEquippedCosmetic: (slot: 'skin' | 'cape' | 'pet', id: string) => void;
  onReplaceCosmeticsRaw: (next: Array<McdCosmeticEntry | string>) => void;
}

function extractCosmeticId(entry: unknown): string {
  if (typeof entry === 'string') return entry;
  if (entry && typeof entry === 'object' && 'id' in entry && typeof (entry as { id: unknown }).id === 'string') {
    return (entry as { id: string }).id;
  }
  return '';
}

export function CosmeticsTab({
  data,
  onAddCosmetic,
  onRemoveCosmetic,
  onSelectEquippedCosmetic,
  onReplaceCosmeticsRaw,
}: CosmeticsTabProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CosmeticCategory | 'all'>('all');
  const [customId, setCustomId] = useState('');

  const rawList: Array<McdCosmeticEntry | string> = Array.isArray(data.cosmetics) ? data.cosmetics : [];
  const isObjectArray = rawList.some((item) => item && typeof item === 'object');

  const unlockedSet = useMemo(() => {
    const s = new Set<string>();
    for (const item of rawList) {
      const id = extractCosmeticId(item);
      if (id) s.add(id.toLowerCase());
    }
    return s;
  }, [rawList]);

  const handleToggle = (id: string, cat?: CosmeticCategory) => {
    const exists = unlockedSet.has(id.toLowerCase());
    if (isObjectArray) {
      if (exists) {
        onReplaceCosmeticsRaw(rawList.filter((e) => extractCosmeticId(e).toLowerCase() !== id.toLowerCase()));
      } else {
        const typeStr =
          cat === 'cape' ? 'Cape' : cat === 'pet' ? 'Pet' : cat === 'emote' ? 'Emote' : cat === 'flair' ? 'Flair' : 'Skin';
        onReplaceCosmeticsRaw([...rawList, { id, type: typeStr }]);
      }
    } else {
      if (exists) onRemoveCosmetic(id);
      else onAddCosmetic(id);
    }
  };

  const combined = useMemo(() => {
    const seen = new Set<string>();
    const list: {
      id: string;
      nameZh: string;
      nameEn: string;
      category: CosmeticCategory;
      source?: string;
      isCustom?: boolean;
    }[] = [];

    for (const c of COSMETICS) {
      if (c.unobtainable) continue;
      seen.add(c.id.toLowerCase());
      list.push({
        id: c.id,
        nameZh: c.nameZh,
        nameEn: c.nameEn,
        category: c.category,
        source: c.source,
      });
    }

    for (const raw of rawList) {
      const id = extractCosmeticId(raw);
      if (!id || seen.has(id.toLowerCase())) continue;
      const meta = lookupCosmetic(id);
      const label = resolveCosmeticLabel(id);
      seen.add(id.toLowerCase());
      list.push({
        id,
        nameZh: label.nameZh,
        nameEn: label.nameEn,
        category: meta?.category ?? 'other',
        source: meta?.source,
        isCustom: !meta,
      });
    }

    return list;
  }, [rawList]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return combined.filter((c) => {
      if (category !== 'all' && c.category !== category) return false;
      if (q) {
        const hay = `${c.nameZh} ${c.nameEn} ${c.id} ${c.source ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [combined, query, category]);

  return (
    <div className="cosmetics-view">
      {/* Current Equipped Skin / Cape / Pet */}
      <section className="panel">
        <div className="panel-header">
          <div className="panel-title">
            <CosmeticsIcon size={16} style={{ color: 'var(--emerald-bright)' }} />
            <span>当前穿戴外观</span>
          </div>
          <span className="badge badge-emerald tabular">已解锁 {unlockedSet.size} 项</span>
        </div>
        <div className="panel-body">
          <div className="stats-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            {([
              ['skin', '皮肤 (skin)'],
              ['cape', '披风 (cape)'],
              ['pet', '宠物 (pet)'],
            ] as const).map(([slot, label]) => (
              <div key={slot} className="inspector-section">
                <label className="inspector-label" htmlFor={`cosmetic-${slot}`}>
                  <span>{label}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {data[slot] ? resolveCosmeticLabel(String(data[slot])).nameZh : '未设置'}
                  </span>
                </label>
                <input
                  id={`cosmetic-${slot}`}
                  type="text"
                  className="input mono"
                  value={typeof data[slot] === 'string' ? data[slot] : ''}
                  placeholder={`输入 ${slot} ID`}
                  onChange={(e) => onSelectEquippedCosmetic(slot, e.target.value)}
                />
              </div>
            ))}
          </div>
          {!Array.isArray(data.cosmetics) && (
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10 }}>
              提示：当前存档未包含 <code>cosmetics</code> 列表字段，点击下方任意外观的「解锁」按钮即可自动创建该字段。
            </p>
          )}
          {Array.isArray(data.cosmeticsEverEquipped) && data.cosmeticsEverEquipped.length > 0 && (
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 10 }}>
              存档中记录了 <strong>{data.cosmeticsEverEquipped.length}</strong> 条历史穿戴记录（<code>cosmeticsEverEquipped</code>），导出时将完整保留。
            </p>
          )}
          {isObjectArray && (
            <p style={{ fontSize: 12, color: 'var(--gold-bright)', marginTop: 10 }}>
              已检测到对象数组格式的 <code>cosmetics</code>（<code>{'{ id, type }'}</code>），编辑时会自动保持原格式。
            </p>
          )}
        </div>
      </section>

      {/* Search & Filter */}
      <section className="toolbar-panel">
        <div className="toolbar-row">
          <div className="search-box">
            <SearchIcon size={15} className="search-box-icon" />
            <input
              type="text"
              className="input"
              placeholder="搜索皮肤、披风、宠物、表情 ID 或中文名..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="toolbar-row">
            <input
              type="text"
              className="input mono"
              style={{ width: 190 }}
              placeholder="自定义外观 ID"
              value={customId}
              onChange={(e) => setCustomId(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && customId.trim()) {
                  handleToggle(customId.trim());
                  setCustomId('');
                }
              }}
            />
            <button
              type="button"
              className="btn btn-sm btn-emerald"
              disabled={!customId.trim()}
              onClick={() => {
                handleToggle(customId.trim());
                setCustomId('');
              }}
            >
              <PlusIcon size={13} /> 添加
            </button>
          </div>
        </div>

        <div className="filter-chip-group">
          {(['all', 'skin', 'cape', 'pet', 'emote', 'flair'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip-btn${category === cat ? ' active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat === 'all' ? '全部分类' : COSMETIC_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </section>

      <div className="cosmetics-grid">
        {filtered.map((c) => {
          const unlocked = unlockedSet.has(c.id.toLowerCase());
          return (
            <div key={c.id} className={`cosmetic-card${unlocked ? ' unlocked' : ''}`}>
              <div className="cosmetic-info">
                <div className="cosmetic-name" title={c.nameZh}>
                  {c.nameZh}
                </div>
                <div className="cosmetic-id" title={c.id}>
                  {COSMETIC_CATEGORY_LABELS[c.category]} · {c.id}
                </div>
              </div>
              <button
                type="button"
                className={unlocked ? 'btn btn-xs btn-danger' : 'btn btn-xs btn-emerald'}
                onClick={() => handleToggle(c.id, c.category)}
              >
                {unlocked ? (
                  <>
                    <TrashIcon size={11} /> 移除
                  </>
                ) : (
                  <>
                    <CheckIcon size={11} /> 解锁
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
