import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-blue-500/30 bg-blue-500/15 text-blue-300',
        violet: 'border-violet-500/30 bg-violet-500/15 text-violet-300',
        cyan: 'border-cyan-500/30 bg-cyan-500/15 text-cyan-300',
        emerald: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
        amber: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
        red: 'border-red-500/30 bg-red-500/15 text-red-300',
        neutral: 'border-white/10 bg-white/[0.06] text-zinc-300',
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
