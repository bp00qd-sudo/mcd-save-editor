import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MCD1_KNOWN_SAVE_KEYS,
  MCD1_MAGIC_HEADER,
  addCosmetic,
  addCurrency,
  addEnchantmentChunk,
  addItem,
  batchSetEnchantLevel,
  batchUpgradeItems,
  canRedo,
  canUndo,
  createDefaultD001Format,
  createDefaultItem,
  createDefaultJsonFormat,
  createHistory,
  decodeSaveFile,
  deleteItem,
  duplicateItem,
  encodeSaveFile,
  equipItem,
  exportSaveJson,
  isGlobalSaveData,
  pushHistory,
  redoHistory,
  removeCosmetic,
  removeEnchantmentChunk,
  removeGildedEnchantment,
  setCurrency,
  setDifficulty,
  setGildedEnchantment,
  setLevel,
  setMissionCompletion,
  setPlayerName,
  setSelectedCosmetic,
  setUnlockedDifficulty,
  setUnlockedThreatLevel,
  setXp,
  syncTotalGearPower,
  undoHistory,
  unequipItem,
  unlockAllMissions,
  updateEnchantmentSlot,
  updateItem,
  validateSaveData,
  type HistoryState,
  type McdCosmeticEntry,
  type McdDifficulty,
  type McdEnchantment,
  type McdEquipmentSlot,
  type McdItem,
  type McdProgressEntry,
  type McdSaveData,
  type SaveFormatInfo,
} from './core';
import { lookupEnchantment, type ItemCategory, type ItemRarity } from './data';
import {
  BackpackIcon,
  CodeIcon,
  CosmeticsIcon,
  MapIcon,
  ShieldIcon,
  WarningIcon,
} from './icons/Icons';
import { LandingView } from './components/LandingView';
import { HeaderBar } from './components/HeaderBar';
import { OverviewTab } from './components/OverviewTab';
import { InventoryTab } from './components/InventoryTab';
import { MissionsTab } from './components/MissionsTab';
import { CosmeticsTab } from './components/CosmeticsTab';
import { RawJsonTab } from './components/RawJsonTab';
import { ConfirmModal } from './components/ConfirmModal';
import { ToastStack, type ToastItem, type ToastKind } from './components/Toast';
import { createSampleSaveData } from './components/sampleSave';
import { triggerFileDownload } from './components/uiHelpers';

type WorkspaceTab = 'overview' | 'inventory' | 'missions' | 'cosmetics' | 'json';

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}

function getBaseFileName(fileName: string): string {
  return fileName.replace(/\.(dat|sav|json)$/i, '') || 'Character';
}

