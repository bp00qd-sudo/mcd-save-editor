import { useEffect, useMemo, useState } from 'react';
import { searchEnchantments, type EnchantmentSlot, type EnchantmentTier } from '../data';
import { CloseIcon, SearchIcon, PlusIcon } from '../icons/Icons';
import { EnchantSprite } from './Sprites';

interface EnchantmentPickerModalProps {
  open: boolean;
  title: string;
  currentId?: string;
  initialSlot?: EnchantmentSlot | 'all';
  onSelect: (id: string, tier: EnchantmentTier) => void;
  onClose: () => void;
}

export function EnchantmentPickerModal({
  open,
  title,
  currentId,
  initialSlot = 'all',
  onSelect,
  onClose,
}: EnchantmentPickerModalProps) {
  const [query, setQuery] = useState('');
  const [slot, setSlot] = useState<EnchantmentSlot | 'all'>(initialSlot);
  const [tier, setTier] = useState<EnchantmentTier | 'all'>('all');
  const [includeExclusive, setIncludeExclusive] = useState(true);
  const [customId, setCustomId] = useState('');

  useEffect(() => {
    if (open) {
      setQuery('');
      setSlot(initialSlot);
      setTier('all');
      setCustomId('');
    }
  }, [open, initialSlot]);

  const results = useMemo(
    () =>
      searchEnchantments(query, {
        slot,
        tier,
        includeExclusive,
      }),
    [query, slot, tier, includeExclusive]
  );

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="enchant-picker-title"
      >
        <div className="modal-head">
          <div className="modal-title" id="enchant-picker-title">
            {title}
          </div>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="关闭">
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="modal-body modal-body-picker">
          <div className="picker-controls">
            <div className="toolbar-row">
              <div className="search-box">
                <SearchIcon size={15} className="search-box-icon" />
                <input
                  type="text"
                  className="input"
                  autoFocus
                  placeholder="搜索附魔中文名、英文名、ID 或效果..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <select
                className="select toolbar-select"
                value={tier}
                onChange={(e) => setTier(e.target.value as EnchantmentTier | 'all')}
                aria-label="筛选附魔等级档位"
              >
                <option value="all">全部档位</option>
                <option value="Powerful">强力 (Powerful)</option>
                <option value="Common">普通 (Common)</option>
              </select>
            </div>

            <div className="toolbar-row" style={{ justifyContent: 'space-between' }}>
              <div className="filter-chip-group">
                {([
                  ['all', '全部槽位'],
                  ['melee', '近战'],
                  ['ranged', '远程'],
                  ['armor', '护甲'],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`chip-btn${slot === key ? ' active' : ''}`}
                    onClick={() => setSlot(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={includeExclusive}
                  onChange={(e) => setIncludeExclusive(e.target.checked)}
                />
                <span>含专属词条</span>
              </label>
            </div>

            <div className="picker-count">
              匹配结果：{results.length} 条附魔
            </div>
          </div>

          <div className="picker-scroll-region">
            <div className="picker-list">
              {results.map((ench) => {
                const isCurrent = currentId?.toLowerCase() === ench.id.toLowerCase();
                const isPowerful = ench.tier === 'Powerful';
                return (
                  <button
                    key={ench.id}
                    type="button"
                    className={`picker-item${isCurrent ? ' active' : ''}`}
                    onClick={() => {
                      onSelect(ench.id, ench.tier);
                      onClose();
                    }}
                  >
                    <div className={`enchant-diamond-socket${isPowerful ? ' tier-powerful' : ''}`}>
                      <EnchantSprite id={ench.id} size={28} />
                    </div>
                    <div className="picker-item-body">
                      <div className="picker-item-name">
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {ench.nameZh}
                        </span>
                        <span
                          className={isPowerful ? 'badge badge-gold' : 'badge badge-common'}
                          style={{ fontSize: 10, padding: '0 5px' }}
                        >
                          {isPowerful ? '强力' : '普通'}
                        </span>
                      </div>
                      <div className="picker-item-sub" title={`${ench.nameEn} · ${ench.id}`}>
                        {ench.nameEn} · <span className="mono">{ench.id}</span>
                      </div>
                      <div className="picker-item-desc">{ench.descZh}</div>
                    </div>
                  </button>
                );
              })}
              {results.length === 0 && (
                <div className="picker-empty">
                  未找到匹配附魔，可在下方输入自定义附魔 ID。
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="modal-foot picker-footer">
          <input
            type="text"
            className="input mono picker-custom-input"
            placeholder="自定义附魔 ID，如 CriticalHit"
            value={customId}
            onChange={(e) => setCustomId(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && customId.trim()) {
                onSelect(customId.trim(), 'Common');
                onClose();
              }
            }}
          />
          <button
            type="button"
            className="btn btn-sm btn-emerald picker-custom-btn"
            disabled={!customId.trim()}
            onClick={() => {
              onSelect(customId.trim(), 'Common');
              onClose();
            }}
          >
            <PlusIcon size={14} /> 使用自定义 ID
          </button>
        </div>
      </div>
    </div>
  );
}
