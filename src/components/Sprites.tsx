import { useState } from 'react';
import {
  getCurrencyImageUrl,
  getEnchantImageUrl,
  getItemImageUrl,
} from '../assets/imageManifest';
import { lookupEnchantment, lookupItem } from '../data';
import { EnchantIcon } from '../icons/Icons';
import { CategoryIcon, CurrencyIcon } from './uiHelpers';

interface ItemSpriteProps {
  id: string;
  category?: string;
  size?: number;
  className?: string;
  alt?: string;
  eager?: boolean;
}

export function ItemSprite({
  id,
  category,
  size = 64,
  className,
  alt,
  eager = false,
}: ItemSpriteProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const meta = lookupItem(id);
  const url = getItemImageUrl(id, meta?.id);

  if (!url || failedUrl === url) {
    return (
      <CategoryIcon
        category={category ?? meta?.category}
        size={Math.max(18, Math.round(size * 0.56))}
        className={className}
      />
    );
  }

  return (
    <img
      src={url}
      alt={alt ?? meta?.nameZh ?? id}
      width={size}
      height={size}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      className={className ? `sprite-img ${className}` : 'sprite-img'}
      style={{ width: size, height: size }}
      onError={() => setFailedUrl(url)}
    />
  );
}

interface EnchantSpriteProps {
  id: string;
  size?: number;
  className?: string;
  alt?: string;
  eager?: boolean;
}

export function EnchantSprite({
  id,
  size = 32,
  className,
  alt,
  eager = false,
}: EnchantSpriteProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const meta = lookupEnchantment(id);
  const url = getEnchantImageUrl(id, meta?.id);

  if (!url || failedUrl === url) {
    return (
      <EnchantIcon
        size={Math.max(14, Math.round(size * 0.65))}
        className={className}
      />
    );
  }

  return (
    <img
      src={url}
      alt={alt ?? meta?.nameZh ?? id}
      width={size}
      height={size}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      className={className ? `sprite-img enchant-sprite-img ${className}` : 'sprite-img enchant-sprite-img'}
      style={{ width: size, height: size }}
      onError={() => setFailedUrl(url)}
    />
  );
}

interface CurrencySpriteProps {
  type: string;
  size?: number;
  className?: string;
}

export function CurrencySprite({
  type,
  size = 28,
  className,
}: CurrencySpriteProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = getCurrencyImageUrl(type);

  if (!url || failedUrl === url) {
    return <CurrencyIcon type={type} size={size} />;
  }

  return (
    <img
      src={url}
      alt={type}
      width={size}
      height={size}
      loading="eager"
      decoding="async"
      draggable={false}
      className={className ? `sprite-img currency-sprite-img ${className}` : 'sprite-img currency-sprite-img'}
      style={{ width: size, height: size }}
      onError={() => setFailedUrl(url)}
    />
  );
}
