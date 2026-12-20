import {
  BrandMark,
  UndoIcon,
  RedoIcon,
  FolderOpenIcon,
  CodeIcon,
  DownloadIcon,
} from '../icons/Icons';

interface HeaderBarProps {
  fileName: string;
  formatLabel: string;
  isEncrypted: boolean;
  isPlainSav: boolean;
  isDirty: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onOpenNew: () => void;
  onExportJson: () => void;
  onExportSav: () => void;
  onExportDat: () => void;
}

export function HeaderBar({
  fileName,
  formatLabel,
  isEncrypted,
  isPlainSav,
  isDirty,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpenNew,
  onExportJson,
  onExportSav,
  onExportDat,
}: HeaderBarProps) {
  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="header-brand">
          <BrandMark size={30} />
          <div className="header-title-group">
            <div className="header-title-row">
              <span className="header-brand-title">地下城存档编辑器</span>
              <span className={isEncrypted ? 'badge badge-emerald' : 'badge badge-rare'}>
                {formatLabel}
              </span>
              {isDirty && (
                <span className="dirty-indicator" title="当前存档有尚未导出的修改">
                  <span className="dirty-dot" />
                  <span>未保存</span>
                </span>
              )}
            </div>
            <div className="header-file-meta">
              <span className="header-filename" title={fileName}>
                {fileName}
              </span>
            </div>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-sm btn-icon"
            onClick={onUndo}
            disabled={!canUndo}
            title="撤销 (Ctrl+Z)"
            aria-label="撤销"
            id="btn-undo"
          >
            <UndoIcon size={15} />
          </button>
          <button
            type="button"
            className="btn btn-sm btn-icon"
            onClick={onRedo}
            disabled={!canRedo}
            title="重做 (Ctrl+Y)"
            aria-label="重做"
            id="btn-redo"
          >
            <RedoIcon size={15} />
          </button>

          <div className="header-divider" />

          <button
            type="button"
            className="btn btn-sm"
            onClick={onOpenNew}
            title="重新打开或切换其他存档文件"
            id="btn-open-new"
          >
            <FolderOpenIcon size={15} />
            <span className="btn-label-mobile-hide">打开新存档</span>
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={onExportJson}
            title="导出为可读的格式化明文 JSON 文件"
            id="btn-export-json"
          >
            <CodeIcon size={15} />
            <span className="btn-label-mobile-hide">导出 .json</span>
          </button>

          {isPlainSav ? (
            <>
              <button
                type="button"
                className="btn btn-sm"
                onClick={onExportDat}
                title="转换为 PC 端可用的 D001 加密 .dat 存档"
                id="btn-export-dat"
              >
                <DownloadIcon size={15} />
                <span className="btn-label-mobile-hide">转为 .dat</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-emerald"
                onClick={onExportSav}
                title="保持原始明文紧凑 JSON 格式导出为 .sav 存档（iOS/UE4）"
                id="btn-export-sav"
              >
                <DownloadIcon size={15} />
                <span>导出存档 (.sav)</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-sm btn-emerald"
              onClick={onExportDat}
              title="导出为游戏可直接读取的 D001 加密 .dat 存档"
              id="btn-export-dat"
            >
              <DownloadIcon size={15} />
              <span>导出存档 (.dat)</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
