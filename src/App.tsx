import {
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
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
import {
  DEFAULT_ENCHANTMENTS_BY_CATEGORY,
  lookupEnchantment,
  type ItemCategory,
  type ItemRarity,
} from './data';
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

const WORKSPACE_TABS: readonly WorkspaceTab[] = [
  'overview',
  'inventory',
  'missions',
  'cosmetics',
  'json',
];

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}

interface DocumentState {
  format: SaveFormatInfo | null;
  fileName: string;
  history: HistoryState<McdSaveData> | null;
  savedPresent: McdSaveData | null;
  selectedItemIndex: number | null;
}

type DocumentAction =
  | {
      type: 'LOAD_SAVE';
      format: SaveFormatInfo;
      fileName: string;
      data: McdSaveData;
      selectedItemIndex: number | null;
    }
  | { type: 'COMMIT'; updater: (prev: McdSaveData) => McdSaveData }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'MARK_SAVED'; savedPresent?: McdSaveData }
  | { type: 'SELECT_ITEM'; index: number | null }
  | { type: 'ADD_ITEM'; item: McdItem }
  | { type: 'DUPLICATE_ITEM'; index: number }
  | { type: 'DELETE_ITEM'; index: number };

const INITIAL_DOCUMENT_STATE: DocumentState = {
  format: null,
  fileName: '',
  history: null,
  savedPresent: null,
  selectedItemIndex: null,
};

function documentReducer(state: DocumentState, action: DocumentAction): DocumentState {
  switch (action.type) {
    case 'LOAD_SAVE':
      return {
        format: action.format,
        fileName: action.fileName,
        history: createHistory(action.data, 60),
        savedPresent: action.data,
        selectedItemIndex: action.selectedItemIndex,
      };
    case 'COMMIT': {
      if (!state.history) return state;
      const next = action.updater(state.history.present);
      if (next === state.history.present) return state;
      return {
        ...state,
        history: pushHistory(state.history, next),
      };
    }
    case 'UNDO': {
      if (!state.history || !canUndo(state.history)) return state;
      return {
        ...state,
        history: undoHistory(state.history),
      };
    }
    case 'REDO': {
      if (!state.history || !canRedo(state.history)) return state;
      return {
        ...state,
        history: redoHistory(state.history),
      };
    }
    case 'MARK_SAVED': {
      if (!state.history) return state;
      const target = action.savedPresent ?? state.history.present;
      if (state.savedPresent === target) return state;
      return {
        ...state,
        savedPresent: target,
      };
    }
    case 'SELECT_ITEM':
      if (state.selectedItemIndex === action.index) return state;
      return {
        ...state,
        selectedItemIndex: action.index,
      };
    case 'ADD_ITEM': {
      if (!state.history) return state;
      const next = addItem(state.history.present, action.item);
      if (next === state.history.present) return state;
      const nextIndex = Array.isArray(next.items) && next.items.length > 0 ? next.items.length - 1 : null;
      return {
        ...state,
        history: pushHistory(state.history, next),
        selectedItemIndex: nextIndex,
      };
    }
    case 'DUPLICATE_ITEM': {
      if (!state.history) return state;
      const next = duplicateItem(state.history.present, action.index);
      if (next === state.history.present) return state;
      return {
        ...state,
        history: pushHistory(state.history, next),
        selectedItemIndex: action.index + 1,
      };
    }
    case 'DELETE_ITEM': {
      if (!state.history) return state;
      const next = deleteItem(state.history.present, action.index);
      if (next === state.history.present) return state;
      let nextSelected = state.selectedItemIndex;
      if (nextSelected !== null) {
        if (nextSelected === action.index) {
          nextSelected = null;
        } else if (nextSelected > action.index) {
          nextSelected -= 1;
        }
      }
      return {
        ...state,
        history: pushHistory(state.history, next),
        selectedItemIndex: nextSelected,
      };
    }
  }
}

function getBaseFileName(fileName: string): string {
  return fileName.replace(/\.(dat|sav|json)$/i, '') || 'Character';
}

