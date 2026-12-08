import { CalendarClock, CircleCheck, Info, Repeat } from 'lucide-react';
import { PRICING_CONFIG } from '../../config/pricing.config';
import type { CurrencyCode } from '../../types/pricing';
import { currencyNote, formatMoney, formatSignedMoney, periodSuffix } from '../../utils/currencyFormatter';
import { hasRecurring, type QuoteDocument, type QuoteLine } from '../../utils/quoteGenerator';

interface Props {
  doc: QuoteDocument;
  currency?: CurrencyCode;
  /** Compact = sidebar / bottom sheet. */
  compact?: boolean;
  showHeader?: boolean;
}

function lineQty(l: QuoteLine): string | null {
  if (l.unitLabel) return `${l.quantity} ${l.unitLabel}`;
  if (l.quantity > 1) return `× ${l.quantity}`;
  return null;
}

/** Customer-facing cost breakdown: one-time, recurring, delivery, disclaimers. */
export function EstimateBreakdown({ doc, currency = doc.currency, compact = false, showHeader = true }: Props) {
  const [base, ...additional] = doc.lines;
  const note = currencyNote(currency);
  const t = doc.totals;
  const textSm = compact ? 'text-[13.5px]' : 'text-sm';

  return (
    <div className={textSm}>
      {showHeader && (
        <div className="mb-4">
          <p className="label !text-[10px] !text-primary">{doc.kind === 'quotation' ? 'QuadTricks quotation' : 'QuadTricks project estimate'}</p>
          <p className={`mt-2 font-display font-semibold ${compact ? 'text-base' : 'text-lg'}`}>{doc.serviceName}</p>
          <p className="text-muted-foreground">{doc.packageName}</p>
        </div>
      )}

      <dl className="grid gap-2.5">
        {base && (
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-muted-foreground">Base package</dt>
            <dd className="tabular font-medium">{formatMoney(base.amount, currency)}</dd>
          </div>
        )}
      </dl>

      {additional.length > 0 && (
        <div className="mt-4">
          <p className="label !text-[10px]">Additional features</p>
          <ul className="mt-2.5 grid gap-2.5">
            {additional.map((l, i) => (
              <li key={`${l.label}-${i}`} className="flex items-start justify-between gap-4">
                <span className="min-w-0">
                  <span className="block leading-snug">{l.label}</span>
                  {(l.detail || lineQty(l)) && (
                    <span className="mt-0.5 block text-[12px] leading-snug text-muted-foreground">{l.detail ?? lineQty(l)}</span>
                  )}
                </span>
                <span className="tabular shrink-0 font-medium">{formatSignedMoney(l.amount, currency)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {doc.included.length > 0 && (
        <div className="mt-4 rounded-xl border border-success/20 bg-success/[0.05] p-3">
          <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-success">
            <CircleCheck className="size-4" aria-hidden /> Included in your package — no extra charge
          </p>
          <p className="mt-1 text-[12.5px] text-muted-foreground">{doc.included.join(', ')}</p>
        </div>
      )}

      <div className="divider my-4" />
      <dl className="grid gap-2">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="tabular">{formatMoney(t.subtotal, currency)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{t.discount ? t.discountLabel : 'Discount'}</dt>
          <dd className={`tabular ${t.discount ? 'text-success' : ''}`}>{t.discount ? `−${formatMoney(t.discount, currency)}` : formatMoney(0, currency)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{t.taxEnabled ? t.taxLabel : 'Tax'}</dt>
          <dd className="tabular text-right">{t.taxEnabled ? formatMoney(t.tax, currency) : <span className="text-muted-foreground">Extra, if applicable</span>}</dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2 rounded-2xl bg-white/[0.05] p-4">
        <div>
          <p className="label !text-[10px]">{doc.kind === 'quotation' ? 'Total' : 'Estimated total'}</p>
          <p className="mt-0.5 text-[12px] text-muted-foreground">One-time</p>
        </div>
        <p className={`tabular font-display font-bold tracking-tight ${compact ? 'text-2xl' : 'text-[1.6rem] min-[400px]:text-[1.9rem]'} leading-none`}>{formatMoney(t.total, currency)}</p>
      </div>
      {currency !== 'INR' && <p className="mt-2 text-right text-[12px] text-muted-foreground">≈ {formatMoney(t.total, 'INR')} in INR</p>}

      {hasRecurring(doc) && (
        <div className="mt-5">
          <p className="flex items-center gap-1.5 label !text-[10px]">
            <Repeat className="size-3.5" aria-hidden /> Monthly / yearly charges, billed separately
          </p>
          {(['monthly', 'annual'] as const).map((period) => {
            const r = doc.recurring[period];
            if (!r.lines.length) return null;
            return (
              <div key={period} className="mt-2.5 rounded-xl border border-border p-3">
                <p className="text-[12px] font-medium text-muted-foreground">{period === 'monthly' ? 'Monthly charges' : 'Annual charges'}</p>
                <ul className="mt-2 grid gap-1.5">
                  {r.lines.map((l, i) => (
                    <li key={i} className="flex items-start justify-between gap-4">
                      <span className="min-w-0">
                        <span className="block leading-snug">{l.label}</span>
                        {l.detail && <span className="block text-[12px] text-muted-foreground">{l.detail}</span>}
                      </span>
                      <span className="tabular shrink-0">
                        {formatMoney(l.amount, currency)}
                        <span className="text-muted-foreground">{periodSuffix(period)}</span>
                      </span>
                    </li>
                  ))}
                  {r.tax > 0 && (
                    <li className="flex justify-between gap-4 text-muted-foreground">
                      <span>{PRICING_CONFIG.tax.label}</span>
                      <span className="tabular">
                        {formatMoney(r.tax, currency)}
                        {periodSuffix(period)}
                      </span>
                    </li>
                  )}
                </ul>
                <div className="mt-2 flex justify-between gap-4 border-t border-border pt-2 font-medium">
                  <span>Total {period === 'monthly' ? 'per month' : 'per year'}</span>
                  <span className="tabular">{formatMoney(r.total, currency)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-5 flex items-center gap-2 text-[13px]">
        <CalendarClock className="size-4 shrink-0 text-primary" aria-hidden />
        <span>
          Estimated delivery: <strong>{doc.delivery}</strong>
        </span>
      </p>
      {doc.highlights.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {doc.highlights.map((h) => (
            <li key={h} className="chip">
              {h}
            </li>
          ))}
        </ul>
      )}
      {!t.taxEnabled && !compact && <p className="mt-3 text-[12px] text-muted-foreground">{PRICING_CONFIG.tax.noteWhenDisabled}</p>}
      {note && (
        <p className="mt-3 flex gap-2 rounded-xl bg-warning/[0.07] p-3 text-[12px] leading-relaxed text-warning/90">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>{note}</span>
        </p>
      )}
    </div>
  );
}
