import { useCallback, useState } from 'react';
import { useToast } from '../context/Toast';
import { downloadBlob } from '../utils/download';
import { quoteFileName, type QuoteDocument } from '../utils/quoteGenerator';

/** Lazy-loads the PDF generator (keeps the main bundle small, works offline once cached). */
export function usePdf() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const makeBlob = useCallback(async (doc: QuoteDocument): Promise<Blob | null> => {
    setBusy(true);
    try {
      const mod = await import('../utils/pdfGenerator');
      return await mod.quotePdfBlob(doc);
    } catch (err) {
      console.error(err);
      toast.show('Could not create the PDF. Please try again.', 'error');
      return null;
    } finally {
      setBusy(false);
    }
  }, [toast]);

  const download = useCallback(
    async (doc: QuoteDocument) => {
      const blob = await makeBlob(doc);
      if (!blob) return false;
      downloadBlob(blob, quoteFileName(doc, 'pdf'));
      toast.show('PDF downloaded.');
      return true;
    },
    [makeBlob, toast],
  );

  /** Share the PDF file through the OS share sheet when supported; falls back to download. */
  const share = useCallback(
    async (doc: QuoteDocument) => {
      const blob = await makeBlob(doc);
      if (!blob) return;
      const file = new File([blob], quoteFileName(doc, 'pdf'), { type: 'application/pdf' });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: file.name });
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }
      downloadBlob(blob, file.name);
      toast.show('PDF downloaded.');
    },
    [makeBlob, toast],
  );

  /** Open the PDF in a new tab for printing. */
  const print = useCallback(
    async (doc: QuoteDocument) => {
      const blob = await makeBlob(doc);
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const win = window.open(url, '_blank');
      if (!win) downloadBlob(blob, quoteFileName(doc, 'pdf'));
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
    [makeBlob],
  );

  return { busy, download, share, print };
}