export function App() {
  const [format, setFormat] = useState<SaveFormatInfo | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [history, setHistory] = useState<HistoryState<McdSaveData> | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [selectedItemIndex, setSelectedItemIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIdRef = useRef(1);
  const hiddenFileInputRef = useRef<HTMLInputElement>(null);

  const notify = useCallback((kind: ToastKind, message: string) => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev.slice(-3), { id, kind, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const data = history?.present ?? null;

  const commit = useCallback((updater: (prev: McdSaveData) => McdSaveData) => {
    setHistory((prev) => {
      if (!prev) return prev;
      const next = updater(prev.present);
      if (next === prev.present) return prev;
      setIsDirty(true);
      return pushHistory(prev, next);
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (!prev || !canUndo(prev)) return prev;
      notify('info', '已撤销上一步操作');
      setIsDirty(true);
      return undoHistory(prev);
    });
  }, [notify]);

  const handleRedo = useCallback(() => {
    setHistory((prev) => {
      if (!prev || !canRedo(prev)) return prev;
      notify('info', '已重做操作');
      setIsDirty(true);
      return redoHistory(prev);
    });
  }, [notify]);

  // Global Undo / Redo hotkeys (ignored when editing text inputs/textareas)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!history) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [history, handleUndo, handleRedo]);

  // Warn before closing tab with unsaved changes
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const issues = useMemo(() => (data ? validateSaveData(data) : []), [data]);
  const errorCount = issues.filter((i) => i.severity === 'error').length;

  const isPowerfulFn = useCallback((id: string) => {
    return lookupEnchantment(id)?.tier === 'Powerful';
  }, []);

  // Load real .dat / .sav / .json file
  const handleFileSelected = useCallback(
    async (file: File) => {
      setLoading(true);
      setLoadError(null);
      try {
        const buffer = await file.arrayBuffer();
        const loaded = decodeSaveFile(buffer, { fileName: file.name });
        if (isGlobalSaveData(loaded.data)) {
          setLoadError(
            `「${file.name}」是全局设置与统计存档（GlobalSave.sav），不包含角色装备、货币或关卡数据。请改选 Saved/SaveGames/Character*.sav 角色存档文件。`
          );
          notify('error', '这是全局设置文件 GlobalSave.sav，请选择 Character*.sav 角色存档');
          return;
        }
        setFormat(loaded.format);
        setFileName(file.name);
        setHistory(createHistory(loaded.data, 60));
        setSelectedItemIndex(null);
        setActiveTab('overview');
        setIsDirty(false);
        notify('success', `已加载存档：${file.name}（${loaded.format.formatLabel}）`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setLoadError(`无法解析存档文件「${file.name}」：${msg}`);
        notify('error', '存档解析失败，请确认文件是否为 Minecraft Dungeons 存档');
      } finally {
        setLoading(false);
      }
    },
    [notify]
  );

  // Load synthetic sample save
  const handleLoadSample = useCallback(() => {
    const sampleData = createSampleSaveData();
    const jsonFmt = createDefaultJsonFormat('sample-hero.json');
    setFormat({
      ...jsonFmt,
      formatLabel: '示例存档 (JSON)',
    });
    setFileName('sample-hero.json');
    setHistory(createHistory(sampleData, 60));
    setSelectedItemIndex(0);
    setActiveTab('overview');
    setIsDirty(false);
    setLoadError(null);
    notify('info', '已加载示例存档，可自由体验全部编辑功能');
  }, [notify]);

  const handleOpenNew = useCallback(() => {
    const triggerOpen = () => hiddenFileInputRef.current?.click();
    if (isDirty) {
      setConfirmState({
        title: '切换存档文件',
        message: '当前存档存在尚未导出的修改，打开新文件将放弃这些更改。是否继续？',
        confirmLabel: '放弃更改并选择新文件',
        danger: true,
        onConfirm: () => {
          setConfirmState(null);
          triggerOpen();
        },
      });
    } else {
      triggerOpen();
    }
  }, [isDirty]);

  const handleExportJson = useCallback(() => {
    if (!data || !format) return;
    try {
      const jsonText = exportSaveJson(data, 2);
      const outName = `${getBaseFileName(fileName)}.json`;
      triggerFileDownload(jsonText, outName, 'application/json;charset=utf-8');
      notify('success', `已导出明文 JSON：${outName}`);
    } catch (err) {
      notify('error', `导出 JSON 失败：${err instanceof Error ? err.message : String(err)}`);
    }
  }, [data, format, fileName, notify]);

  const handleExportSav = useCallback(() => {
    if (!data || !format) return;
    try {
      const encoded = encodeSaveFile(data, format);
      const outName = `${getBaseFileName(fileName)}_edited.sav`;
      const buffer = encoded.buffer.slice(
        encoded.byteOffset,
        encoded.byteOffset + encoded.byteLength
      ) as ArrayBuffer;
      triggerFileDownload(buffer, outName, 'application/octet-stream');
      setIsDirty(false);
      notify('success', `已按原始明文格式导出存档：${outName}`);
    } catch (err) {
      notify('error', `导出 .sav 失败：${err instanceof Error ? err.message : String(err)}`);
    }
  }, [data, format, fileName, notify]);

  const handleExportDat = useCallback(() => {
    if (!data || !format) return;
    try {
      const targetFormat: SaveFormatInfo =
        format.container === 'd001-aes-256-ecb'
          ? format
          : {
              ...createDefaultD001Format(fileName),
              headerBytes: format.headerBytes ?? MCD1_MAGIC_HEADER,
              key: format.key ?? MCD1_KNOWN_SAVE_KEYS[0],
            };

      const encoded = encodeSaveFile(data, targetFormat);
      const outName = `${getBaseFileName(fileName)}_edited.dat`;
      const buffer = encoded.buffer.slice(
        encoded.byteOffset,
        encoded.byteOffset + encoded.byteLength
      ) as ArrayBuffer;
      triggerFileDownload(buffer, outName, 'application/octet-stream');
      setIsDirty(false);
      notify('success', `已加密并导出存档：${outName}`);
    } catch (err) {
      notify('error', `导出 .dat 失败：${err instanceof Error ? err.message : String(err)}`);
    }
  }, [data, format, fileName, notify]);

  // Inventory actions
  const handleAddItemFromCatalog = useCallback(
    (id: string, rarity?: ItemRarity, category?: ItemCategory) => {
      if (!data) return;
      const defaultEnchants: McdEnchantment[] =
        category === 'artifact'
          ? []
          : category === 'ranged'
            ? [
                { id: 'Multishot', level: 0, investedPoints: 0 },
                { id: 'ChainReaction', level: 0, investedPoints: 0 },
                { id: 'TempoTheft', level: 0, investedPoints: 0 },
              ]
            : category === 'armor'
              ? [
                  { id: 'Cooldown', level: 0, investedPoints: 0 },
                  { id: 'PotionFortification', level: 0, investedPoints: 0 },
                  { id: 'Chilling', level: 0, investedPoints: 0 },
                ]
              : [
                  { id: 'CriticalHit', level: 0, investedPoints: 0 },
                  { id: 'Leeching', level: 0, investedPoints: 0 },
                  { id: 'Sharpness', level: 0, investedPoints: 0 },
                ];

      const newItem = createDefaultItem({
        type: id,
        powerLevel: 251,
        rarity: rarity ?? 'Unique',
        enchantments: defaultEnchants,
      });

      const nextIndex = Array.isArray(data.items) ? data.items.length : 0;
      commit((prev) => addItem(prev, newItem));
      setSelectedItemIndex(nextIndex);
      notify('success', `已新增物品：${id}`);
    },
    [data, commit, notify]
  );

  const handleDeleteItem = useCallback(
    (index: number) => {
      if (!data || !Array.isArray(data.items)) return;
      const target = data.items[index];
      setConfirmState({
        title: '删除装备',
        message: `确定从背包删除「${target?.type ?? `#${index}`}」吗？（删除后仍可点击撤销恢复）`,
        confirmLabel: '确认删除',
        danger: true,
        onConfirm: () => {
          setConfirmState(null);
          commit((prev) => deleteItem(prev, index));
          setSelectedItemIndex((cur) => {
            if (cur === null) return null;
            if (cur === index) return null;
            return cur > index ? cur - 1 : cur;
          });
          notify('info', '已删除物品（可撤销）');
        },
      });
    },
    [data, commit, notify]
  );

  const handleDuplicateItem = useCallback(
    (index: number) => {
      commit((prev) => duplicateItem(prev, index));
      setSelectedItemIndex(index + 1);
      notify('success', '已复制物品');
    },
    [commit, notify]
  );

  const handleReplaceItemRaw = useCallback(
    (index: number, nextItem: McdItem) => {
      commit((prev) => updateItem(prev, index, () => nextItem));
    },
    [commit]
  );

  const handleBatchUpgrade = useCallback(
    (powerLevel: number, equippedOnly: boolean) => {
      const scope = equippedOnly ? '当前已装备的物品' : '背包内全部物品';
      setConfirmState({
        title: '批量调整装备战力',
        message: `将把${scope}的战力等级统一修改为 ${powerLevel}。确认执行？`,
        confirmLabel: '确认调整',
        onConfirm: () => {
          setConfirmState(null);
          commit((prev) => batchUpgradeItems(prev, powerLevel, { equippedOnly }));
          notify('success', `已将${scope}调整至战力 ${powerLevel}`);
        },
      });
    },
    [commit, notify]
  );

  const handleMaxEnchants = useCallback(
    (equippedOnly: boolean) => {
      if (!data) return;
      const scope = equippedOnly ? '已装备物品' : '全部背包物品';
      setConfirmState({
        title: '批量附魔升至 3 级',
        message: `将把${scope}中所有已激活的附魔（等级 > 0）及镀金词条升至 3 级，并同步更新 investedPoints。确认执行？`,
        confirmLabel: '确认升级',
        onConfirm: () => {
          setConfirmState(null);
          commit((prev) => {
            const indices = equippedOnly
              ? (prev.items ?? [])
                  .map((it, idx) => (it.equipmentSlot ? idx : -1))
                  .filter((idx) => idx >= 0)
              : undefined;
            return batchSetEnchantLevel(prev, 3, {
              indices,
              onlyActive: true,
              includeGilded: true,
              syncInvestedPoints: true,
              isPowerfulFn,
            });
          });
          notify('success', `已将${scope}的已激活附魔升至 3 级`);
        },
      });
    },
    [data, commit, isPowerfulFn, notify]
  );

  const handleUnlockAllMissions = useCallback(
    (missionIds: string[], diff: McdDifficulty) => {
      setConfirmState({
        title: '批量解锁关卡',
        message: `将把当前筛选的 ${missionIds.length} 个关卡标记为末日难度通关（${diff}）。确认执行？`,
        confirmLabel: '确认解锁',
        onConfirm: () => {
          setConfirmState(null);
          commit((prev) =>
            unlockAllMissions(prev, missionIds, {
              completedDifficulty: diff,
              unlockDifficulty: diff,
            })
          );
          notify('success', `已将 ${missionIds.length} 个关卡标记为末日通关`);
        },
      });
    },
    [commit, notify]
  );

  const isEncrypted = format?.container === 'd001-aes-256-ecb';
  const isPlainSav = Boolean(format && !isEncrypted && /\.sav$/i.test(fileName));
  const itemCount = Array.isArray(data?.items) ? data.items.length : 0;
  const missionCount = data?.progress ? Object.keys(data.progress).length : 0;
  const cosmeticCount = Array.isArray(data?.cosmetics) ? data.cosmetics.length : 0;

  return (
    <div className="app-shell">
      {/* Hidden global file input for "Open New File" */}
      <input
        ref={hiddenFileInputRef}
        type="file"
        accept=".dat,.sav,.json,application/json,application/octet-stream"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            void handleFileSelected(f);
            e.target.value = '';
          }
        }}
      />

      {!data || !format ? (
        <LandingView
          onFileSelected={(file) => void handleFileSelected(file)}
          onLoadSample={handleLoadSample}
          loading={loading}
          error={loadError}
          onNotify={notify}
        />
      ) : (
        <>
          <HeaderBar
            fileName={fileName}
            formatLabel={format.formatLabel}
            isEncrypted={Boolean(isEncrypted)}
            isPlainSav={isPlainSav}
            isDirty={isDirty}
            canUndo={canUndo(history!)}
            canRedo={canRedo(history!)}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onOpenNew={handleOpenNew}
            onExportJson={handleExportJson}
            onExportSav={handleExportSav}
            onExportDat={handleExportDat}
          />

          <nav className="tabs-bar" aria-label="编辑器功能模块">
            <div className="tabs-inner">
              <button
                type="button"
                className={`tab-btn${activeTab === 'overview' ? ' active' : ''}`}
                onClick={() => setActiveTab('overview')}
                id="tab-overview"
              >
                <ShieldIcon size={16} />
                <span>角色概览</span>
              </button>
              <button
                type="button"
                className={`tab-btn${activeTab === 'inventory' ? ' active' : ''}`}
                onClick={() => setActiveTab('inventory')}
                id="tab-inventory"
              >
                <BackpackIcon size={16} />
                <span>装备背包</span>
                <span className="tab-count">{itemCount}</span>
              </button>
              <button
                type="button"
                className={`tab-btn${activeTab === 'missions' ? ' active' : ''}`}
                onClick={() => setActiveTab('missions')}
                id="tab-missions"
              >
                <MapIcon size={16} />
                <span>关卡进度</span>
                <span className="tab-count">{missionCount}</span>
              </button>
              <button
                type="button"
                className={`tab-btn${activeTab === 'cosmetics' ? ' active' : ''}`}
                onClick={() => setActiveTab('cosmetics')}
                id="tab-cosmetics"
              >
                <CosmeticsIcon size={16} />
                <span>外观收集</span>
                <span className="tab-count">{cosmeticCount}</span>
              </button>
              <button
                type="button"
                className={`tab-btn${activeTab === 'json' ? ' active' : ''}`}
                onClick={() => setActiveTab('json')}
                id="tab-json"
              >
                <CodeIcon size={16} />
                <span>原始 JSON</span>
                {issues.length > 0 && (
                  <span
                    className="tab-count"
                    style={{
                      color: errorCount > 0 ? '#f4a09d' : '#f6c445',
                      borderColor: errorCount > 0 ? 'var(--danger-border)' : 'var(--gold-border)',
                    }}
                  >
                    {issues.length}
                  </span>
                )}
              </button>
            </div>
          </nav>

          <main className="workspace-main">
            {activeTab !== 'json' && errorCount > 0 && (
              <div className="validation-bar is-error" role="alert">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <WarningIcon size={16} />
                  <span>检测到 {errorCount} 项存档结构错误，建议导出前先前往「原始 JSON」查看详情。</span>
                </div>
                <button type="button" className="btn btn-xs btn-danger" onClick={() => setActiveTab('json')}>
                  查看校验
                </button>
              </div>
            )}

            {activeTab === 'overview' && (
              <OverviewTab
                data={data}
                onSetCurrency={(type, val) => commit((p) => setCurrency(p, type, val))}
                onAddCurrency={(type, delta) => commit((p) => addCurrency(p, type, delta))}
                onSetLevel={(lv) => commit((p) => setLevel(p, lv))}
                onSetXp={(xp) => commit((p) => setXp(p, xp))}
                onSetPlayerName={(name) => commit((p) => setPlayerName(p, name))}
                onSetUnlockedDifficulty={(d) => commit((p) => setUnlockedDifficulty(p, d))}
                onSetSelectedDifficulty={(d, threat) => commit((p) => setDifficulty(p, d, threat))}
                onSetUnlockedThreat={(t) => commit((p) => setUnlockedThreatLevel(p, t))}
                onInspectEquippedSlot={(_slot: McdEquipmentSlot, idx: number) => {
                  setSelectedItemIndex(idx);
                  setActiveTab('inventory');
                }}
                onRequestBatchUpgrade={handleBatchUpgrade}
                onRequestMaxEnchants={handleMaxEnchants}
              />
            )}

            {activeTab === 'inventory' && (
              <InventoryTab
                data={data}
                selectedIndex={selectedItemIndex}
                onSelectIndex={setSelectedItemIndex}
                onAddItemFromCatalog={handleAddItemFromCatalog}
                onUpdateItem={(idx, patch) => commit((p) => updateItem(p, idx, patch))}
                onReplaceItemRaw={handleReplaceItemRaw}
                onEquip={(idx, slot) => commit((p) => equipItem(p, idx, slot))}
                onUnequip={(idx) => commit((p) => unequipItem(p, idx))}
                onDuplicate={handleDuplicateItem}
                onDelete={handleDeleteItem}
                onUpdateEnchantSlot={(idx, eIdx, patch) =>
                  commit((p) => updateEnchantmentSlot(p, idx, eIdx, patch))
                }
                onAddEnchantChunk={(idx, defaults) =>
                  commit((p) => addEnchantmentChunk(p, idx, defaults))
                }
                onRemoveEnchantChunk={(idx, cIdx) =>
                  commit((p) => removeEnchantmentChunk(p, idx, cIdx))
                }
                onSetGilded={(idx, eId, lv) =>
                  commit((p) =>
                    setGildedEnchantment(p, idx, eId, lv, {
                      syncInvestedPoints: true,
                      isPowerfulFn,
                    })
                  )
                }
                onRemoveGilded={(idx) =>
                  commit((p) =>
                    removeGildedEnchantment(p, idx, {
                      syncInvestedPoints: true,
                      isPowerfulFn,
                    })
                  )
                }
                onNotify={notify}
              />
            )}

            {activeTab === 'missions' && (
              <MissionsTab
                data={data}
                onSetMission={(id, entry: McdProgressEntry | null) =>
                  commit((p) => setMissionCompletion(p, id, entry))
                }
                onRequestUnlockAll={handleUnlockAllMissions}
              />
            )}

            {activeTab === 'cosmetics' && (
              <CosmeticsTab
                data={data}
                onAddCosmetic={(id) => commit((p) => addCosmetic(p, id))}
                onRemoveCosmetic={(id) => commit((p) => removeCosmetic(p, id))}
                onSelectEquippedCosmetic={(slot, id) => commit((p) => setSelectedCosmetic(p, slot, id))}
                onReplaceCosmeticsRaw={(next: Array<McdCosmeticEntry | string>) =>
                  commit((p) => ({ ...p, cosmetics: next }))
                }
              />
            )}

            {activeTab === 'json' && (
              <RawJsonTab
                data={data}
                issues={issues}
                onApplyJson={(parsed) => commit(() => syncTotalGearPower(parsed))}
                onDownloadJson={handleExportJson}
                onNotify={notify}
              />
            )}
          </main>
        </>
      )}

      <footer className="app-footer">
        <div className="footer-inner">
          <span>我的世界：地下城 存档编辑器 · 100% 本地浏览器离线运行</span>
          <span>修改前请务必备份原始 .dat 文件 · 本工具与 Mojang / Microsoft 无隶属关系</span>
        </div>
      </footer>

      <ConfirmModal
        open={confirmState !== null}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        danger={confirmState?.danger}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
