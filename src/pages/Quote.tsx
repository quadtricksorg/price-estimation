import { ArrowRight, Calculator, FileDown, Link2, Loader2, MessageCircle, Printer, ShieldAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { QuoteView } from '../components/quotation/QuoteView';
import { useConfirm } from '../components/shared/ConfirmDialog';
import { CurrencySwitcher } from '../components/shared/CurrencySwitcher';
import { useToast } from '../context/Toast';
import { useCalculator } from '../hooks/useCalculator';
import { usePdf } from '../hooks/usePdf';
import type { CurrencyCode } from '../types/pricing';
import { formatMoney } from '../utils/currencyFormatter';
import { calculateEstimate } from '../utils/pricingCalculator';
import type { QuoteDocument } from '../utils/quoteGenerator';
import { buildShareUrl, decodeShare, readShareHash } from '../utils/shareUtils';
import { buildCustomerMessage, openExternal, whatsappUrl } from '../utils/whatsappUtils';

export default function QuotePage() {
  const location = useLocation();
  const stateDoc = (location.state as { doc?: QuoteDocument } | null)?.doc ?? null;
  const encoded = readShareHash(location.hash);
  const decoded = useMemo(() => (encoded ? decodeShare(encoded) : null), [encoded]);
  const doc = stateDoc ?? decoded;

  if (!doc) return <OpenEstimate invalid={!!encoded} />;
  return <SharedQuote key={doc.id + doc.issuedAt} doc={doc} />;
}

function SharedQuote({ doc }: { doc: QuoteDocument }) {
  const [currency, setCurrency] = useState<CurrencyCode>(doc.currency);
  const calc = useCalculator();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const pdf = usePdf();
  const view = { ...doc, currency };

  // Re-price the selection with today's official configuration.
  const current = useMemo(() => {
    try {
      return calculateEstimate({ serviceId: doc.serviceId, packageTier: doc.packageTier, addons: doc.selection.addons, options: doc.selection.options });
    } catch {
      return null;
    }
  }, [doc]);
  const differs = current && doc.kind === 'estimate' && current.total !== doc.totals.total;

  const openInCalculator = async () => {
    if (calc.hasSelection && !calc.isSaved) {
      const ok = await confirm({
        title: 'Open in calculator?',
        message: 'This replaces your current unsaved selections with this estimate. Prices are recalculated using current pricing.',
        confirmLabel: 'Open estimate',
      });
      if (!ok) return;
    }
    calc.loadFromDocument(doc);
    navigate('/calculator');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label">{doc.kind === 'quotation' ? 'Shared quotation' : 'Shared estimate'}</p>
          <h1 className="mt-2 font-display text-[1.6rem] leading-tight font-bold sm:text-3xl">
            {doc.serviceName} <span className="text-muted-foreground">·</span> {doc.packageName}
          </h1>
        </div>
        <CurrencySwitcher value={currency} onChange={setCurrency} />
      </div>

      <div className="no-print mt-5 flex gap-3 rounded-2xl border border-warning/25 bg-warning/[0.06] p-4 text-[13px] leading-relaxed text-warning/95">
        <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          This is an <strong>estimate</strong> someone shared with you. QuadTricks will confirm the final price directly.
          {differs && current && (
            <>
              {' '}
              At today's prices, this comes to <strong>{formatMoney(current.total, currency)}</strong>.
            </>
          )}
        </p>
      </div>

      <div className="no-print mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <button className="btn-whatsapp lg:col-span-2" onClick={() => openExternal(whatsappUrl(buildCustomerMessage(view, { shareUrl: buildShareUrl(view) })))}>
          <MessageCircle className="size-4" /> Discuss on WhatsApp
        </button>
        <button className="btn-glass" onClick={() => pdf.download(view)} disabled={pdf.busy}>
          {pdf.busy ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />} Download PDF
        </button>
        <button className="btn-glass" onClick={() => window.print()}>
          <Printer className="size-4" /> Print
        </button>
        <button className="btn-glass" onClick={openInCalculator}>
          <Calculator className="size-4" /> Open in calculator
        </button>
      </div>

      <div className="mt-6">
        <QuoteView doc={view} currency={currency} />
      </div>
    </div>
  );
}

function OpenEstimate({ invalid }: { invalid: boolean }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [link, setLink] = useState('');

  const openLink = () => {
    const code = link.trim().match(/[#&]q=([A-Za-z0-9_-]+)/)?.[1];
    const doc = code ? decodeShare(code) : null;
    if (doc) navigate('/quote', { state: { doc } });
    else toast.show('That link could not be opened. Please check that you copied the whole link.', 'error');
  };

  return (
    <div className="mx-auto max-w-xl px-4 sm:px-6">
      <p className="label">Open estimate</p>
      <h1 className="mt-2 font-display text-[1.7rem] font-bold sm:text-3xl">{invalid ? 'This estimate link is not working' : 'Open a shared estimate'}</h1>
      <p className="mt-3 text-muted-foreground">
        {invalid
          ? 'The link may have been cut short when it was sent. Ask the sender to share it again, or paste the full link below.'
          : 'Paste the estimate link you received.'}
      </p>
      <form
        className="panel mt-6 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          openLink();
        }}
      >
        <label className="field-label" htmlFor="link">
          Estimate link
        </label>
        <div className="flex gap-2">
          <input id="link" className="field min-w-0 flex-1" placeholder="Paste link here" value={link} onChange={(e) => setLink(e.target.value)} />
          <button type="submit" className="btn-glow shrink-0" disabled={!link.trim()}>
            <Link2 className="size-4" /> Open
          </button>
        </div>
      </form>
      <Link to="/calculator" className="btn-ghost mt-6">
        Start a new estimate <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}
