const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const formatDateTime = (iso: string): string => dateTimeFormat.format(new Date(iso));

export const minutesUntil = (iso: string, now: number): number => {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 60_000));
};
