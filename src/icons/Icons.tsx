import type { SVGProps } from 'react';

export interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

const baseProps = (size: number, props: IconProps) => {
  const { className, ...rest } = props;
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'square' as const,
    strokeLinejoin: 'miter' as const,
    className: className ? `mcd-icon ${className}` : 'mcd-icon',
    'aria-hidden': true,
    ...rest,
  };
};

export function SwordIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M14.5 3.5h6v6l-9.5 9.5-3.5-3.5L14.5 3.5z" fill="currentColor" fillOpacity="0.16" />
      <path d="M14.5 3.5h6v6l-9.5 9.5" />
      <path d="M11 19l-6-6" />
      <path d="M4 20l4-4" />
      <path d="M3 18l3 3" />
    </svg>
  );
}

export function BowIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M5 19c2-7 7-12 14-14" />
      <path d="M5 19l14-14" strokeDasharray="0" opacity="0.45" />
      <path d="M9 15L19 5" />
      <path d="M14 5h5v5" />
      <path d="M5 15v4h4" />
    </svg>
  );
}

export function ArmorIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M8 4H4v5l2.5 1V20h11V10L20 9V4h-4l-1.5 2.5h-5L8 4z"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <path d="M8 4H4v5l2.5 1V20h11V10L20 9V4h-4l-1.5 2.5h-5L8 4z" />
      <path d="M12 6.5V14" opacity="0.5" />
    </svg>
  );
}

export function ArtifactIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <polygon
        points="12,3 19,8 19,16 12,21 5,16 5,8"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <polygon points="12,3 19,8 19,16 12,21 5,16 5,8" />
      <polygon points="12,8 15,12 12,16 9,12" fill="currentColor" />
    </svg>
  );
}

export function EmeraldIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)} stroke="none">
      <polygon points="12,2 20,7 20,17 12,22 4,17 4,7" fill="#1e8e5a" />
      <polygon points="12,2 20,7 12,10 4,7" fill="#6ee7b7" />
      <polygon points="12,10 20,7 20,17 12,22" fill="#2ec27e" />
      <polygon points="12,10 4,7 4,17 12,22" fill="#1b7a4e" />
      <polygon points="12,7 16,9.5 16,14.5 12,17 8,14.5 8,9.5" fill="#5ce0a0" fillOpacity="0.55" />
    </svg>
  );
}

export function GoldIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)} stroke="none">
      <polygon points="4,15 11,19 20,13 13,9" fill="#f5b82e" />
      <polygon points="4,15 11,19 11,15 4,11" fill="#b87e04" />
      <polygon points="4,11 11,15 20,9 13,5" fill="#fde07a" />
      <polygon points="11,15 20,9 20,13 11,19" fill="#d49506" />
      <polygon points="4,11 13,5 20,9 11,15" fill="none" stroke="#8f6002" strokeWidth="1" />
    </svg>
  );
}

export function EyeIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z" fill="currentColor" fillOpacity="0.16" />
      <rect x="10" y="10" width="4" height="4" fill="currentColor" />
    </svg>
  );
}

export function StarXpIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <polygon
        points="12,3 14.8,8.8 21,9.6 16.4,14 17.6,20.2 12,17.2 6.4,20.2 7.6,14 3,9.6 9.2,8.8"
        fill="currentColor"
        fillOpacity="0.2"
      />
    </svg>
  );
}

export function EnchantIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <polygon points="12,3 21,12 12,21 3,12" fill="currentColor" fillOpacity="0.16" />
      <polygon points="12,7 17,12 12,17 7,12" />
      <rect x="11" y="11" width="2" height="2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function GildedIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M3 18h18v-9l-4.5 3.5L12 6l-4.5 6.5L3 9v9z" fill="currentColor" fillOpacity="0.25" />
      <path d="M3 20h18" />
    </svg>
  );
}

export function ShieldIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M12 3L4 6v6c0 5 3.4 8.2 8 9.5 4.6-1.3 8-4.5 8-9.5V6l-8-3z" fill="currentColor" fillOpacity="0.16" />
      <path d="M12 7v9" opacity="0.55" />
      <path d="M8.5 11h7" opacity="0.55" />
    </svg>
  );
}

export function MapIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z" fill="currentColor" fillOpacity="0.12" />
      <path d="M9 4v14" />
      <path d="M15 6v14" />
    </svg>
  );
}

