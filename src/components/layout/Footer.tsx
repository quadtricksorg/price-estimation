import { ExternalLink, Mail, MapPin, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { COMPANY_CONFIG, companyWhatsAppLink } from '../../config/company.config';
import { LogoChip } from '../shared/Logo';

export function Footer() {
  const socials = Object.entries(COMPANY_CONFIG.social).filter(([, url]) => !!url);
  return (
    <footer className="no-print mt-20 border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <LogoChip />
            <span className="font-display text-sm font-semibold tracking-[0.28em]">{COMPANY_CONFIG.wordmark}</span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">{COMPANY_CONFIG.description}</p>
          <p className="mt-3 font-mono text-[11px] tracking-[0.2em] text-primary uppercase">{COMPANY_CONFIG.tagline}</p>
        </div>
        <div>
          <p className="label">Estimate</p>
          <ul className="mt-4 grid gap-1 text-sm">
            {[
              ['/calculator', 'Project calculator'],
              ['/services', 'Services & packages'],
              ['/saved', 'Saved estimates'],
            ].map(([to, label]) => (
              <li key={to}>
                <Link to={to} className="inline-flex min-h-10 items-center text-muted-foreground hover:text-foreground">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label">Contact</p>
          <ul className="mt-4 grid gap-1 text-sm">
            <li>
              <a className="inline-flex min-h-10 items-center gap-2 text-muted-foreground hover:text-foreground" href={companyWhatsAppLink()} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="size-4" /> {COMPANY_CONFIG.whatsapp.display}
              </a>
            </li>
            <li>
              <a className="inline-flex min-h-10 items-center gap-2 break-all text-muted-foreground hover:text-foreground" href={`mailto:${COMPANY_CONFIG.email}`}>
                <Mail className="size-4 shrink-0" /> {COMPANY_CONFIG.email}
              </a>
            </li>
            <li>
              <a className="inline-flex min-h-10 items-center gap-2 text-muted-foreground hover:text-foreground" href={COMPANY_CONFIG.websiteUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-4" /> {COMPANY_CONFIG.websiteLabel}
              </a>
            </li>
            <li className="inline-flex min-h-10 items-center gap-2 text-muted-foreground">
              <MapPin className="size-4" /> {COMPANY_CONFIG.address.line1}, {COMPANY_CONFIG.address.country}
            </li>
            {socials.map(([name, url]) => (
              <li key={name}>
                <a className="inline-flex min-h-10 items-center capitalize text-muted-foreground hover:text-foreground" href={url} target="_blank" rel="noopener noreferrer">
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} {COMPANY_CONFIG.name}. Prices shown are estimates and are confirmed after we talk.</p>
          <p>Works without internet · Your estimates stay on your device</p>
        </div>
      </div>
    </footer>
  );
}
