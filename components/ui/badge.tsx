import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
  {
    variants: {
      variant: {
        default:
          'border-[#821E3B]/25 bg-[#821E3B]/10 text-[#541326] [data-theme=dark]:bg-[#821E3B]/30 [data-theme=dark]:text-[#F8F3EF]',
        violet:
          'border-[#B66A7C]/35 bg-[#B66A7C]/15 text-[#541326] [data-theme=dark]:text-[#E9D8D5]',
        cyan:
          'border-[#C6A36B]/40 bg-[#C6A36B]/14 text-[#541326] [data-theme=dark]:text-[#E9D8D5]',
        emerald:
          'border-emerald-700/25 bg-emerald-600/12 text-emerald-800 [data-theme=dark]:text-emerald-300',
        amber:
          'border-amber-700/25 bg-amber-600/12 text-amber-800 [data-theme=dark]:text-amber-300',
        red:
          'border-[#821E3B]/45 bg-[#821E3B]/15 text-[#821E3B] [data-theme=dark]:bg-[#821E3B]/40 [data-theme=dark]:text-[#F8F3EF]',
        urgent:
          'border-[#821E3B]/50 bg-[#821E3B] text-[#F8F3EF] shadow-xs',
        gold:
          'border-[#C6A36B]/45 bg-[#C6A36B]/16 text-[#541326] [data-theme=dark]:text-[#E9D8D5]',
        neutral:
          'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
