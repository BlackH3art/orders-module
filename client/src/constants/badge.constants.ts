/** Tinted badge styles on dark (design: `text-{c}-300 bg-{c}-500/10 border-{c}-500/30`). */
export const BADGE_TONES = {
  success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  warning: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  info: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  danger: 'border-red-500/30 bg-red-500/10 text-red-300',
  refund: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
  neutral: 'border-border bg-muted text-muted-foreground',
} as const;
