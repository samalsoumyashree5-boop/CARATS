import Link from 'next/link';
import { cn } from '@/lib/utils/cn';

interface LogoProps {
  href?: string;
  collapsed?: boolean;
  variant?: 'default' | 'light';
  className?: string;
}

export function CaratsLogo({
  href = '/',
  collapsed = false,
  variant = 'default',
  className,
}: LogoProps) {
  const isLight = variant === 'light';
  const inner = (
    <span className={cn('inline-flex items-center gap-3 select-none', className)}>
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#541326] border border-[#C6A36B]/45 shadow-sm">
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M12 2.5L21 9.5L12 21.5L3 9.5L12 2.5Z"
            stroke="#F8F3EF"
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <path
            d="M3 9.5H21M12 2.5L8.6 9.5L12 21.5L15.4 9.5L12 2.5Z"
            stroke="#C6A36B"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!collapsed && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              'font-display text-lg font-bold tracking-[0.18em]',
              isLight ? 'text-[#F8F3EF]' : 'text-[var(--text-primary)]'
            )}
          >
            CARATS
          </span>
          <span
            className={cn(
              'text-[9px] font-medium uppercase tracking-[0.22em]',
              isLight ? 'text-[#E9D8D5]/75' : 'text-[var(--text-muted)]'
            )}
          >
            Command Workspace
          </span>
        </span>
      )}
    </span>
  );

  return href ? (
    <Link href={href} className="focus:outline-none">
      {inner}
    </Link>
  ) : (
    inner
  );
}
