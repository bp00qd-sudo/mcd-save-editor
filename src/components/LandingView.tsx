import { useRef, useState, type DragEvent, type ChangeEvent } from 'react';
import {
  BrandMark,
  UploadIcon,
  LockIcon,
  FolderOpenIcon,
  CopyIcon,
  CheckIcon,
  SparklesIcon,
  WarningIcon,
} from '../icons/Icons';

const PC_SAVE_PATH = '%HOMEPATH%\\Saved Games\\Mojang Studios\\Dungeons\\<ID>\\Characters\\';

interface LandingViewProps {
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
  loading: boolean;
  error: string | null;
  onNotify: (kind: 'success' | 'warning' | 'error' | 'info', msg: string) => void;
}

export function LandingView({
  onFileSelected,
  onLoadSample,
  loading,
  error,
  onNotify,
}: LandingViewProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [copiedPath, setCopiedPath] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragging) setDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
      e.target.value = '';
    }
  };

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText(PC_SAVE_PATH);
      setCopiedPath(true);
      onNotify('success', '已复制 PC 存档路径');
      window.setTimeout(() => setCopiedPath(false), 1800);
    } catch {
      onNotify('warning', '复制失败，请手动选中路径复制');
    }
  };

  return (
    <main className="landing-shell">
      <div className="landing-card">
        <section className="landing-hero">
          <div className="landing-hero-mark">
            <BrandMark size={40} />
          </div>
          <h1 className="landing-title">我的世界：地下城 存档编辑器</h1>
          <p className="landing-subtitle">
            支持 PC 端 D001 加密 <code>.dat</code>、iOS/UE4 明文 <code>.sav</code> 与 <code>.json</code> 角色存档。
            可视化编辑绿宝石、黄金、等级、装备战力、附魔、镀金词条、关卡进度与外观，无损保留全部未知字段。
          </p>
        </section>

        <div
          className={`dropzone${dragging ? ' dragging' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          aria-label="拖放或点击上传存档文件"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".dat,.sav,.json,application/json,application/octet-stream"
            className="sr-only"
            onChange={handleInputChange}
            id="save-file-input"
          />

          <div className="dropzone-icon-box">
            <UploadIcon size={24} />
          </div>

          <div className="dropzone-heading">
            {loading
              ? '正在本地解密并解析存档...'
              : dragging
                ? '松开鼠标以导入存档'
                : '拖放角色存档到此，或点击选择文件'}
          </div>
          <div className="dropzone-desc">
            支持 PC <code>.dat</code>（AES-256-ECB 自动加解密）、iOS/UE4 <code>Character*.sav</code>（明文 JSON）与 <code>.json</code>，
            导出时自动还原原始格式、缩进与结尾换行。
          </div>

          <div className="dropzone-actions" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="btn btn-emerald btn-lg"
              disabled={loading}
              onClick={() => inputRef.current?.click()}
              id="btn-select-file"
            >
              <FolderOpenIcon size={18} />
              <span>选择存档文件</span>
            </button>
            <button
              type="button"
              className="btn btn-lg"
              disabled={loading}
              onClick={onLoadSample}
              id="btn-load-sample"
            >
              <SparklesIcon size={17} style={{ color: 'var(--gold-bright)' }} />
              <span>加载示例存档体验</span>
            </button>
          </div>

          {error && (
            <div className="dropzone-error" role="alert" onClick={(e) => e.stopPropagation()}>
              <WarningIcon size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}
        </div>

        <section className="landing-info-grid" aria-label="隐私说明与存档路径">
          <div className="info-box">
            <div className="info-box-title">
              <LockIcon size={15} style={{ color: 'var(--emerald-bright)' }} />
              <span>100% 本地浏览器解析</span>
            </div>
            <p className="info-box-text">
              存档解析、加解密与重新打包均在您的浏览器内存中完成，存档不会上传到任何服务器。
              修改并覆盖原存档前，建议先备份一份原始 <code>.dat</code> / <code>.sav</code> 文件。
            </p>
          </div>

          <div className="info-box">
            <div className="info-box-title">
              <FolderOpenIcon size={15} style={{ color: 'var(--gold-bright)' }} />
              <span>常见存档目录</span>
            </div>
            <p className="info-box-text">
              PC 版（<code>.dat</code>）：
            </p>
            <div className="path-copy-row">
              <code className="path-code" title={PC_SAVE_PATH}>
                {PC_SAVE_PATH}
              </code>
              <button
                type="button"
                className="btn btn-xs"
                onClick={handleCopyPath}
                id="btn-copy-save-path"
              >
                {copiedPath ? <CheckIcon size={12} style={{ color: 'var(--emerald-bright)' }} /> : <CopyIcon size={12} />}
                <span>{copiedPath ? '已复制' : '复制'}</span>
              </button>
            </div>
            <p className="info-box-text" style={{ marginTop: 2 }}>
              iOS / UE4 版：请选择 <code>Saved/SaveGames/Character*.sav</code>（请勿上传 <code>GlobalSave.sav</code>）。
            </p>
          </div>
        </section>

        <section className="landing-capabilities" aria-label="功能概览">
          <div className="cap-item">
            <span className="cap-label">无损格式往返</span>
            <span className="cap-desc">自动识别 PC D001 .dat、iOS .sav 与 JSON，保留所有未知字段</span>
          </div>
          <div className="cap-item">
            <span className="cap-label">装备与附魔编辑</span>
            <span className="cap-desc">中英文双语检索、战力滑块、稀有度、镀金与 3×3 附魔槽</span>
          </div>
          <div className="cap-item">
            <span className="cap-label">快捷强化与撤销</span>
            <span className="cap-desc">批量升级装备、绿宝石/黄金预设、多步撤销与重做</span>
          </div>
          <div className="cap-item">
            <span className="cap-label">完全离线单文件</span>
            <span className="cap-desc">零外部 CDN 依赖，下载 HTML 后断网也能直接使用</span>
          </div>
        </section>
      </div>
    </main>
  );
}
