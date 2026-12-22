import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { McdSaveData, SaveValidationIssue } from '../core';
import { CodeIcon, CopyIcon, DownloadIcon, CheckIcon, WarningIcon, UndoIcon } from '../icons/Icons';
import { getJsonErrorLocation } from './uiHelpers';

interface RawJsonTabProps {
  data: McdSaveData;
  issues: SaveValidationIssue[];
  onApplyJson: (parsed: McdSaveData) => void;
  onDownloadJson: () => void;
  onNotify: (kind: 'success' | 'warning' | 'error' | 'info', msg: string) => void;
}

function parseSaveJsonDraft(text: string):
  | { ok: true; value: McdSaveData }
  | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: '根节点必须是 JSON 对象（{ ... }）' };
    }
    return { ok: true, value: parsed as McdSaveData };
  } catch (err) {
    return { ok: false, error: getJsonErrorLocation(text, err) };
  }
}

function countLines(text: string): number {
  let count = 1;
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 10) count++;
  }
  return count;
}

export function RawJsonTab({
  data,
  issues,
  onApplyJson,
  onDownloadJson,
  onNotify,
}: RawJsonTabProps) {
  const serialized = useMemo(() => JSON.stringify(data, null, 2), [data]);
  const [draft, setDraft] = useState(serialized);
  const [dirtyDraft, setDirtyDraft] = useState(false);
  const deferredDraft = useDeferredValue(draft);
  const isParseStale = deferredDraft !== draft;

  // Sync draft when data changes externally (undo/redo or other tabs), unless user has unapplied text edits
  useEffect(() => {
    if (!dirtyDraft) {
      setDraft(serialized);
    }
  }, [serialized, dirtyDraft]);

  const parseResult = useMemo(() => parseSaveJsonDraft(deferredDraft), [deferredDraft]);

  const lineCount = useMemo(() => countLines(deferredDraft), [deferredDraft]);
  const topKeysCount = useMemo(() => Object.keys(data).length, [data]);

  const handleFormat = () => {
    const fresh = parseSaveJsonDraft(draft);
    if (!fresh.ok) {
      onNotify('error', '当前 JSON 存在语法错误，无法格式化');
      return;
    }
    const formatted = JSON.stringify(fresh.value, null, 2);
    setDraft(formatted);
    setDirtyDraft(formatted !== serialized);
  };

  const handleRevert = () => {
    setDraft(serialized);
    setDirtyDraft(false);
    onNotify('info', '已还原为当前存档状态');
  };

  const handleApply = () => {
    const fresh = parseSaveJsonDraft(draft);
    if (!fresh.ok) {
      onNotify('error', `无法应用：${fresh.error}`);
      return;
    }
    onApplyJson(fresh.value);
    setDirtyDraft(false);
    onNotify('success', '已应用原始 JSON 修改（可随时撤销）');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      onNotify('success', '已复制 JSON 到剪贴板');
    } catch {
      onNotify('warning', '复制失败，请手动选中复制');
    }
  };

  return (
    <div className="json-view">
      <section className="panel">
        <div className="panel-header" style={{ flexWrap: 'wrap' }}>
          <div className="panel-title">
            <CodeIcon size={16} style={{ color: 'var(--rare-bright)' }} />
            <span>原始存档 JSON（保留全部未知与扩展字段）</span>
            <span className="badge">{topKeysCount} 个顶级键</span>
          </div>
          <div className="toolbar-row">
            <button
              type="button"
              className="btn btn-xs"
              onClick={handleFormat}
              disabled={!isParseStale && !parseResult.ok}
            >
              格式化缩进
            </button>
            <button type="button" className="btn btn-xs" onClick={handleCopy}>
              <CopyIcon size={12} /> 复制
            </button>
            <button type="button" className="btn btn-xs" onClick={onDownloadJson}>
              <DownloadIcon size={12} /> 下载 .json
            </button>
            <button type="button" className="btn btn-xs" onClick={handleRevert} disabled={!dirtyDraft}>
              <UndoIcon size={12} /> 放弃修改
            </button>
            <button
              type="button"
              className="btn btn-xs btn-emerald"
              onClick={handleApply}
              disabled={!dirtyDraft || (!isParseStale && !parseResult.ok)}
              id="btn-apply-raw-json"
            >
              <CheckIcon size={12} /> 应用到存档
            </button>
          </div>
        </div>
        <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="json-status-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {isParseStale ? (
                <span className="badge">校验中...</span>
              ) : parseResult.ok ? (
                <span className="badge badge-emerald">
                  <CheckIcon size={11} /> 语法有效
                </span>
              ) : (
                <span className="badge badge-danger">
                  <WarningIcon size={11} /> 语法错误
                </span>
              )}
              {dirtyDraft && <span className="badge badge-gold">存在未应用更改</span>}
              {!isParseStale && !parseResult.ok && (
                <span style={{ color: 'var(--danger-bright)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                  {parseResult.error}
                </span>
              )}
            </div>
            <span className="mono tabular" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {lineCount} 行 · {draft.length.toLocaleString('zh-CN')} 字符
            </span>
          </div>

          <textarea
            className="json-editor-textarea"
            spellCheck={false}
            value={draft}
            onChange={(e) => {
              const next = e.target.value;
              setDraft(next);
              setDirtyDraft(next !== serialized);
            }}
            aria-label="原始 JSON 编辑器"
            id="raw-json-textarea"
          />
        </div>
      </section>

      <section className="panel" aria-label="存档结构校验报告">
        <div className="panel-header">
          <div className="panel-title">
            <WarningIcon
              size={16}
              style={{
                color:
                  issues.some((i) => i.severity === 'error')
                    ? 'var(--danger-bright)'
                    : issues.length > 0
                      ? 'var(--gold-bright)'
                      : 'var(--emerald-bright)',
              }}
            />
            <span>结构与数值校验</span>
          </div>
          <span className={issues.length === 0 ? 'badge badge-emerald' : 'badge badge-gold'}>
            {issues.length === 0 ? '无异常' : `${issues.length} 条提示`}
          </span>
        </div>
        <div className="panel-body">
          {issues.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              当前存档结构完整，未发现异常字段、槽位冲突或越界数值。
            </p>
          ) : (
            <div className="issue-list">
              {issues.map((issue, idx) => (
                <div key={`${issue.code}-${issue.path}-${idx}`} className={`issue-item severity-${issue.severity}`}>
                  <WarningIcon size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ minWidth: 0 }}>
                    <div className="mono" style={{ fontSize: 11, opacity: 0.85 }}>
                      [{issue.severity.toUpperCase()}] {issue.path} ({issue.code})
                    </div>
                    <div>{issue.message}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