export function CosmeticsIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <rect x="5" y="4" width="14" height="12" fill="currentColor" fillOpacity="0.15" />
      <rect x="8.5" y="8" width="2.5" height="2.5" fill="currentColor" stroke="none" />
      <rect x="13" y="8" width="2.5" height="2.5" fill="currentColor" stroke="none" />
      <path d="M8 16v4h8v-4" />
    </svg>
  );
}

export function UploadIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M12 16V4" />
      <path d="M7 9l5-5 5 5" />
      <path d="M4 16v4h16v-4" />
    </svg>
  );
}

export function DownloadIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M12 4v12" />
      <path d="M7 11l5 5 5-5" />
      <path d="M4 16v4h16v-4" />
    </svg>
  );
}

export function UndoIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M9 7H4v5" />
      <path d="M4 7l5 5" opacity="0" />
      <path d="M4.5 11.5A7.5 7.5 0 1 1 8 18" />
    </svg>
  );
}

export function RedoIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M15 7h5v5" />
      <path d="M19.5 11.5A7.5 7.5 0 1 0 16 18" />
    </svg>
  );
}

export function CopyIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <rect x="9" y="9" width="11" height="11" fill="currentColor" fillOpacity="0.12" />
      <path d="M5 15H4V4h11v1" />
    </svg>
  );
}

export function TrashIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M4 7h16" />
      <path d="M9 4h6v3H9z" />
      <path d="M6 7l1 13h10l1-13" fill="currentColor" fillOpacity="0.12" />
      <path d="M10 11v5" />
      <path d="M14 11v5" />
    </svg>
  );
}

export function PlusIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

export function SearchIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15l5 5" />
    </svg>
  );
}

export function CodeIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M8 7l-5 5 5 5" />
      <path d="M16 7l5 5-5 5" />
      <path d="M14 5l-4 14" opacity="0.6" />
    </svg>
  );
}

export function SparklesIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" fill="currentColor" fillOpacity="0.2" />
      <path d="M19 16v4M17 18h4" strokeWidth="1.8" />
    </svg>
  );
}

export function WarningIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <polygon points="12,3 22,20 2,20" fill="currentColor" fillOpacity="0.16" />
      <path d="M12 9v5" />
      <rect x="11" y="16" width="2" height="2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CheckIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M4 12.5l5 5L20 6.5" />
    </svg>
  );
}

export function CloseIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );
}

export function FolderOpenIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M3 6h6l2 2h10v11H3V6z" fill="currentColor" fillOpacity="0.14" />
    </svg>
  );
}

export function LockIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <rect x="5" y="11" width="14" height="9" fill="currentColor" fillOpacity="0.16" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function GiftIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <rect x="4" y="9" width="16" height="11" fill="currentColor" fillOpacity="0.14" />
      <path d="M3 9h18v3H3z" />
      <path d="M12 9v11" />
      <path d="M12 9c-1-3-5-4-5-1.5S10.5 9 12 9zm0 0c1-3 5-4 5-1.5S13.5 9 12 9z" />
    </svg>
  );
}

export function PowerIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <polygon points="13,2 4,14 11,14 10,22 20,10 13,10" fill="currentColor" fillOpacity="0.2" />
    </svg>
  );
}

export function BackpackIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <rect x="5" y="7" width="14" height="13" fill="currentColor" fillOpacity="0.16" />
      <path d="M9 7V5a3 3 0 0 1 6 0v2" />
      <path d="M5 13h14" />
      <rect x="10" y="12" width="4" height="3" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="4" fill="#171a20" stroke="#343a46" strokeWidth="2" />
      <rect x="2" y="2" width="28" height="2" fill="rgba(255,248,232,0.08)" />
      <polygon points="16,5 25,10.5 25,21.5 16,27 7,21.5 7,10.5" fill="#1e8e5a" />
      <polygon points="16,5 25,10.5 16,15 7,10.5" fill="#6ee7b7" />
      <polygon points="16,15 25,10.5 25,21.5 16,27" fill="#2ec27e" />
      <polygon points="16,15 7,10.5 7,21.5 16,27" fill="#166c44" />
      <polygon points="16,10 20.5,12.7 20.5,18.3 16,21 11.5,18.3 11.5,12.7" fill="#e5a50a" fillOpacity="0.22" />
    </svg>
  );
}
