/**
 * Branded PDF quotations generated entirely in the browser with jsPDF.
 * This module is loaded on demand (dynamic import) to keep the app light.
 * Fonts are bundled TTFs (Geist, includes ₹) so it works offline.
 */
import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import { COMPANY_CONFIG } from '../config/company.config';
import { PRICING_CONFIG } from '../config/pricing.config';
import { currencyNote, formatMoney, periodSuffix } from './currencyFormatter';
import { formatDate, hasRecurring, type QuoteDocument, type QuoteLine } from './quoteGenerator';

export interface PdfFonts {
  regular: string; // base64 TTF
  bold: string; // base64 TTF
}

const C = {
  ink: '#040609',
  panel: '#0e1218',
  text: '#191d24',
  muted: '#5b6270',
  faint: '#8a919e',
  line: '#e3e6ec',
  soft: '#f4f6f9',
  chip: '#eef2f7',
  primary: '#fc3c29',
  orange: '#ff7300',
  white: '#ffffff',
};

const PAGE_W = 210;
const PAGE_H = 297;
const M = 16; // margin

/* ------------------------------ fonts ------------------------------------ */

let fontCache: Promise<PdfFonts> | null = null;

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

async function loadFonts(): Promise<PdfFonts> {
  if (!fontCache) {
    fontCache = (async () => {
      const [{ default: regularUrl }, { default: boldUrl }] = await Promise.all([
        import('../assets/fonts/Geist-Regular.ttf?url'),
        import('../assets/fonts/Geist-Bold.ttf?url'),
      ]);
      const [r, b] = await Promise.all([fetch(regularUrl), fetch(boldUrl)]);
      if (!r.ok || !b.ok) throw new Error('Could not load PDF fonts.');
      return { regular: arrayBufferToBase64(await r.arrayBuffer()), bold: arrayBufferToBase64(await b.arrayBuffer()) };
    })().catch((err) => {
      fontCache = null;
      throw err;
    });
  }
  return fontCache;
}

/* ------------------------------ helpers ---------------------------------- */

/** PDF-safe money: replaces the Unicode minus with a hyphen. */
const money = (inr: number, doc: QuoteDocument) => formatMoney(inr, doc.currency).replace(/−/g, '-');
const signed = (inr: number, doc: QuoteDocument) => (inr < 0 ? `-${money(Math.abs(inr), doc)}` : money(inr, doc));

const EMBLEM_BLACK: [number, number][] = [
  [818, 120], [1024, 120], [1024, 633], [835, 633], [835, 362], [548, 634], [548, 690],
  [584, 724], [814, 724], [982, 903], [506, 903], [355, 750], [355, 576],
];
const EMBLEM_ORANGE: [number, number][] = [[1024, 716], [1046, 716], [1216, 903], [1024, 903]];

function drawPolygon(pdf: jsPDF, pts: [number, number][], x: number, y: number, size: number, color: string) {
  const s = size / 940;
  const map = ([px, py]: [number, number]): [number, number] => [x + (px - 316) * s, y + (py - 41) * s];
  const [start, ...rest] = pts.map(map);
  const segments: [number, number][] = [];
  let prev = start;
  for (const p of rest) {
    segments.push([p[0] - prev[0], p[1] - prev[1]]);
    prev = p;
  }
  pdf.setFillColor(color);
  pdf.lines(segments, start[0], start[1], [1, 1], 'F', true);
}

function drawEmblem(pdf: jsPDF, x: number, y: number, size: number) {
  pdf.setFillColor(C.chip);
  pdf.roundedRect(x, y, size, size, size * 0.22, size * 0.22, 'F');
  const inner = size * 0.78;
  const off = (size - inner) / 2;
  drawPolygon(pdf, EMBLEM_BLACK, x + off, y + off, inner, '#0a0a0a');
  drawPolygon(pdf, EMBLEM_ORANGE, x + off, y + off, inner, C.orange);
}

