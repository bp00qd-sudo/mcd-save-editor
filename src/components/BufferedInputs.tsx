import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type TouchEvent,
} from 'react';

const RANGE_COMMIT_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

export interface BufferedRangeProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'type' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'step'
  > {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onCommit: (value: number) => void;
  /** Optional live preview callback while dragging or stepping, cleared with `null` on commit/reset. */
  onPreviewChange?: (value: number | null) => void;
}

/**
 * Controlled range input that keeps a local draft while dragging or stepping
 * and commits `onCommit` once on release/blur so undo history is not flooded.
 */
export function BufferedRange({
  value,
  min,
  max,
  step,
  onCommit,
  onPreviewChange,
  onPointerDown,
  onPointerUp,
  onMouseDown,
  onMouseUp,
  onTouchStart,
  onTouchEnd,
  onKeyUp,
  onBlur,
  ...rest
}: BufferedRangeProps) {
  const [draft, setDraft] = useState<number | null>(null);
  const draftRef = useRef<number | null>(null);
  const lastCommittedRef = useRef<number>(value);
  const draggingRef = useRef(false);
  const cleanupWindowListenersRef = useRef<(() => void) | null>(null);
  const onCommitRef = useRef(onCommit);
  const onPreviewChangeRef = useRef(onPreviewChange);

  onCommitRef.current = onCommit;
  onPreviewChangeRef.current = onPreviewChange;

  const detachWindowListeners = () => {
    if (cleanupWindowListenersRef.current) {
      cleanupWindowListenersRef.current();
      cleanupWindowListenersRef.current = null;
    }
  };

  const commitDraft = () => {
    draggingRef.current = false;
    detachWindowListeners();
    const current = draftRef.current;
    if (current === null) return;
    draftRef.current = null;
    setDraft(null);
    onPreviewChangeRef.current?.(null);
    if (current !== lastCommittedRef.current) {
      lastCommittedRef.current = current;
      onCommitRef.current(current);
    }
  };

  const startDrag = () => {
    if (draggingRef.current) return;
    draggingRef.current = true;
    if (typeof window === 'undefined') return;
    const handleEnd = () => commitDraft();
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    window.addEventListener('mouseup', handleEnd);
    window.addEventListener('touchend', handleEnd);
    window.addEventListener('touchcancel', handleEnd);
    cleanupWindowListenersRef.current = () => {
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchend', handleEnd);
      window.removeEventListener('touchcancel', handleEnd);
    };
  };

  useEffect(() => {
    lastCommittedRef.current = value;
    if (!draggingRef.current && draftRef.current !== null) {
      draftRef.current = null;
      setDraft(null);
      onPreviewChangeRef.current?.(null);
    }
  }, [value]);

  useEffect(() => {
    return () => {
      detachWindowListeners();
      if (draftRef.current !== null) {
        onPreviewChangeRef.current?.(null);
      }
    };
  }, []);

  const handlePointerDown = (e: PointerEvent<HTMLInputElement>) => {
    startDrag();
    onPointerDown?.(e);
  };

  const handleMouseDown = (e: MouseEvent<HTMLInputElement>) => {
    startDrag();
    onMouseDown?.(e);
  };

  const handleTouchStart = (e: TouchEvent<HTMLInputElement>) => {
    startDrag();
    onTouchStart?.(e);
  };

  const handlePointerUp = (e: PointerEvent<HTMLInputElement>) => {
    commitDraft();
    onPointerUp?.(e);
  };

  const handleMouseUp = (e: MouseEvent<HTMLInputElement>) => {
    commitDraft();
    onMouseUp?.(e);
  };

  const handleTouchEnd = (e: TouchEvent<HTMLInputElement>) => {
    commitDraft();
    onTouchEnd?.(e);
  };

  const handleKeyUp = (e: KeyboardEvent<HTMLInputElement>) => {
    if (RANGE_COMMIT_KEYS.has(e.key)) {
      commitDraft();
    }
    onKeyUp?.(e);
  };

  const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
    commitDraft();
    onBlur?.(e);
  };

  return (
    <input
      {...rest}
      type="range"
      min={min}
      max={max}
      step={step}
      value={draft ?? value}
      onChange={(e) => {
        const next = Number(e.target.value);
        if (!Number.isFinite(next)) return;
        draftRef.current = next;
        setDraft(next);
        onPreviewChangeRef.current?.(next);
      }}
      onPointerDown={handlePointerDown}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      onPointerUp={handlePointerUp}
      onMouseUp={handleMouseUp}
      onTouchEnd={handleTouchEnd}
      onKeyUp={handleKeyUp}
      onBlur={handleBlur}
    />
  );
}

