import Link from 'next/link';
import { cn } from '@/lib/utils/cn';

interface LogoProps {
  href?: string;
  collapsed?: boolean;
  className?: string;
}

export function CaratsLogo({ href = '/', collapsed = false, className }: LogoProps) {
  const inner = (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/20 via-violet-500/20 to-cyan-500/20 border border-white/15 shadow-[0_0_20px_-6px_rgba(59,130,246,0.7)]">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M12 2L21 9.5L12 22L3 9.5L12 2Z"
            stroke="url(#caratsGrad)"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M3 9.5H21M12 2L8.5 9.5L12 22L15.5 9.5L12 2Z"
            stroke="url(#caratsGrad)"
            strokeWidth="1.4"
            strokeLinejoin="round"
            opacity="0.8"
          />
          <defs>
            <linearGradient id="caratsGrad" x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
              <stop stopColor="#60A5FA" />
              <stop offset="0.5" stopColor="#A78BFA" />
              <stop offset="1" stopColor="#22D3EE" />
            </linearGradient>
          </defs>
        </svg>
      </span>
      {!collapsed && (
        <span className="flex flex-col leading-none">
          <span className="text-sm font-semibold tracking-[0.14em] text-white">CARATS</span>
          <span className="text-[10px] font-medium tracking-wider text-zinc-400">
            AI OPERATIONS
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
