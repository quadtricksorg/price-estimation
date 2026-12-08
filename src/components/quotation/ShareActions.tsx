import { Check, Copy, FileDown, Link2, Loader2, MessageCircle, Share2, TriangleAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useToast } from '../../context/Toast';
import { usePdf } from '../../hooks/usePdf';
import type { CurrencyCode } from '../../types/pricing';
import type { QuoteDocument } from '../../utils/quoteGenerator';
import { MAX_COMFORTABLE_URL, buildShareUrl, canNativeShare, copyText, nativeShare } from '../../utils/shareUtils';
import { buildCustomerMessage, openExternal, whatsappUrl } from '../../utils/whatsappUtils';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { Modal } from '../shared/Modal';

interface Props {
  doc: QuoteDocument;
  currency: CurrencyCode;
  customerName?: string;
  /** Called before sharing (e.g. auto-save the estimate). */
  onBeforeShare?: () => void;
  layout?: 'stack' | 'grid';
}

export function ShareActions({ doc, currency, customerName, onBeforeShare, layout = 'stack' }: Props) {
  const toast = useToast();
  const online = useOnlineStatus();
  const pdf = usePdf();
  const [shareOpen, setShareOpen] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);

  const shareDoc = useMemo(() => ({ ...doc, currency }), [doc, currency]);
  const shareUrl = useMemo(() => buildShareUrl(shareDoc), [shareDoc]);
  const message = useMemo(() => buildCustomerMessage(shareDoc, { currency, customerName, shareUrl }), [currency, customerName, shareDoc, shareUrl]);

  const sendWhatsApp = () => {
    onBeforeShare?.();
    if (!online) toast.show('You are not connected to the internet. WhatsApp will open once you are back online.', 'info');
    openExternal(whatsappUrl(message));
  };

  const grid = layout === 'grid' ? 'grid gap-2.5 sm:grid-cols-2' : 'grid gap-2.5';

  return (
    <>
      <div className={grid}>
        <button className={`btn-whatsapp min-h-12 w-full ${layout === 'grid' ? 'sm:col-span-2' : ''}`} onClick={sendWhatsApp}>
          <MessageCircle className="size-5" />
          Send estimate on WhatsApp
        </button>
        <button className="btn-glass w-full" onClick={() => pdf.download(shareDoc)} disabled={pdf.busy}>
          {pdf.busy ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
          Download PDF
        </button>
        <button
          className="btn-glass w-full"
          onClick={() => {
            onBeforeShare?.();
            setShareOpen(true);
          }}
        >
          <Link2 className="size-4" /> Share link
        </button>
        <button className="btn-ghost w-full" onClick={() => setMessageOpen(true)}>
          <Copy className="size-4" /> Copy WhatsApp message
        </button>
        {typeof navigator !== 'undefined' && 'canShare' in navigator && (
          <button className="btn-ghost w-full" onClick={() => pdf.share(shareDoc)} disabled={pdf.busy}>
            <Share2 className="size-4" /> Share PDF
          </button>
        )}
      </div>

      <ShareLinkDialog open={shareOpen} onClose={() => setShareOpen(false)} doc={shareDoc} url={shareUrl} message={message} onWhatsApp={sendWhatsApp} />
      <MessageDialog open={messageOpen} onClose={() => setMessageOpen(false)} message={message} onWhatsApp={sendWhatsApp} />
    </>
  );
}

function ShareLinkDialog({
  open,
  onClose,
  doc,
  url,
  message,
  onWhatsApp,
}: {
  open: boolean;
  onClose: () => void;
  doc: QuoteDocument;
  url: string;
  message: string;
  onWhatsApp: () => void;
}) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const long = url.length > MAX_COMFORTABLE_URL;
  const copy = async () => {
    const ok = await copyText(url);
    setCopied(ok);
    toast.show(ok ? 'Link copied.' : 'Could not copy — select the link and copy it manually.', ok ? 'success' : 'error');
    if (ok) setTimeout(() => setCopied(false), 2500);
  };
  const share = async () => {
    const r = await nativeShare({ title: `${doc.kind === 'quotation' ? 'Quotation' : 'Estimate'} ${doc.id}`, text: `${doc.serviceName} — ${doc.packageName}`, url });
    if (r === 'unsupported') copy();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share this estimate"
      description="Anyone with this link can view the estimate. It contains the selected services and prices only — no personal details."
    >
      <div className="grid gap-3">
        <label className="field-label !mb-0" htmlFor="share-url">
          Shareable link
        </label>
        <div className="flex gap-2">
          <input id="share-url" className="field min-w-0 flex-1 font-mono text-[13px]" readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
          <button className="icon-btn" onClick={copy} aria-label="Copy link" data-autofocus>
            {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
          </button>
        </div>
        {long && (
          <p className="flex gap-2 rounded-xl bg-warning/[0.08] p-3 text-[12.5px] text-warning">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            This link is long and some apps may cut it off. If it does not open, send the PDF instead.
          </p>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          {canNativeShare() && (
            <button className="btn-glass" onClick={share}>
              <Share2 className="size-4" /> Share via…
            </button>
          )}
          <button className="btn-whatsapp" onClick={onWhatsApp}>
            <MessageCircle className="size-4" /> Send to QuadTricks
          </button>
          <button
            className="btn-ghost"
            onClick={async () => {
              const ok = await copyText(message);
              toast.show(ok ? 'Message copied.' : 'Could not copy the message.', ok ? 'success' : 'error');
            }}
          >
            <Copy className="size-4" /> Copy message
          </button>
        </div>
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          This link shows an estimate only. QuadTricks will confirm the final price with you directly.
        </p>
      </div>
    </Modal>
  );
}

function MessageDialog({ open, onClose, message, onWhatsApp }: { open: boolean; onClose: () => void; message: string; onWhatsApp: () => void }) {
  const toast = useToast();
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="WhatsApp message"
      description="Copy this message if WhatsApp does not open automatically. Nothing is sent until you press Send in WhatsApp."
      footer={
        <>
          <button
            className="btn-glass"
            data-autofocus
            onClick={async () => {
              const ok = await copyText(message);
              toast.show(ok ? 'Message copied.' : 'Could not copy — select the text and copy manually.', ok ? 'success' : 'error');
            }}
          >
            <Copy className="size-4" /> Copy message
          </button>
          <button className="btn-whatsapp" onClick={onWhatsApp}>
            <MessageCircle className="size-4" /> Open WhatsApp
          </button>
        </>
      }
    >
      <textarea className="field min-h-72 font-mono text-[12.5px] leading-relaxed" readOnly value={message} onFocus={(e) => e.currentTarget.select()} />
    </Modal>
  );
}