export interface BufferedNumberInputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'type' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'step'
  > {
  value: number;
  min?: number;
  max?: number;
  step?: number | string;
  /** Truncates parsed numbers to integers when true. */
  integer?: boolean;
  /** Clamps out-of-range numbers to [min, max] when true; rejects them when false. Defaults to true. */
  clamp?: boolean;
  /** Optional extra validation predicate run before committing. */
  validate?: (value: number) => boolean;
  onCommit: (value: number) => void;
}

/**
 * Controlled numeric input that buffers text as a local string while focused so users
 * can clear and retype values freely, committing once on Enter/blur and reverting on Escape.
 */
export function BufferedNumberInput({
  value,
  min,
  max,
  step,
  integer = false,
  clamp = true,
  validate,
  onCommit,
  onFocus,
  onBlur,
  onKeyDown,
  ...rest
}: BufferedNumberInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const draftRef = useRef<string | null>(null);
  const focusedRef = useRef(false);
  const escapedRef = useRef(false);
  const originalTextRef = useRef<string>(String(value));
  const lastCommittedRef = useRef<number>(value);
  const prevExternalValueRef = useRef<number>(value);

  useEffect(() => {
    const externalChanged = !Object.is(value, prevExternalValueRef.current);
    prevExternalValueRef.current = value;
    if (!focusedRef.current) {
      lastCommittedRef.current = value;
      if (draftRef.current !== null) {
        draftRef.current = null;
        setDraft(null);
      }
      return;
    }
    if (externalChanged) {
      const nextText = String(value);
      lastCommittedRef.current = value;
      originalTextRef.current = nextText;
      escapedRef.current = false;
      draftRef.current = nextText;
      setDraft(nextText);
    }
  }, [value]);

  const normalizeNumber = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (trimmed === '') return null;
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) return null;
    let next = integer ? Math.trunc(parsed) : parsed;
    if (clamp) {
      if (min !== undefined && next < min) next = min;
      if (max !== undefined && next > max) next = max;
    } else {
      if (min !== undefined && next < min) return null;
      if (max !== undefined && next > max) return null;
    }
    if (validate && !validate(next)) return null;
    return next;
  };

  const commitDraft = (keepFocused: boolean) => {
    const raw = draftRef.current;
    if (raw === null) {
      if (!keepFocused) {
        draftRef.current = null;
        setDraft(null);
      }
      return;
    }

    if (raw === originalTextRef.current) {
      if (keepFocused) {
        return;
      }
      draftRef.current = null;
      setDraft(null);
      return;
    }

    const parsed = normalizeNumber(raw);
    if (parsed === null) {
      const restored = String(lastCommittedRef.current);
      if (keepFocused) {
        originalTextRef.current = restored;
        draftRef.current = restored;
        setDraft(restored);
      } else {
        draftRef.current = null;
        setDraft(null);
      }
      return;
    }

    const normalizedText = String(parsed);
    const changed = parsed !== lastCommittedRef.current;
    lastCommittedRef.current = parsed;
    originalTextRef.current = normalizedText;
    if (keepFocused) {
      draftRef.current = normalizedText;
      setDraft(normalizedText);
    } else {
      draftRef.current = null;
      setDraft(null);
    }
    if (changed) {
      onCommit(parsed);
    }
  };

  const handleFocus = (e: FocusEvent<HTMLInputElement>) => {
    focusedRef.current = true;
    escapedRef.current = false;
    lastCommittedRef.current = value;
    const initial = String(value);
    originalTextRef.current = initial;
    draftRef.current = initial;
    setDraft(initial);
    onFocus?.(e);
  };

  const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
    focusedRef.current = false;
    if (escapedRef.current) {
      escapedRef.current = false;
      draftRef.current = null;
      setDraft(null);
      onBlur?.(e);
      return;
    }
    commitDraft(false);
    onBlur?.(e);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitDraft(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      escapedRef.current = true;
      const restored = String(lastCommittedRef.current);
      originalTextRef.current = restored;
      draftRef.current = restored;
      setDraft(restored);
      e.currentTarget.blur();
    }
    onKeyDown?.(e);
  };

  return (
    <input
      {...rest}
      type="number"
      min={min}
      max={max}
      step={step}
      value={draft ?? String(value)}
      onChange={(e) => {
        const next = e.target.value;
        if (!focusedRef.current) {
          if (typeof document !== 'undefined' && document.activeElement === e.currentTarget) {
            focusedRef.current = true;
            lastCommittedRef.current = value;
            originalTextRef.current = String(value);
          } else {
            const parsed = normalizeNumber(next);
            if (parsed !== null && parsed !== lastCommittedRef.current) {
              lastCommittedRef.current = parsed;
              onCommit(parsed);
            }
            return;
          }
        }
        escapedRef.current = false;
        draftRef.current = next;
        setDraft(next);
      }}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    />
  );
}
