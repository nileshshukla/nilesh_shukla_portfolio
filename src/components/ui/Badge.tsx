import type { ReactNode } from 'react';

type Tone = 'neutral' | 'blue' | 'violet' | 'emerald' | 'amber' | 'rose';

const TONES: Record<Tone, string> = {
  neutral: 'border-line text-ink-muted bg-white/[0.02]',
  blue: 'border-sky-400/25 text-sky-200 bg-sky-400/[0.07]',
  violet: 'border-violet-400/25 text-violet-200 bg-violet-400/[0.07]',
  emerald: 'border-emerald-400/25 text-emerald-200 bg-emerald-400/[0.07]',
  amber: 'border-amber-400/30 text-amber-200 bg-amber-400/[0.07]',
  rose: 'border-rose-400/30 text-rose-200 bg-rose-400/[0.07]',
};

export function Badge({ children, tone = 'neutral', className = '' }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
