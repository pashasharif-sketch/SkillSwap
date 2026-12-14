import { LedgerEntry } from '../types/skillswap';

export function formatDateTime(ms: number): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms));
}

export function formatShortDate(ms: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(ms));
}

export function formatTimeOnly(ms: number): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms));
}

export function formatDayHeader(ms: number): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(ms));
}

export function formatRelativeTime(targetMs: number, nowMs: number = Date.now()): string {
  const diffMs = targetMs - nowMs;
  const absMins = Math.round(Math.abs(diffMs) / 60000);
  if (absMins < 1) return 'now';
  if (absMins < 60) {
    return diffMs >= 0 ? `in ${absMins}m` : `${absMins}m ago`;
  }
  const absHours = Math.floor(absMins / 60);
  const remMins = absMins % 60;
  if (absHours < 24) {
    const label = remMins > 0 ? `${absHours}h ${remMins}m` : `${absHours}h`;
    return diffMs >= 0 ? `in ${label}` : `${label} ago`;
  }
  const absDays = Math.floor(absHours / 24);
  const remHours = absHours % 24;
  const label = remHours > 0 ? `${absDays}d ${remHours}h` : `${absDays}d`;
  return diffMs >= 0 ? `in ${label}` : `${label} ago`;
}

export function formatToDateTimeLocalValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const min = pad(d.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export function downloadLedgerCsv(memberName: string, entries: LedgerEntry[]): void {
  const headers = [
    'Ledger ID',
    'Date',
    'Type',
    'Amount (Credits)',
    'Booking ID',
    'Skill Offer',
    'Counterparty',
    'Note',
  ];

  const escapeCsv = (value: string | number) => {
    const str = String(value);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = entries.map((e) => [
    e.id,
    new Date(e.createdAtMs).toISOString(),
    e.type,
    e.amount > 0 ? `+${e.amount}` : String(e.amount),
    e.bookingId,
    e.offerTitle,
    e.counterpartyName,
    e.note,
  ]);

  const csvContent = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => r.map(escapeCsv).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = memberName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.download = `skillswap-ledger-${slug}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
