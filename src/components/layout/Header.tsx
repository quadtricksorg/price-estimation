import { ArrowRight, Calculator, Download, FolderOpen, Home, LayoutGrid, Menu, MessageCircle, Share, SquarePlus } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { COMPANY_CONFIG, companyWhatsAppLink } from '../../config/company.config';
import { useInstallPrompt } from '../../hooks/useInstallPrompt';
import { Logo } from '../shared/Logo';
import { Modal } from '../shared/Modal';

const NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/calculator', label: 'Calculator', icon: Calculator },
  { to: '/services', label: 'Services', icon: LayoutGrid },
  { to: '/saved', label: 'Saved', icon: FolderOpen },
];

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const onCalculator = pathname.startsWith('/calculator');

  return (
    <header className="no-print fixed inset-x-0 top-0 z-50 px-3 pt-[max(env(safe-area-inset-top),0.75rem)] sm:px-4 sm:pt-4">
      <div className="glass mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-2xl bg-background/60 px-3 py-2.5 sm:px-4">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `inline-flex min-h-10 items-center rounded-full px-3.5 font-mono text-[11px] tracking-[0.18em] uppercase transition ${
                  isActive ? 'bg-white/8 text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {!onCalculator && (
            <Link to="/calculator" className="btn-glow btn-sm hidden sm:inline-flex">
              Get estimate <ArrowRight className="size-4" />
            </Link>
          )}
          <button className="icon-btn md:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen}>
            <Menu className="size-5" />
          </button>
        </div>
      </div>
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </header>
  );
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { canPrompt, installed, ios, promptInstall } = useInstallPrompt();
  const [showIosHelp, setShowIosHelp] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title="Menu" size="sm">
      <nav className="grid gap-1.5 pb-2" aria-label="Mobile">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            onClick={onClose}
            className={({ isActive }) =>
              `flex min-h-13 items-center gap-3 rounded-2xl px-4 text-[15px] font-medium transition ${
                isActive ? 'bg-white/8 text-foreground' : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
              }`
            }
          >
            <n.icon className="size-5" aria-hidden />
            {n.label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-2 grid gap-2 border-t border-border pt-4 pb-1">
        <a className="btn-whatsapp w-full" href={companyWhatsAppLink()} target="_blank" rel="noopener noreferrer">
          <MessageCircle className="size-4" /> Chat on WhatsApp
        </a>
        {!installed && canPrompt && (
          <button className="btn-glass w-full" onClick={() => promptInstall().then(onClose)}>
            <Download className="size-4" /> Install app
          </button>
        )}
        {!installed && !canPrompt && ios && (
          <>
            <button className="btn-glass w-full" onClick={() => setShowIosHelp((s) => !s)}>
              <Download className="size-4" /> Install on iPhone / iPad
            </button>
            {showIosHelp && (
              <p className="rounded-2xl bg-white/5 p-3 text-sm leading-relaxed text-muted-foreground">
                In Safari, tap <Share className="inline size-4 align-text-bottom" aria-label="Share" /> Share, then{' '}
                <SquarePlus className="inline size-4 align-text-bottom" aria-hidden /> <strong className="text-foreground">Add to Home Screen</strong>.
              </p>
            )}
          </>
        )}
        <p className="pt-1 text-center text-xs text-muted-foreground">{COMPANY_CONFIG.whatsapp.display}</p>
      </div>
    </Modal>
  );
}
