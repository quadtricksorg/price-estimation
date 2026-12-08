import { Link } from 'react-router-dom';
import { COMPANY_CONFIG } from '../../config/company.config';

/** The QuadTricks emblem (vector, matches public/icons/logo.svg). */
export function Emblem({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="316 41 940 940" className={className} aria-hidden>
      <path
        fill="#0a0a0a"
        stroke="#0a0a0a"
        strokeWidth="14"
        strokeLinejoin="round"
        d="M818 120 L1024 120 L1024 633 L835 633 L835 362 L548 634 L548 690 L584 724 L814 724 L982 903 L506 903 L355 750 L355 576 Z"
      />
      <path fill="#ff7300" stroke="#ff7300" strokeWidth="14" strokeLinejoin="round" d="M1024 716 L1046 716 L1216 903 L1024 903 Z" />
    </svg>
  );
}

export function LogoChip({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const box = size === 'sm' ? 'size-8 rounded-lg' : size === 'lg' ? 'size-12 rounded-2xl' : 'size-9 rounded-xl';
  const icon = size === 'sm' ? 'size-6' : size === 'lg' ? 'size-9' : 'size-7';
  return (
    <span className={`grid shrink-0 place-items-center border border-border bg-logo-chip ${box}`}>
      <Emblem className={icon} />
    </span>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex min-w-0 items-center gap-2.5" aria-label={`${COMPANY_CONFIG.appName} home`}>
      <LogoChip />
      <span className="flex min-w-0 flex-col leading-none">
        <span className="truncate font-display text-[13px] font-semibold tracking-[0.2em] sm:tracking-[0.28em]">{COMPANY_CONFIG.wordmark}</span>
        {!compact && <span className="mt-1 font-mono text-[9.5px] tracking-[0.3em] text-primary uppercase">Estimate</span>}
      </span>
    </Link>
  );
}