function sectionLabel(pdf: jsPDF, text: string, x: number, y: number) {
  pdf.setFont('Geist', 'bold');
  pdf.setFontSize(7.5);
  pdf.setTextColor(C.primary);
  pdf.setCharSpace(0.6);
  pdf.text(text.toUpperCase(), x, y);
  pdf.setCharSpace(0);
}

function ensureSpace(pdf: jsPDF, y: number, needed: number): number {
  if (y + needed > PAGE_H - 24) {
    pdf.addPage();
    return 22;
  }
  return y;
}

function lineDescription(l: QuoteLine): string {
  const parts: string[] = [];
  if (l.detail) parts.push(l.detail);
  else if (l.unitLabel && l.quantity > 0) parts.push(`${l.quantity} ${l.unitLabel}`);
  return parts.join(' · ');
}

/* ------------------------------ document --------------------------------- */

export async function generateQuotePdf(doc: QuoteDocument, fonts?: PdfFonts): Promise<jsPDF> {
  const f = fonts ?? (await loadFonts());
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  pdf.addFileToVFS('Geist-Regular.ttf', f.regular);
  pdf.addFont('Geist-Regular.ttf', 'Geist', 'normal');
  pdf.addFileToVFS('Geist-Bold.ttf', f.bold);
  pdf.addFont('Geist-Bold.ttf', 'Geist', 'bold');
  pdf.setFont('Geist', 'normal');

  const kindLabel = doc.kind === 'quotation' ? 'Quotation' : 'Estimate';
  pdf.setProperties({
    title: `${COMPANY_CONFIG.name} ${kindLabel} ${doc.id}`,
    subject: `${doc.serviceName} — ${doc.packageName}`,
    author: COMPANY_CONFIG.name,
    creator: COMPANY_CONFIG.appName,
  });

  /* Header band */
  pdf.setFillColor(C.ink);
  pdf.rect(0, 0, PAGE_W, 46, 'F');
  pdf.setFillColor(C.primary);
  pdf.rect(0, 46, PAGE_W, 1.2, 'F');
  drawEmblem(pdf, M, 12, 20);

  pdf.setTextColor(C.white);
  pdf.setFont('Geist', 'bold');
  pdf.setFontSize(15);
  pdf.setCharSpace(1.6);
  pdf.text(COMPANY_CONFIG.wordmark, M + 26, 20.5);
  pdf.setCharSpace(0);
  pdf.setFont('Geist', 'normal');
  pdf.setFontSize(8);
  pdf.setTextColor('#aab2bf');
  pdf.text('Software · Web · Mobile · Branding · Cloud', M + 26, 26);
  pdf.text(`${COMPANY_CONFIG.websiteLabel}  ·  ${COMPANY_CONFIG.email}`, M + 26, 30.5);

  const rx = PAGE_W - M;
  pdf.setFont('Geist', 'bold');
  pdf.setFontSize(20);
  pdf.setTextColor(C.white);
  pdf.text(kindLabel.toUpperCase(), rx, 20.5, { align: 'right' });
  pdf.setFont('Geist', 'normal');
  pdf.setFontSize(8.5);
  pdf.setTextColor('#cfd5de');
  pdf.text(`No. ${doc.id}`, rx, 27, { align: 'right' });
  pdf.text(`Date: ${formatDate(doc.issuedAt)}`, rx, 31.5, { align: 'right' });
  pdf.text(`Valid until: ${formatDate(doc.validUntil)}`, rx, 36, { align: 'right' });

  /* Prepared for / Project */
  let y = 58;
  const colW = (PAGE_W - M * 2 - 8) / 2;
  sectionLabel(pdf, 'Prepared for', M, y);
  sectionLabel(pdf, 'Project', M + colW + 8, y);
  y += 5.5;

  pdf.setFontSize(9.5);
  pdf.setTextColor(C.text);
  const c = doc.customer;
  const customerLines = c
    ? [c.name, c.company, c.phone, c.email, c.address].filter((v) => v && v.trim())
    : ['Prospective client'];
  let cy = y;
  customerLines.forEach((t, i) => {
    pdf.setFont('Geist', i === 0 ? 'bold' : 'normal');
    const wrapped = pdf.splitTextToSize(t, colW) as string[];
    pdf.text(wrapped, M, cy);
    cy += wrapped.length * 4.6;
  });

  const projectRows: [string, string][] = [
    ['Service', doc.serviceName],
    ['Package', doc.packageName],
    ['Delivery', doc.delivery],
    ['Currency', doc.currency === 'INR' ? 'INR (₹)' : `${doc.currency} (approximate)`],
  ];
  let py = y;
  const px = M + colW + 8;
  for (const [k, v] of projectRows) {
    pdf.setFont('Geist', 'normal');
    pdf.setTextColor(C.muted);
    pdf.text(k, px, py);
    pdf.setFont('Geist', 'bold');
    pdf.setTextColor(C.text);
    const wrapped = pdf.splitTextToSize(v, colW - 22) as string[];
    pdf.text(wrapped, px + 22, py);
    py += wrapped.length * 4.6;
  }
  y = Math.max(cy, py) + 6;

  /* Line items */
  const body = doc.lines.map((l, i) => [
    String(i + 1).padStart(2, '0'),
    { content: l.label, desc: lineDescription(l) },
    String(l.quantity),
    signed(l.unitPrice, doc),
    signed(l.amount, doc),
  ]);

  autoTable(pdf, {
    startY: y,
    margin: { left: M, right: M, bottom: 24 },
    head: [['#', 'Description', 'Qty', 'Unit price', 'Amount']],
    body: body.map((r) => [r[0], (r[1] as { content: string }).content, r[2], r[3], r[4]]) as string[][],
    theme: 'plain',
    styles: { font: 'Geist', fontSize: 9, textColor: C.text, cellPadding: { top: 3.2, bottom: 3.2, left: 2.5, right: 2.5 }, valign: 'top' },
    headStyles: { fillColor: C.ink, textColor: C.white, fontStyle: 'bold', fontSize: 8 },
    columnStyles: {
      0: { cellWidth: 10, textColor: C.faint },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 14, halign: 'center' },
      3: { cellWidth: 30, halign: 'right' },
      4: { cellWidth: 32, halign: 'right', fontStyle: 'bold' },
    },
    alternateRowStyles: { fillColor: C.soft },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 1) {
        const desc = (body[data.row.index][1] as { desc: string }).desc;
        if (desc) data.cell.styles.cellPadding = { top: 3.2, bottom: 7.4, left: 2.5, right: 2.5 };
      }
      if (data.section === 'head' && data.column.index >= 3) data.cell.styles.halign = 'right';
      if (data.section === 'head' && data.column.index === 2) data.cell.styles.halign = 'center';
    },
    didDrawCell: (data) => {
      if (data.section === 'body' && data.column.index === 1) {
        const desc = (body[data.row.index][1] as { desc: string }).desc;
        if (desc) {
          pdf.setFont('Geist', 'normal');
          pdf.setFontSize(7.5);
          pdf.setTextColor(C.muted);
          const t = pdf.splitTextToSize(desc, data.cell.width - 5) as string[];
          pdf.text(t[0], data.cell.x + 2.5, data.cell.y + data.cell.height - 3.2);
        }
      }
    },
  });
  y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;

  if (doc.included.length) {
    y = ensureSpace(pdf, y, 12);
    pdf.setFont('Geist', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(C.muted);
    const t = pdf.splitTextToSize(`Included in your package at no extra cost: ${doc.included.join(', ')}.`, PAGE_W - M * 2) as string[];
    pdf.text(t, M, y + 2);
    y += t.length * 3.8 + 3;
  }

  /* Totals */
  const totals: [string, string, 'normal' | 'bold'][] = [['Subtotal', money(doc.totals.subtotal, doc), 'normal']];
  if (doc.totals.discount) totals.push([doc.totals.discountLabel || 'Discount', `-${money(doc.totals.discount, doc)}`, 'normal']);
  if (doc.totals.taxEnabled) totals.push([doc.totals.taxLabel, money(doc.totals.tax, doc), 'normal']);
  else totals.push(['Taxes', 'Extra, as applicable', 'normal']);
  const boxW = 86;
  const bx = PAGE_W - M - boxW;
  y = ensureSpace(pdf, y, totals.length * 6 + 18);
  y += 2;
  pdf.setFontSize(9);
  for (const [k, v] of totals) {
    pdf.setFont('Geist', 'normal');
    pdf.setTextColor(C.muted);
    pdf.text(k, bx + 3, y);
    pdf.setTextColor(C.text);
    pdf.text(v, PAGE_W - M - 3, y, { align: 'right' });
    y += 6;
  }
  pdf.setFillColor(C.ink);
  pdf.roundedRect(bx, y - 2, boxW, 13, 2, 2, 'F');
  pdf.setFont('Geist', 'bold');
  pdf.setFontSize(8);
  pdf.setTextColor('#cfd5de');
  pdf.setCharSpace(0.5);
  pdf.text(doc.kind === 'quotation' ? 'TOTAL (ONE-TIME)' : 'ESTIMATED TOTAL', bx + 4, y + 6.2);
  pdf.setCharSpace(0);
  pdf.setFontSize(13);
  pdf.setTextColor(C.white);
  pdf.text(money(doc.totals.total, doc), PAGE_W - M - 4, y + 6.6, { align: 'right' });
  y += 17;
  if (doc.currency !== 'INR') {
    pdf.setFont('Geist', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(C.muted);
    pdf.text(`INR equivalent: ${formatMoney(doc.totals.total, 'INR')}`, PAGE_W - M, y - 1, { align: 'right' });
    y += 4;
  }

  /* Recurring charges */
  if (hasRecurring(doc)) {
    y = ensureSpace(pdf, y, 30);
    sectionLabel(pdf, 'Monthly / yearly charges — billed separately', M, y);
    const rows: string[][] = [];
    for (const period of ['monthly', 'annual'] as const) {
      const r = doc.recurring[period];
      for (const l of r.lines) rows.push([l.label + (l.detail ? ` — ${l.detail}` : ''), period === 'monthly' ? 'Monthly' : 'Annual', `${money(l.amount, doc)}${periodSuffix(period)}`]);
      if (r.tax) rows.push([`${PRICING_CONFIG.tax.label}`, period === 'monthly' ? 'Monthly' : 'Annual', `${money(r.tax, doc)}${periodSuffix(period)}`]);
    }
    autoTable(pdf, {
      startY: y + 3,
      margin: { left: M, right: M, bottom: 24 },
      head: [['Item', 'Billing', 'Amount']],
      body: rows,
      theme: 'plain',
      styles: { font: 'Geist', fontSize: 8.5, textColor: C.text, cellPadding: 2.6 },
      headStyles: { fillColor: C.soft, textColor: C.muted, fontStyle: 'bold', fontSize: 7.5 },
      columnStyles: { 1: { cellWidth: 24 }, 2: { cellWidth: 38, halign: 'right', fontStyle: 'bold' } },
      didParseCell: (data) => {
        if (data.section === 'head' && data.column.index === 2) data.cell.styles.halign = 'right';
      },
    });
    y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }

  /* Package includes */
  y = ensureSpace(pdf, y, 30);
  sectionLabel(pdf, `${doc.packageName} includes`, M, y);
  y += 5;
  pdf.setFont('Geist', 'normal');
  pdf.setFontSize(8.5);
  pdf.setTextColor(C.text);
  const feats = [...doc.packageFeatures, ...doc.highlights];
  const half = Math.ceil(feats.length / 2);
  const featW = (PAGE_W - M * 2 - 8) / 2;
  let fy1 = y;
  let fy2 = y;
  feats.forEach((feat, i) => {
    const left = i < half;
    const fx = left ? M : M + featW + 8;
    const fyy = left ? fy1 : fy2;
    const t = pdf.splitTextToSize(feat, featW - 5) as string[];
    if (fyy + t.length * 4.2 > PAGE_H - 26) return;
    pdf.setFillColor(C.primary);
    pdf.circle(fx + 1, fyy - 1.1, 0.7, 'F');
    pdf.text(t, fx + 4, fyy);
    if (left) fy1 += t.length * 4.2 + 0.6;
    else fy2 += t.length * 4.2 + 0.6;
  });
  y = Math.max(fy1, fy2) + 5;

  /* Notes */
  if (doc.notes) {
    const t = pdf.splitTextToSize(doc.notes, PAGE_W - M * 2) as string[];
    y = ensureSpace(pdf, y, Math.min(60, t.length * 4.2 + 10));
    sectionLabel(pdf, 'Notes', M, y);
    y += 5;
    pdf.setFont('Geist', 'normal');
    pdf.setFontSize(8.5);
    pdf.setTextColor(C.text);
    for (const line of t) {
      y = ensureSpace(pdf, y, 5);
      pdf.text(line, M, y);
      y += 4.2;
    }
    y += 4;
  }

  /* Terms */
  const terms: string[] = [...COMPANY_CONFIG.quotation.terms];
  const cn = currencyNote(doc.currency);
  if (cn) terms.splice(1, 0, cn);
  y = ensureSpace(pdf, y, 30);
  sectionLabel(pdf, 'Terms & conditions', M, y);
  y += 5;
  pdf.setFont('Geist', 'normal');
  pdf.setFontSize(7.6);
  pdf.setTextColor(C.muted);
  terms.forEach((term, i) => {
    const t = pdf.splitTextToSize(`${i + 1}. ${term}`, PAGE_W - M * 2) as string[];
    y = ensureSpace(pdf, y, t.length * 3.6 + 1);
    pdf.text(t, M, y);
    y += t.length * 3.6 + 1;
  });

  /* Contact CTA */
  y = ensureSpace(pdf, y + 4, 20);
  pdf.setFillColor(C.soft);
  pdf.roundedRect(M, y, PAGE_W - M * 2, 16, 2.5, 2.5, 'F');
  pdf.setFont('Geist', 'bold');
  pdf.setFontSize(9.5);
  pdf.setTextColor(C.text);
  pdf.text(`Ready to start? Message us on WhatsApp: ${COMPANY_CONFIG.whatsapp.display}`, M + 5, y + 6.6);
  pdf.setFont('Geist', 'normal');
  pdf.setFontSize(8);
  pdf.setTextColor(C.muted);
  pdf.text(`Quote ${doc.id} · ${COMPANY_CONFIG.email} · ${COMPANY_CONFIG.websiteUrl}`, M + 5, y + 11.6);
  pdf.link(M, y, PAGE_W - M * 2, 16, { url: `https://wa.me/${COMPANY_CONFIG.whatsapp.number}` });

  /* Footer on every page */
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i);
    pdf.setDrawColor(C.line);
    pdf.setLineWidth(0.3);
    pdf.line(M, PAGE_H - 14, PAGE_W - M, PAGE_H - 14);
    pdf.setFont('Geist', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(C.faint);
    pdf.text(
      `${COMPANY_CONFIG.name} · ${COMPANY_CONFIG.address.line1}, ${COMPANY_CONFIG.address.country} · WhatsApp ${COMPANY_CONFIG.whatsapp.display} · ${COMPANY_CONFIG.websiteLabel}`,
      M,
      PAGE_H - 9,
    );
    pdf.text(`${doc.id} · Page ${i} of ${pages}`, PAGE_W - M, PAGE_H - 9, { align: 'right' });
    if (i > 1) {
      pdf.setFillColor(C.primary);
      pdf.rect(0, 0, PAGE_W, 1.2, 'F');
    }
  }
  return pdf;
}

/** Generate and download. Returns the Blob too (for native sharing). */
export async function quotePdfBlob(doc: QuoteDocument): Promise<Blob> {
  const pdf = await generateQuotePdf(doc);
  return pdf.output('blob');
}
