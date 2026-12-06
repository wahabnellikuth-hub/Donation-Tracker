import { BannerSettings, Language, NumberFormatMode } from '../types/tracker';

export function formatCurrency(
  amount: number,
  mode: NumberFormatMode = 'indian',
  lang: Language = 'ml'
): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;

  if (mode === 'compact') {
    if (safe >= 10000000) {
      const cr = (safe / 10000000).toFixed(2).replace(/\.00$/, '');
      return lang === 'ml' ? `₹${cr} കോടി` : `₹${cr} Cr`;
    }
    if (safe >= 100000) {
      const lakh = (safe / 100000).toFixed(2).replace(/\.00$/, '');
      return lang === 'ml' ? `₹${lakh} ലക്ഷം` : `₹${lakh} L`;
    }
    if (safe >= 1000) {
      const k = (safe / 1000).toFixed(1).replace(/\.0$/, '');
      return `₹${k}K`;
    }
    return `₹${Math.round(safe)}`;
  }

  const locale = mode === 'standard' ? 'en-US' : 'en-IN';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(safe));
}

export function roundQuantity(value: number): number {
  const safe = Number.isFinite(value) ? Math.max(0, value) : 0;
  return Math.round(safe * 100) / 100;
}

export function parseQuantityInput(raw: string): number | null {
  const trimmed = raw.replace(/½/g, ' 1/2').replace(/\s+/g, ' ').trim();
  if (!trimmed) return null;

  // Mixed fraction like "1 1/2" or "1-1/2"
  const mixedMatch = trimmed.match(/^(\d+)[\s-]+(\d+)\s*\/\s*(\d+)$/);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const num = Number(mixedMatch[2]);
    const den = Number(mixedMatch[3]);
    if (den <= 0) return null;
    return roundQuantity(whole + num / den);
  }

  // Simple fraction like "1/2"
  const fracMatch = trimmed.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (den <= 0) return null;
    return roundQuantity(num / den);
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return roundQuantity(parsed);
}

export function formatNumber(
  value: number,
  mode: NumberFormatMode = 'indian'
): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (mode === 'compact' && safe >= 1000) {
    if (safe >= 100000) return `${(safe / 100000).toFixed(1).replace(/\.0$/, '')}L`;
    return `${(safe / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  const locale = mode === 'standard' ? 'en-US' : 'en-IN';
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatQuantity(
  value: number,
  mode: NumberFormatMode = 'indian'
): string {
  const safe = roundQuantity(value);
  if (safe === 0) return '0';
  const whole = Math.floor(safe);
  const frac = safe - whole;
  if (Math.abs(frac - 0.5) < 0.001) {
    return whole === 0 ? '1/2' : `${formatNumber(whole, mode)} 1/2`;
  }
  return formatNumber(safe, mode);
}

export function calcPercentage(collected: number, target: number): number {
  if (!target || target <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((collected / target) * 100)));
}

export function formatLastUpdated(isoString: string, lang: Language): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  try {
    return new Intl.DateTimeFormat(lang === 'ml' ? 'ml-IN' : 'en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function isBannerScheduleActive(banner: BannerSettings, now = new Date()): boolean {
  if (!banner.isActive) return false;
  if (!banner.scheduleEnabled) return true;

  const nowMs = now.getTime();
  if (banner.scheduleStart) {
    const startMs = new Date(banner.scheduleStart).getTime();
    if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  }
  if (banner.scheduleEnd) {
    const endMs = new Date(banner.scheduleEnd).getTime();
    if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  }
  return true;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${digits}?text=${encoded}`;
}
