import { ChevronUp } from 'lucide-react';
import { useState } from 'react';
import type { CurrencyCode } from '../../types/pricing';
import { formatMoney, periodSuffix } from '../../utils/currencyFormatter';
import type { QuoteDocument } from '../../utils/quoteGenerator';
import { EstimateBreakdown } from '../quotation/EstimateBreakdown';
import { Modal } from '../shared/Modal';

interface Props {
  doc: QuoteDocument;
  currency: CurrencyCode;
  onContinue: () => void;
  continueLabel: string;
}

/** Mobile/tablet sticky total with a bottom-sheet breakdown. Hidden on lg+. */
export function StickyPriceBar({ doc, currency, onContinue, continueLabel }: Props) {
  const [open, setOpen] = useState(false);
  const monthly = doc.recurring.monthly.total;
  return (
    <>
      <div className="no-print fixed inset-x-0 bottom-0 z-40 px-3 lg:hidden">
        <div className="safe-bottom mx-auto max-w-2xl">
          <div className="glass flex items-center gap-3 rounded-2xl bg-popover/90 p-2.5 pl-4 shadow-[0_-10px_40px_-10px_rgb(0_0_0/0.6)]">
            <button className="min-w-0 flex-1 text-left" onClick={() => setOpen(true)} aria-label="View estimate summary">
              <span className="block text-[11px] font-medium text-muted-foreground">Estimated total</span>
              <span className="tabular flex items-baseline gap-1.5">
                <span className="truncate font-display text-xl font-bold">{formatMoney(doc.totals.total, currency)}</span>
                <ChevronUp className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </span>
              {monthly > 0 && (
                <span className="tabular block truncate text-[11px] text-muted-foreground">
                  + {formatMoney(monthly, currency)}
                  {periodSuffix('monthly')}
                </span>
              )}
            </button>
            <button className="btn-glass btn-sm shrink-0 !min-h-11" onClick={() => setOpen(true)}>
              View Summary
            </button>
          </div>
        </div>
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Estimate summary"
        footer={
          <button
            className="btn-glow w-full"
            onClick={() => {
              setOpen(false);
              onContinue();
            }}
          >
            {continueLabel}
          </button>
        }
      >
        <EstimateBreakdown doc={doc} currency={currency} compact />
      </Modal>
    </>
  );
}
