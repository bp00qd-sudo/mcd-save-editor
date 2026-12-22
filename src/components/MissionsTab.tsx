import { useMemo, useState } from 'react';
import type { McdDifficulty, McdProgressEntry, McdSaveData } from '../core';
import { DLC_LABELS_ZH, MISSIONS, lookupMission, resolveMissionLabel } from '../data';
import { MapIcon, SearchIcon, SparklesIcon, TrashIcon } from '../icons/Icons';
import { DIFFICULTY_LABELS } from './uiHelpers';

interface MissionsTabProps {
  data: McdSaveData;
  onSetMission: (missionId: string, entry: McdProgressEntry | null) => void;
  onRequestUnlockAll: (missionIds: string[], diff: McdDifficulty) => void;
}

function usesNumericDifficulty(data: McdSaveData): boolean {
  const sample =
    data.difficulties?.unlocked ??
    data.difficulties?.selected?.difficulty ??
    Object.values(data.progress ?? {})[0]?.completedDifficulty ??
    '';
  return String(sample).startsWith('Difficulty_');
}

function getBiomeBadgeClass(dlc: string): string {
  const d = dlc.toLowerCase();
  if (d.includes('jungle')) return 'badge badge-biome-jungle';
  if (d.includes('winter')) return 'badge badge-biome-winter';
  if (d.includes('peaks')) return 'badge badge-biome-peaks';
  if (d.includes('nether') || d.includes('ancient')) return 'badge badge-biome-nether';
  if (d.includes('depths') || d.includes('ocean')) return 'badge badge-biome-ocean';
  if (d.includes('void') || d.includes('end')) return 'badge badge-biome-end';
  return 'badge badge-biome-base';
}