export function App() {
  const [doc, dispatch] = useReducer(documentReducer, INITIAL_DOCUMENT_STATE);
  const { format, fileName, history, savedPresent, selectedItemIndex } = doc;
  const data = history?.present ?? null;
  const isDirty = Boolean(history && history.present !== savedPresent);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toastIdRef = useRef(1);
  const hiddenFileInputRef = useRef<HTMLInputElement>(null);
  const tabRefs = useRef<Partial<Record<WorkspaceTab, HTMLButtonElement | null>>>({});
  const docRef = useRef(doc);

  useLayoutEffect(() => {
    docRef.current = doc;
  }, [doc]);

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

  const commit = useCallback((updater: (prev: McdSaveData) => McdSaveData) => {
    dispatch({ type: 'COMMIT', updater });
  }, []);

  const handleUndo = useCallback(() => {
    const currentHistory = docRef.current.history;
    if (!currentHistory || !canUndo(currentHistory)) return;
    dispatch({ type: 'UNDO' });
    notify('info', '已撤销上一步操作');
  }, [notify]);

  const handleRedo = useCallback(() => {
    const currentHistory = docRef.current.history;
    if (!currentHistory || !canRedo(currentHistory)) return;
    dispatch({ type: 'REDO' });
    notify('info', '已重做操作');
  }, [notify]);

  const undoRedoRefs = useRef({
    hasHistory: false,
    handleUndo,
    handleRedo,
  });

  useLayoutEffect(() => {
    undoRedoRefs.current = {
      hasHistory: history !== null,
      handleUndo,
      handleRedo,
    };
  }, [history, handleUndo, handleRedo]);

  // Global Undo / Redo hotkeys (attached once; ignored when editing text inputs/textareas)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const { hasHistory, handleUndo: undo, handleRedo: redo } = undoRedoRefs.current;
      if (!hasHistory) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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

  const deferredData = useDeferredValue(data);
  const issues = useMemo(
    () => (deferredData ? validateSaveData(deferredData) : []),
    [deferredData]
  );
  const errorCount = useMemo(
    () => issues.filter((i) => i.severity === 'error').length,
    [issues]
  );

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
        dispatch({
          type: 'LOAD_SAVE',
          format: loaded.format,
          fileName: file.name,
          data: loaded.data,
          selectedItemIndex: null,
        });
        setActiveTab('overview');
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
    dispatch({
      type: 'LOAD_SAVE',
      format: {
        ...jsonFmt,
        formatLabel: '示例存档 (JSON)',
      },
      fileName: 'sample-hero.json',
      data: sampleData,
      selectedItemIndex: 0,
    });
    setActiveTab('overview');
    setLoadError(null);
    notify('info', '已加载示例存档，可自由体验全部编辑功能');
  }, [notify]);

  const handleOpenNew = useCallback(() => {
    const triggerOpen = () => hiddenFileInputRef.current?.click();
    const currentDoc = docRef.current;
    const currentlyDirty = Boolean(
      currentDoc.history && currentDoc.history.present !== currentDoc.savedPresent
    );
    if (currentlyDirty) {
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
  }, []);

  const handleExportJson = useCallback(() => {
    const { history: currentHistory, format: currentFormat, fileName: currentFileName } = docRef.current;
    const currentData = currentHistory?.present;
    if (!currentData || !currentFormat) return;
    try {
      const jsonText = exportSaveJson(currentData, 2);
      const outName = `${getBaseFileName(currentFileName)}.json`;
      triggerFileDownload(jsonText, outName, 'application/json;charset=utf-8');
      notify('success', `已导出明文 JSON：${outName}`);
    } catch (err) {
      notify('error', `导出 JSON 失败：${err instanceof Error ? err.message : String(err)}`);
    }
  }, [notify]);

  const performExportSav = useCallback(
    (exportData: McdSaveData, exportFormat: SaveFormatInfo, exportFileName: string) => {
      try {
        const encoded = encodeSaveFile(exportData, exportFormat);
        const outName = `${getBaseFileName(exportFileName)}_edited.sav`;
        const buffer = encoded.buffer.slice(
          encoded.byteOffset,
          encoded.byteOffset + encoded.byteLength
        ) as ArrayBuffer;
        triggerFileDownload(buffer, outName, 'application/octet-stream');
        dispatch({ type: 'MARK_SAVED', savedPresent: exportData });
        notify('success', `已按原始明文格式导出存档：${outName}`);
      } catch (err) {
        notify('error', `导出 .sav 失败：${err instanceof Error ? err.message : String(err)}`);
      }
    },
    [notify]
  );

  const performExportDat = useCallback(
    (exportData: McdSaveData, exportFormat: SaveFormatInfo, exportFileName: string) => {
      try {
        const targetFormat: SaveFormatInfo =
          exportFormat.container === 'd001-aes-256-ecb'
            ? exportFormat
            : {
                ...createDefaultD001Format(exportFileName),
                headerBytes: exportFormat.headerBytes ?? MCD1_MAGIC_HEADER,
                key: exportFormat.key ?? MCD1_KNOWN_SAVE_KEYS[0],
              };

        const encoded = encodeSaveFile(exportData, targetFormat);
        const outName = `${getBaseFileName(exportFileName)}_edited.dat`;
        const buffer = encoded.buffer.slice(
          encoded.byteOffset,
          encoded.byteOffset + encoded.byteLength
        ) as ArrayBuffer;
        triggerFileDownload(buffer, outName, 'application/octet-stream');
        dispatch({ type: 'MARK_SAVED', savedPresent: exportData });
        notify('success', `已加密并导出存档：${outName}`);
      } catch (err) {
        notify('error', `导出 .dat 失败：${err instanceof Error ? err.message : String(err)}`);
      }
    },
    [notify]
  );

  const requestBinaryExport = useCallback(
    (kind: 'sav' | 'dat') => {
      const { history: currentHistory, format: currentFormat, fileName: currentFileName } = docRef.current;
      const currentData = currentHistory?.present;
      if (!currentData || !currentFormat) return;

      const isLossy = Boolean(currentFormat.lossyDecode);
      const freshIssues = validateSaveData(currentData);
      const freshErrorCount = freshIssues.filter((i) => i.severity === 'error').length;

      const execute = () => {
        if (kind === 'sav') {
          performExportSav(currentData, currentFormat, currentFileName);
        } else {
          performExportDat(currentData, currentFormat, currentFileName);
        }
      };

      if (isLossy || freshErrorCount > 0) {
        const warnings: string[] = [];
        if (isLossy) {
          const reason = currentFormat.lossyDecodeReason?.trim();
          warnings.push(
            reason
              ? `${/[。！？.!?]$/.test(reason) ? reason : `${reason}。`}导出 .${kind} 前请确保已备份原始文件。`
              : `解码此存档时检测到无效字节，导出 .${kind} 可能会将其永久替换为 U+FFFD 替换字符，请确保已备份原始文件。`
          );
        }
        if (freshErrorCount > 0) {
          warnings.push(
            `实时校验检测到 ${freshErrorCount} 项 error 级别存档结构错误，导出后可能无法被游戏正常读取。建议先前往「原始 JSON」查看详情。`
          );
        }
        setConfirmState({
          title: kind === 'dat' ? '确认导出 .dat 存档' : '确认导出 .sav 存档',
          message: `${warnings.join(' ')} 是否仍要继续导出？`,
          confirmLabel: `仍要导出 .${kind}`,
          danger: true,
          onConfirm: () => {
            setConfirmState(null);
            execute();
          },
        });
        return;
      }

      execute();
    },
    [performExportSav, performExportDat]
  );

  const handleExportSav = useCallback(() => {
    requestBinaryExport('sav');
  }, [requestBinaryExport]);

  const handleExportDat = useCallback(() => {
    requestBinaryExport('dat');
  }, [requestBinaryExport]);

  // Tab keyboard navigation (roving tabindex + ArrowLeft / ArrowRight / Home / End)
  const handleTabKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLButtonElement>, currentTab: WorkspaceTab) => {
      const currentIndex = WORKSPACE_TABS.indexOf(currentTab);
      let nextIndex: number | null = null;
      if (e.key === 'ArrowRight') {
        nextIndex = (currentIndex + 1) % WORKSPACE_TABS.length;
      } else if (e.key === 'ArrowLeft') {
        nextIndex = (currentIndex - 1 + WORKSPACE_TABS.length) % WORKSPACE_TABS.length;
      } else if (e.key === 'Home') {
        nextIndex = 0;
      } else if (e.key === 'End') {
        nextIndex = WORKSPACE_TABS.length - 1;
      }
      if (nextIndex === null) return;
      e.preventDefault();
      const nextTab = WORKSPACE_TABS[nextIndex];
      setActiveTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    },
    []
  );

  // Inventory actions
  const handleSelectItem = useCallback((index: number | null) => {
    dispatch({ type: 'SELECT_ITEM', index });
  }, []);

  const handleAddItemFromCatalog = useCallback(
    (id: string, rarity?: ItemRarity, category?: ItemCategory) => {
      if (!docRef.current.history) return;
      const defaultEnchants: McdEnchantment[] = DEFAULT_ENCHANTMENTS_BY_CATEGORY[
        category ?? 'melee'
      ].map((enchId) => ({
        id: enchId,
        level: 0,
        investedPoints: 0,
      }));

      const newItem = createDefaultItem({
        type: id,
        powerLevel: 251,
        rarity: rarity ?? 'Unique',
        enchantments: defaultEnchants,
      });

      dispatch({ type: 'ADD_ITEM', item: newItem });
      notify('success', `已新增物品：${id}`);
    },
    [notify]
  );

  const handleDeleteItem = useCallback(
    (index: number) => {
      const currentData = docRef.current.history?.present;
      if (!currentData || !Array.isArray(currentData.items)) return;
      if (index < 0 || index >= currentData.items.length) return;
      const target = currentData.items[index];
      setConfirmState({
        title: '删除装备',
        message: `确定从背包删除「${target?.type ?? `#${index}`}」吗？（删除后仍可点击撤销恢复）`,
        confirmLabel: '确认删除',
        danger: true,
        onConfirm: () => {
          setConfirmState(null);
          dispatch({ type: 'DELETE_ITEM', index });
          notify('info', '已删除物品（可撤销）');
        },
      });
    },
    [notify]
  );

  const handleDuplicateItem = useCallback(
    (index: number) => {
      const currentData = docRef.current.history?.present;
      if (!currentData || !Array.isArray(currentData.items)) return;
      if (index < 0 || index >= currentData.items.length) return;
      dispatch({ type: 'DUPLICATE_ITEM', index });
      notify('success', '已复制物品');
    },
    [notify]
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
      if (!docRef.current.history?.present) return;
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
    [commit, isPowerfulFn, notify]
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

  // Stable tab callbacks
  const handleSetCurrency = useCallback(
    (type: string, val: number) => commit((p) => setCurrency(p, type, val)),
    [commit]
  );
  const handleAddCurrency = useCallback(
    (type: string, delta: number) => commit((p) => addCurrency(p, type, delta)),
    [commit]
  );
  const handleSetLevel = useCallback(
    (lv: number) => commit((p) => setLevel(p, lv)),
    [commit]
  );
  const handleSetXp = useCallback(
    (xp: number) => commit((p) => setXp(p, xp)),
    [commit]
  );
  const handleSetPlayerName = useCallback(
    (name: string) => commit((p) => setPlayerName(p, name)),
    [commit]
  );
  const handleSetUnlockedDifficulty = useCallback(
    (d: McdDifficulty) => commit((p) => setUnlockedDifficulty(p, d)),
    [commit]
  );
  const handleSetSelectedDifficulty = useCallback(
    (d: McdDifficulty, threat?: number) => commit((p) => setDifficulty(p, d, threat)),
    [commit]
  );
  const handleSetUnlockedThreat = useCallback(
    (t: number) => commit((p) => setUnlockedThreatLevel(p, t)),
    [commit]
  );
  const handleInspectEquippedSlot = useCallback((_slot: McdEquipmentSlot, idx: number) => {
    dispatch({ type: 'SELECT_ITEM', index: idx });
    setActiveTab('inventory');
  }, []);

  const handleUpdateItem = useCallback(
    (idx: number, patch: Partial<McdItem>) => commit((p) => updateItem(p, idx, patch)),
    [commit]
  );
  const handleEquip = useCallback(
    (idx: number, slot: McdEquipmentSlot) => commit((p) => equipItem(p, idx, slot)),
    [commit]
  );
  const handleUnequip = useCallback(
    (idx: number) => commit((p) => unequipItem(p, idx)),
    [commit]
  );
  const handleUpdateEnchantSlot = useCallback(
    (idx: number, eIdx: number, patch: Partial<McdEnchantment>) =>
      commit((p) => updateEnchantmentSlot(p, idx, eIdx, patch)),
    [commit]
  );
  const handleAddEnchantChunk = useCallback(
    (idx: number, defaultIds?: readonly string[]) =>
      commit((p) => addEnchantmentChunk(p, idx, defaultIds)),
    [commit]
  );
  const handleRemoveEnchantChunk = useCallback(
    (idx: number, cIdx: number) => commit((p) => removeEnchantmentChunk(p, idx, cIdx)),
    [commit]
  );
  const handleSetGilded = useCallback(
    (idx: number, eId: string, lv: number) =>
      commit((p) =>
        setGildedEnchantment(p, idx, eId, lv, {
          syncInvestedPoints: true,
          isPowerfulFn,
        })
      ),
    [commit, isPowerfulFn]
  );
  const handleRemoveGilded = useCallback(
    (idx: number) =>
      commit((p) =>
        removeGildedEnchantment(p, idx, {
          syncInvestedPoints: true,
          isPowerfulFn,
        })
      ),
    [commit, isPowerfulFn]
  );

  const handleSetMission = useCallback(
    (id: string, entry: McdProgressEntry | null) =>
      commit((p) => setMissionCompletion(p, id, entry)),
    [commit]
  );

  const handleAddCosmetic = useCallback(
    (id: string) => commit((p) => addCosmetic(p, id)),
    [commit]
  );
  const handleRemoveCosmetic = useCallback(
    (id: string) => commit((p) => removeCosmetic(p, id)),
    [commit]
  );
  const handleSelectEquippedCosmetic = useCallback(
    (slot: 'skin' | 'cape' | 'pet', id: string) => commit((p) => setSelectedCosmetic(p, slot, id)),
    [commit]
  );
  const handleReplaceCosmeticsRaw = useCallback(
    (next: Array<McdCosmeticEntry | string>) => commit((p) => ({ ...p, cosmetics: next })),
    [commit]
  );

  const handleApplyJson = useCallback(
    (parsed: McdSaveData) => commit(() => syncTotalGearPower(parsed)),
    [commit]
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

      {!data || !history || !format ? (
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
            canUndo={canUndo(history)}
            canRedo={canRedo(history)}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onOpenNew={handleOpenNew}
            onExportJson={handleExportJson}
            onExportSav={handleExportSav}
            onExportDat={handleExportDat}
          />

          <nav className="tabs-bar" aria-label="编辑器功能模块">
            <div
              className="tabs-inner"
              role="tablist"
              aria-orientation="horizontal"
              aria-label="工作区标签页"
            >
              <button
                ref={(el) => {
                  tabRefs.current.overview = el;
                }}
                type="button"
                role="tab"
                aria-selected={activeTab === 'overview'}
                aria-controls="panel-overview"
                tabIndex={activeTab === 'overview' ? 0 : -1}
                className={`tab-btn${activeTab === 'overview' ? ' active' : ''}`}
                onClick={() => setActiveTab('overview')}
                onKeyDown={(e) => handleTabKeyDown(e, 'overview')}
                id="tab-overview"
              >
                <ShieldIcon size={16} />
                <span>角色概览</span>
              </button>
              <button
                ref={(el) => {
                  tabRefs.current.inventory = el;
                }}
                type="button"
                role="tab"
                aria-selected={activeTab === 'inventory'}
                aria-controls="panel-inventory"
                tabIndex={activeTab === 'inventory' ? 0 : -1}
                className={`tab-btn${activeTab === 'inventory' ? ' active' : ''}`}
                onClick={() => setActiveTab('inventory')}
                onKeyDown={(e) => handleTabKeyDown(e, 'inventory')}
                id="tab-inventory"
              >
                <BackpackIcon size={16} />
                <span>装备背包</span>
                <span className="tab-count">{itemCount}</span>
              </button>
              <button
                ref={(el) => {
                  tabRefs.current.missions = el;
                }}
                type="button"
                role="tab"
                aria-selected={activeTab === 'missions'}
                aria-controls="panel-missions"
                tabIndex={activeTab === 'missions' ? 0 : -1}
                className={`tab-btn${activeTab === 'missions' ? ' active' : ''}`}
                onClick={() => setActiveTab('missions')}
                onKeyDown={(e) => handleTabKeyDown(e, 'missions')}
                id="tab-missions"
              >
                <MapIcon size={16} />
                <span>关卡进度</span>
                <span className="tab-count">{missionCount}</span>
              </button>
              <button
                ref={(el) => {
                  tabRefs.current.cosmetics = el;
                }}
                type="button"
                role="tab"
                aria-selected={activeTab === 'cosmetics'}
                aria-controls="panel-cosmetics"
                tabIndex={activeTab === 'cosmetics' ? 0 : -1}
                className={`tab-btn${activeTab === 'cosmetics' ? ' active' : ''}`}
                onClick={() => setActiveTab('cosmetics')}
                onKeyDown={(e) => handleTabKeyDown(e, 'cosmetics')}
                id="tab-cosmetics"
              >
                <CosmeticsIcon size={16} />
                <span>外观收集</span>
                <span className="tab-count">{cosmeticCount}</span>
              </button>
              <button
                ref={(el) => {
                  tabRefs.current.json = el;
                }}
                type="button"
                role="tab"
                aria-selected={activeTab === 'json'}
                aria-controls="panel-json"
                tabIndex={activeTab === 'json' ? 0 : -1}
                className={`tab-btn${activeTab === 'json' ? ' active' : ''}`}
                onClick={() => setActiveTab('json')}
                onKeyDown={(e) => handleTabKeyDown(e, 'json')}
                id="tab-json"
              >
                <CodeIcon size={16} />
                <span>原始 JSON</span>
                {issues.length > 0 && (
                  <span
                    className="tab-count"
                    style={{
                      color: errorCount > 0 ? 'var(--danger-bright)' : 'var(--gold-bright)',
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
            {format.lossyDecode && (
              <div className="validation-bar is-error" role="alert" style={{ flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  <WarningIcon size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    <strong>有损解码警告：</strong>
                    {format.lossyDecodeReason?.trim()
                      ? `${/[。！？.!?]$/.test(format.lossyDecodeReason.trim()) ? format.lossyDecodeReason.trim() : `${format.lossyDecodeReason.trim()}。`}请务必保留原始存档备份。`
                      : '解码此存档时检测到无效字节，导出 .dat 或 .sav 可能会将其永久替换为 U+FFFD 替换字符，请务必保留原始存档备份。'}
                  </span>
                </div>
              </div>
            )}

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

            <div
              role="tabpanel"
              id={`panel-${activeTab}`}
              aria-labelledby={`tab-${activeTab}`}
            >
              {activeTab === 'overview' && (
                <OverviewTab
                  data={data}
                  onSetCurrency={handleSetCurrency}
                  onAddCurrency={handleAddCurrency}
                  onSetLevel={handleSetLevel}
                  onSetXp={handleSetXp}
                  onSetPlayerName={handleSetPlayerName}
                  onSetUnlockedDifficulty={handleSetUnlockedDifficulty}
                  onSetSelectedDifficulty={handleSetSelectedDifficulty}
                  onSetUnlockedThreat={handleSetUnlockedThreat}
                  onInspectEquippedSlot={handleInspectEquippedSlot}
                  onRequestBatchUpgrade={handleBatchUpgrade}
                  onRequestMaxEnchants={handleMaxEnchants}
                />
              )}

              {activeTab === 'inventory' && (
                <InventoryTab
                  data={data}
                  selectedIndex={selectedItemIndex}
                  onSelectIndex={handleSelectItem}
                  onAddItemFromCatalog={handleAddItemFromCatalog}
                  onUpdateItem={handleUpdateItem}
                  onReplaceItemRaw={handleReplaceItemRaw}
                  onEquip={handleEquip}
                  onUnequip={handleUnequip}
                  onDuplicate={handleDuplicateItem}
                  onDelete={handleDeleteItem}
                  onUpdateEnchantSlot={handleUpdateEnchantSlot}
                  onAddEnchantChunk={handleAddEnchantChunk}
                  onRemoveEnchantChunk={handleRemoveEnchantChunk}
                  onSetGilded={handleSetGilded}
                  onRemoveGilded={handleRemoveGilded}
                  onNotify={notify}
                />
              )}

              {activeTab === 'missions' && (
                <MissionsTab
                  data={data}
                  onSetMission={handleSetMission}
                  onRequestUnlockAll={handleUnlockAllMissions}
                />
              )}

              {activeTab === 'cosmetics' && (
                <CosmeticsTab
                  data={data}
                  onAddCosmetic={handleAddCosmetic}
                  onRemoveCosmetic={handleRemoveCosmetic}
                  onSelectEquippedCosmetic={handleSelectEquippedCosmetic}
                  onReplaceCosmeticsRaw={handleReplaceCosmeticsRaw}
                />
              )}

              {activeTab === 'json' && (
                <RawJsonTab
                  data={data}
                  issues={issues}
                  onApplyJson={handleApplyJson}
                  onDownloadJson={handleExportJson}
                  onNotify={notify}
                />
              )}
            </div>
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
