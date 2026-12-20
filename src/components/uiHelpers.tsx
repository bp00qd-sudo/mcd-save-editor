import type { McdEquipmentSlot, McdRarity } from '../core/types';
import {
  SwordIcon,
  BowIcon,
  ArmorIcon,
  ArtifactIcon,
  EmeraldIcon,
  GoldIcon,
  EyeIcon,
} from '../icons/Icons';

export const SLOT_LABELS: Record<string, string> = {
  MeleeGear: '近战武器',
  RangedGear: '远程武器',
  ArmorGear: '护甲',
  HotbarSlot1: '法器 1',
  HotbarSlot2: '法器 2',
  HotbarSlot3: '法器 3',
};

export const CATEGORY_LABELS: Record<string, string> = {
  all: '全部类型',
  melee: '近战武器',
  ranged: '远程武器',
  armor: '护甲',
  artifact: '法器',
};

export const RARITY_LABELS: Record<string, string> = {
  Common: '普通',
  Rare: '稀有',
  Unique: '独特',
};

export const DIFFICULTY_LABELS: Record<string, string> = {
  DEFAULT: '默认',
  ADVENTURE: '冒险',
  APOCALYPSE: '末日',
};

export const COSMETIC_CATEGORY_LABELS: Record<string, string> = {
  skin: '皮肤',
  cape: '披风',
  pet: '宠物',
  emote: '表情动作',
  flair: '特效装饰',
  other: '其他',
};

export function normalizeRarity(rarity?: string): McdRarity {
  if (rarity === 'Unique' || rarity === 'Rare' || rarity === 'Common') return rarity;
  return 'Common';
}

export function rarityBadgeClass(rarity?: string): string {
  const r = normalizeRarity(rarity);
  if (r === 'Unique') return 'badge badge-unique';
  if (r === 'Rare') return 'badge badge-rare';
  return 'badge badge-common';
}

export function CategoryIcon({
  category,
  size = 18,
  className,
}: {
  category?: string;
  size?: number;
  className?: string;
}) {
  switch (category) {
    case 'ranged':
      return <BowIcon size={size} className={className} />;
    case 'armor':
      return <ArmorIcon size={size} className={className} />;
    case 'artifact':
      return <ArtifactIcon size={size} className={className} />;
    case 'melee':
    default:
      return <SwordIcon size={size} className={className} />;
  }
}

export function CurrencyIcon({ type, size = 18 }: { type: string; size?: number }) {
  const key = type.toLowerCase();
  if (key.includes('emerald')) return <EmeraldIcon size={size} />;
  if (key.includes('gold')) return <GoldIcon size={size} />;
  if (key.includes('eye') || key.includes('ender')) {
    return <EyeIcon size={size} style={{ color: '#58c7bf' }} />;
  }
  return <GoldIcon size={size} />;
}

export function formatSlotLabel(slot?: McdEquipmentSlot): string {
  if (!slot) return '未装备';
  return SLOT_LABELS[slot] ?? slot;
}

export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  return n.toLocaleString('zh-CN');
}

export function triggerFileDownload(data: BlobPart, fileName: string, mimeType: string) {
  const blob = new Blob([data], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function inferSlotOptionsForCategory(category?: string): { slot: McdEquipmentSlot; label: string }[] {
  switch (category) {
    case 'melee':
      return [{ slot: 'MeleeGear', label: '近战武器' }];
    case 'ranged':
      return [{ slot: 'RangedGear', label: '远程武器' }];
    case 'armor':
      return [{ slot: 'ArmorGear', label: '护甲' }];
    case 'artifact':
      return [
        { slot: 'HotbarSlot1', label: '法器 1' },
        { slot: 'HotbarSlot2', label: '法器 2' },
        { slot: 'HotbarSlot3', label: '法器 3' },
      ];
    default:
      return [
        { slot: 'MeleeGear', label: '近战武器' },
        { slot: 'RangedGear', label: '远程武器' },
        { slot: 'ArmorGear', label: '护甲' },
        { slot: 'HotbarSlot1', label: '法器 1' },
        { slot: 'HotbarSlot2', label: '法器 2' },
        { slot: 'HotbarSlot3', label: '法器 3' },
      ];
  }
}

export function difficultyRank(diff?: string): number {
  switch ((diff ?? '').toUpperCase()) {
    case 'APOCALYPSE':
      return 3;
    case 'ADVENTURE':
      return 2;
    case 'DEFAULT':
      return 1;
    default:
      return 0;
  }
}

export function parseThreatNumber(threat?: string): number {
  if (!threat) return 0;
  const m = String(threat).match(/(\d+)/);
  return m ? Number(m[1]) : 0;
}

export function getJsonErrorLocation(text: string, err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  const posMatch = msg.match(/position\s+(\d+)/i);
  if (posMatch) {
    const pos = Number(posMatch[1]);
    const slice = text.slice(0, pos);
    const lines = slice.split('\n');
    const line = lines.length;
    const col = lines[lines.length - 1].length + 1;
    return `第 ${line} 行，第 ${col} 列：${msg}`;
  }
  return msg;
}
