import { ArrowRight, FileDown, FolderOpen, Info, Loader2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useEstimateActions } from '../components/calculator/EstimateToolsMenu';
import { ServiceIcon } from '../components/pricing/ServiceIcon';
import { useConfirm } from '../components/shared/ConfirmDialog';
import { PRICING_CONFIG } from '../config/pricing.config';
import { useAppStore } from '../context/AppStore';
import { useToast } from '../context/Toast';
import { usePdf } from '../hooks/usePdf';
import type { SavedEstimate } from '../types/app';
import { formatMoney } from '../utils/currencyFormatter';
import { calculateEstimate } from '../utils/pricingCalculator';
import { buildQuoteDocument, formatDate } from '../utils/quoteGenerator';

function priceNow(e: SavedEstimate) {
  try {
    return calculateEstimate({
      serviceId: e.serviceId,
      packageTier: e.selection.packageTier!,
      addons: e.selection.addons,
      options: e.selection.options,
      promoCode: e.promoCode,
    });
  } catch {
    return null;
  }
}

export default function Saved() {
  const { savedEstimates, setSavedEstimates, calculator, customer } = useAppStore();
  const { clearSaved, calc } = useEstimateActions();
  const confirm = useConfirm();
  const toast = useToast();
  const navigate = useNavigate();
  const pdf = usePdf();
  const [pdfId, setPdfId] = useState<string | null>(null);

  const open = async (e: SavedEstimate) => {
    if (calc.hasSelection && !calc.isSaved && calculator.estimateId !== e.id) {
      const ok = await confirm({ title: `Open "${e.name}"?`, message: 'Your current unsaved selections in the calculator will be replaced.', confirmLabel: 'Open' });
      if (!ok) return;
    }
    calc.loadEstimate(e);
    navigate('/calculator');
  };

  const remove = async (e: SavedEstimate) => {
    const ok = await confirm({ title: 'Delete this estimate?', message: `"${e.name}" will be removed from this device.`, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    setSavedEstimates((list) => list.filter((x) => x.id !== e.id));
    toast.show('Estimate deleted.', 'info');
  };

  const downloadPdf = async (e: SavedEstimate) => {
    const r = priceNow(e);
    if (!r) return;
    setPdfId(e.id);
    await pdf.download(buildQuoteDocument(r, { kind: 'estimate', id: e.id, currency: e.currency, notes: e.projectNotes, customer }));
    setPdfId(null);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <p className="label">On this device</p>
      <h1 className="mt-2 font-display text-[1.7rem] font-bold sm:text-4xl">Saved estimates</h1>
      <p className="mt-2 text-muted-foreground">Your estimates are kept on this phone or computer. They are not stored online.</p>

      <section className="mt-8" aria-label="Saved estimates">
        {savedEstimates.length === 0 ? (
          <div className="panel grid place-items-center gap-3 p-10 text-center">
            <FolderOpen className="size-8 text-muted-foreground" aria-hidden />
            <p className="font-medium">No saved estimates yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">Work out a price in the calculator and tap “Save estimate”. It will show up here.</p>
            <Link to="/calculator" className="btn-glow mt-2">
              Start an estimate <ArrowRight className="size-4" />
            </Link>
          </div>
        ) : (
          <ul className="grid gap-3">
            {savedEstimates.map((e) => {
              const r = priceNow(e);
              const service = PRICING_CONFIG.services[e.serviceId];
              const changed = r && r.total !== e.totalAtSave;
              return (
                <li key={e.id} className="panel p-4 sm:p-5">
                  <div className="flex items-start gap-3 sm:gap-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/5">
                      <ServiceIcon icon={service.icon} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{r?.packageName ?? e.name}</p>
                      <p className="truncate text-[13px] text-muted-foreground">
                        {service.name} · {e.id} · {formatDate(e.savedAt)}
                      </p>
                      {changed && <p className="mt-1 text-[12px] text-warning">Prices changed since saved ({formatMoney(e.totalAtSave, e.currency)} then).</p>}
                    </div>
                    <p className="tabular shrink-0 text-right font-display text-lg font-semibold">{r ? formatMoney(r.total, e.currency) : '—'}</p>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 sm:flex sm:justify-end">
                    <button className="btn-glow btn-sm !min-h-11" onClick={() => open(e)}>
                      Open
                    </button>
                    <button className="btn-glass btn-sm !min-h-11" onClick={() => downloadPdf(e)} disabled={pdf.busy}>
                      {pdfId === e.id ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />} PDF
                    </button>
                    <button className="btn-ghost btn-sm !min-h-11 text-destructive" onClick={() => remove(e)} aria-label={`Delete ${e.name}`}>
                      <Trash2 className="size-4" /> Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {savedEstimates.length > 0 && (
        <section className="panel mt-10 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between" aria-label="About saved estimates">
          <p className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            Saved estimates stay on this device only. Clearing your browser history may remove them, so download a PDF of anything you want to keep.
          </p>
          <button className="btn-ghost shrink-0 text-destructive" onClick={clearSaved}>
            <Trash2 className="size-4" /> Delete all
          </button>
        </section>
      )}
    </div>
  );
}