export function MissionsTab({
  data,
  onSetMission,
  onRequestUnlockAll,
}: MissionsTabProps) {
  const [query, setQuery] = useState('');
  const [dlcFilter, setDlcFilter] = useState('all');
  const [secretOnly, setSecretOnly] = useState(false);

  const progress = data.progress && typeof data.progress === 'object' ? data.progress : {};
  const numericMode = usesNumericDifficulty(data);
  const diffValues: { id: McdDifficulty; label: string }[] = numericMode
    ? [
        { id: 'Difficulty_1', label: '默认 (I)' },
        { id: 'Difficulty_2', label: '冒险 (II)' },
        { id: 'Difficulty_3', label: '末日 (III)' },
      ]
    : [
        { id: 'DEFAULT', label: DIFFICULTY_LABELS.DEFAULT },
        { id: 'ADVENTURE', label: DIFFICULTY_LABELS.ADVENTURE },
        { id: 'APOCALYPSE', label: DIFFICULTY_LABELS.APOCALYPSE },
      ];

  const dlcs = useMemo(() => {
    const set = new Set<string>();
    for (const m of MISSIONS) {
      if (!m.unobtainable) set.add(m.dlc);
    }
    return Array.from(set);
  }, []);

  const progressKeyMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const rawKey of Object.keys(progress)) {
      map.set(rawKey.toLowerCase(), rawKey);
      const matched = lookupMission(rawKey);
      if (matched) {
        map.set(matched.id.toLowerCase(), rawKey);
      }
    }
    return map;
  }, [progress]);

  const combinedMissions = useMemo(() => {
    const knownCanonical = new Set<string>();
    const list: {
      id: string;
      saveKey: string;
      nameZh: string;
      nameEn: string;
      dlc: string;
      isSecret?: boolean;
      isCustom?: boolean;
    }[] = [];

    for (const m of MISSIONS) {
      if (m.unobtainable) continue;
      knownCanonical.add(m.id.toLowerCase());
      const existingKey = progressKeyMap.get(m.id.toLowerCase());
      list.push({
        id: m.id,
        saveKey: existingKey ?? m.id,
        nameZh: m.nameZh,
        nameEn: m.nameEn,
        dlc: m.dlc,
        isSecret: m.isSecret,
      });
    }

    for (const key of Object.keys(progress)) {
      const matched = lookupMission(key);
      if (matched && knownCanonical.has(matched.id.toLowerCase())) continue;
      if (knownCanonical.has(key.toLowerCase())) continue;
      const resolved = resolveMissionLabel(key);
      list.push({
        id: key,
        saveKey: key,
        nameZh: resolved.nameZh,
        nameEn: resolved.nameEn,
        dlc: 'Custom',
        isCustom: true,
      });
    }

    return list;
  }, [progress, progressKeyMap]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return combinedMissions.filter((m) => {
      if (dlcFilter !== 'all' && m.dlc !== dlcFilter) return false;
      if (secretOnly && !m.isSecret) return false;
      if (q) {
        const hay = `${m.nameZh} ${m.nameEn} ${m.id} ${m.saveKey} ${m.dlc}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [combinedMissions, query, dlcFilter, secretOnly]);

  const completedCount = combinedMissions.filter((m) => Boolean(progress[m.saveKey])).length;
  const apocCount = combinedMissions.filter((m) => {
    const cd = String(progress[m.saveKey]?.completedDifficulty ?? '');
    return cd === 'APOCALYPSE' || cd === 'Difficulty_3';
  }).length;
  const completionPct =
    combinedMissions.length > 0 ? Math.round((completedCount / combinedMissions.length) * 100) : 0;

  return (
    <div className="missions-view">
      <section className="toolbar-panel">
        <div className="toolbar-row" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div className="panel-title">
              <MapIcon size={16} style={{ color: 'var(--emerald-bright)' }} />
              <span>关卡进度</span>
            </div>
            <span className="badge badge-emerald tabular">
              已通关 {completedCount} / {combinedMissions.length}（{completionPct}%）
            </span>
            <span className="badge badge-unique tabular">
              末日通关 {apocCount}
            </span>
          </div>
          <div className="toolbar-row">
            <button
              type="button"
              className="btn btn-sm btn-emerald"
              onClick={() =>
                onRequestUnlockAll(
                  filtered.map((m) => m.saveKey),
                  diffValues[2].id
                )
              }
            >
              <SparklesIcon size={14} /> 一键解锁当前筛选为末日通关
            </button>
          </div>
        </div>

        <div className="missions-progress-bar" aria-hidden="true">
          <div className="missions-progress-fill" style={{ width: `${completionPct}%` }} />
        </div>

        <div className="toolbar-row">
          <div className="search-box">
            <SearchIcon size={15} className="search-box-icon" />
            <input
              type="text"
              className="input"
              placeholder="搜索关卡中文名、英文名或 ID..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select
            className="select toolbar-select"
            value={dlcFilter}
            onChange={(e) => setDlcFilter(e.target.value)}
            aria-label="按地区或 DLC 筛选"
          >
            <option value="all">全部地区 / DLC</option>
            {dlcs.map((d) => (
              <option key={d} value={d}>
                {DLC_LABELS_ZH[d] ?? d}
              </option>
            ))}
            <option value="Custom">存档自定义条目</option>
          </select>
          <button
            type="button"
            className={`chip-btn${secretOnly ? ' active-gold' : ''}`}
            onClick={() => setSecretOnly((v) => !v)}
          >
            仅隐藏关卡
          </button>
        </div>
      </section>

      <div className="missions-grid">
        {filtered.map((m) => {
          const entry = progress[m.saveKey];
          const completedDiff = entry?.completedDifficulty;
          const isApoc = completedDiff === 'APOCALYPSE' || completedDiff === 'Difficulty_3';
          const dlcZh = m.isCustom ? '自定义' : DLC_LABELS_ZH[m.dlc] ?? m.dlc;
          return (
            <div
              key={m.saveKey}
              className={`mission-card${entry ? (isApoc ? ' completed completed-apoc' : ' completed') : ''}`}
            >
              <div className="mission-head">
                <div style={{ minWidth: 0 }}>
                  <div className="mission-name">{m.nameZh}</div>
                  <div className="mission-sub">
                    {m.nameEn} · {m.saveKey}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  <span className={getBiomeBadgeClass(m.dlc)} style={{ fontSize: 10 }}>
                    {dlcZh}
                  </span>
                  {m.isSecret && (
                    <span className="badge badge-gold" style={{ fontSize: 10 }}>
                      隐藏
                    </span>
                  )}
                </div>
              </div>

              <div className="mission-diff-row">
                {diffValues.map((dv) => {
                  const active = completedDiff === dv.id;
                  return (
                    <button
                      key={dv.id}
                      type="button"
                      className={`chip-btn${active ? (dv.id === diffValues[2].id ? ' active-gold' : ' active') : ''}`}
                      onClick={() =>
                        onSetMission(m.saveKey, {
                          completedDifficulty: dv.id,
                          ...(entry?.completedThreatLevel
                            ? { completedThreatLevel: entry.completedThreatLevel }
                            : {}),
                        })
                      }
                    >
                      {dv.label}
                    </button>
                  );
                })}
                {entry && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    style={{ marginLeft: 'auto', color: '#f28b87' }}
                    onClick={() => onSetMission(m.saveKey, null)}
                    title="清除该关卡通关记录"
                  >
                    <TrashIcon size={12} /> 清除
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
