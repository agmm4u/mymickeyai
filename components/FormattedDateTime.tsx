'use client';

import type { ReactNode } from 'react';

type DateValue = Date | string | number;

function toDate(value: DateValue): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function TimeValue({ date, children }: { date: DateValue; children: (value: string) => ReactNode }) {
  const parsed = toDate(date);
  return <>{children(parsed ? parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '')}</>;
}

export function FormattedTime({ date }: { date: DateValue }) {
  const parsed = toDate(date);
  return <time dateTime={parsed?.toISOString()}>{parsed ? parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</time>;
}

export function FormattedDate({ date }: { date: DateValue }) {
  const parsed = toDate(date);
  return <time dateTime={parsed?.toISOString()}>{parsed ? parsed.toLocaleDateString() : ''}</time>;
}

export function FormattedDateTime({ date }: { date: DateValue }) {
  return <TimeValue date={date}>{time => <span>{time}</span>}</TimeValue>;
}
