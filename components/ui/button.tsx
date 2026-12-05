import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 disabled:pointer-events-none disabled:opacity-50 cursor-pointer [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-[0_1px_16px_-4px_rgba(59,130,246,0.55)] hover:from-blue-500 hover:to-violet-500 border border-white/10',
        secondary:
          'bg-white/[0.06] text-zinc-100 border border-white/10 hover:bg-white/[0.1] hover:border-white/15',
        outline:
          'border border-white/12 bg-transparent text-zinc-200 hover:bg-white/[0.05] hover:text-white',
        ghost: 'text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100',
        destructive:
          'bg-red-500/15 text-red-300 border border-red-500/30 hover:bg-red-500/25 hover:text-red-200',
        cyan:
          'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-11 rounded-xl px-6 text-sm',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
