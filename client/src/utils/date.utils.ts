const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const formatDateTime = (iso: string): string => dateTimeFormat.format(new Date(iso));

export const minutesUntil = (iso: string, now: number): number => {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 60_000));
};

/** Milliseconds as `m:ss` (e.g. 9:05), floored at 0:00. */
export const formatCountdown = (ms: number): string => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const seconds = String(totalSeconds % 60).padStart(2, '0');

  return `${Math.floor(totalSeconds / 60)}:${seconds}`;
};
