import { jsPDF } from 'jspdf';
import type { BriefAnalysis } from '../types/brief.ts';
import { toSafeSlug } from './exportBrief.ts';

/**
 * Standard PDF Helvetica (WinAnsi) does not support ₹, smart quotes, or em-dashes.
 * Normalize common typography glyphs so exported PDFs render cleanly with zero garbled chars.
 */
function safeText(input: string | null | undefined): string {
  if (!input) return '';
  return String(input)
    .replace(/\u20B9/g, 'INR ')
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
}

function formatCategory(cat: string): string {
  const c = safeText(cat);
  return c ? c.charAt(0).toUpperCase() + c.slice(1) : 'Item';
}

export function exportBriefToPdf(analysis: BriefAnalysis): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // ~595.28
  const pageHeight = doc.internal.pageSize.getHeight(); // ~841.89
  const marginX = 44;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 52;
  let y = 0;

  const palette = {
    navy: [54, 28, 77] as const,
    slate900: [18, 16, 20] as const,
    slate700: [55, 48, 64] as const,
    slate500: [108, 96, 122] as const,
    slate200: [215, 206, 224] as const,
    slate50: [250, 242, 230] as const,
    teal: [234, 106, 71] as const,
    tealLight: [235, 226, 247] as const,
    greenText: [20, 83, 45] as const,
    greenBorder: [187, 247, 208] as const,
    greenBg: [236, 253, 245] as const,
    amberText: [120, 53, 15] as const,
    amberBorder: [253, 230, 138] as const,
    amberBg: [255, 251, 235] as const,
    redText: [127, 29, 29] as const,
    redBorder: [254, 202, 202] as const,
    redBg: [254, 242, 242] as const,
    white: [255, 255, 255] as const,
  };

  type Rgb = readonly [number, number, number];
  const setFill = (rgb: Rgb) => doc.setFillColor(rgb[0], rgb[1], rgb[2]);
  const setDraw = (rgb: Rgb) => doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
  const setText = (rgb: Rgb) => doc.setTextColor(rgb[0], rgb[1], rgb[2]);

  function addPageWithTopRule() {
    doc.addPage();
    y = 48;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...palette.slate500);
    doc.text('RVM Solutions', marginX, 28);
    doc.setFont('helvetica', 'normal');
    const titleShort = safeText(analysis.overview.projectTitle).slice(0, 60);
    doc.text(titleShort, pageWidth - marginX, 28, { align: 'right' });
    doc.setDrawColor(...palette.slate200);
    doc.setLineWidth(0.75);
    doc.line(marginX, 34, pageWidth - marginX, 34);
  }

  function ensureSpace(requiredHeight: number) {
    if (y + requiredHeight > bottomLimit) {
      addPageWithTopRule();
    }
  }

  function drawSectionHeader(
    title: string,
    count: number | null,
    accentColor: readonly [number, number, number],
  ) {
    ensureSpace(44);
    y += 14;
    doc.setFillColor(...accentColor);
    doc.rect(marginX, y - 10, 4, 14, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(...accentColor);
    const label = count !== null ? `${safeText(title)} (${count})` : safeText(title);
    doc.text(label, marginX + 12, y + 1);

    y += 9;
    doc.setDrawColor(...palette.slate200);
    doc.setLineWidth(0.6);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 12;
  }

  // --- Executive Navy Header Banner ---
  const bannerTitleLines = doc.splitTextToSize(
    safeText(analysis.overview.projectTitle || 'Draft Project Brief'),
    contentWidth,
  );
  const bannerSummaryLines = doc.splitTextToSize(
    safeText(analysis.overview.summary),
    contentWidth,
  );
  const bannerHeight = 76 + bannerTitleLines.length * 22 + Math.min(bannerSummaryLines.length, 3) * 14;

  doc.setFillColor(...palette.navy);
  doc.rect(0, 0, pageWidth, bannerHeight, 'F');

  // Subtle teal bottom accent line on banner
  doc.setFillColor(...palette.teal);
  doc.rect(0, bannerHeight - 3, pageWidth, 3, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(243, 207, 90);
  doc.text('RVM Solutions', marginX, 32);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  const dateLabel = new Date(analysis.analyzedAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  doc.text(
    `Draft Project Brief  |  ${safeText(analysis.engineLabel)}  |  ${dateLabel}`,
    pageWidth - marginX,
    32,
    { align: 'right' },
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(255, 255, 255);
  let headerY = 58;
  doc.text(bannerTitleLines, marginX, headerY);
  headerY += bannerTitleLines.length * 22 + 2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(226, 232, 240);
  doc.text(bannerSummaryLines.slice(0, 3), marginX, headerY);

  y = bannerHeight + 20;

  // --- Numeric Summary Strip (5 boxes) ---
  const openQuestions = analysis.questions.filter((q) => !q.resolved).length;
  const metrics = [
    { label: 'Confirmed', value: String(analysis.confirmed.length), bg: palette.greenBg, border: palette.greenBorder, text: palette.greenText },
    { label: 'Unclear', value: String(analysis.unclear.length), bg: palette.amberBg, border: palette.amberBorder, text: palette.amberText },
    { label: 'Missing', value: String(analysis.missing.length), bg: palette.redBg, border: palette.redBorder, text: palette.redText },
    { label: 'Vague Terms', value: String(analysis.vagueTerms.length), bg: palette.slate50, border: palette.slate200, text: palette.slate700 },
    { label: 'Open Qs', value: String(openQuestions), bg: palette.slate50, border: palette.slate200, text: palette.slate700 },
  ];

  const gap = 8;
  const boxW = (contentWidth - gap * (metrics.length - 1)) / metrics.length;
  const boxH = 44;

  metrics.forEach((m, idx) => {
    const bx = marginX + idx * (boxW + gap);
    setFill(m.bg);
    setDraw(m.border);
    doc.setLineWidth(0.75);
    doc.roundedRect(bx, y, boxW, boxH, 5, 5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    setText(m.text);
    doc.text(m.label.toUpperCase(), bx + 9, y + 15);

    doc.setFontSize(16);
    setText(palette.slate900);
    doc.text(m.value, bx + 9, y + 34);
  });

  y += boxH + 14;

  // --- Key Project Details Grid ---
  drawSectionHeader('Key Project Details', null, palette.slate900);

  const detailRows = [
    { label: 'Deadline', value: safeText(analysis.overview.deadline) },
    { label: 'Budget', value: safeText(analysis.overview.budget) },
    { label: 'Stated Goal', value: safeText(analysis.overview.goal) },
    { label: 'Target Audience', value: safeText(analysis.overview.audience) },
  ];

  const labelColW = 105;
  detailRows.forEach((row) => {
    const isTbc = row.value.toLowerCase() === 'to be confirmed';
    const valLines = doc.splitTextToSize(row.value || 'To be confirmed', contentWidth - labelColW - 22);
    const rowH = Math.max(24, valLines.length * 13 + 10);
    ensureSpace(rowH + 4);

    setFill(isTbc ? palette.redBg : palette.slate50);
    setDraw(isTbc ? palette.redBorder : palette.slate200);
    doc.setLineWidth(0.6);
    doc.roundedRect(marginX, y, contentWidth, rowH, 4, 4, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    setText(palette.slate700);
    doc.text(row.label, marginX + 10, y + 15);

    doc.setFont('helvetica', isTbc ? 'bold' : 'normal');
    doc.setFontSize(9.5);
    setText(isTbc ? palette.redText : palette.slate900);
    doc.text(valLines, marginX + labelColW + 10, y + 15);

    y += rowH + 6;
  });

  // --- Requirement Sections Helper ---
  function renderRequirementList(
    title: string,
    items: BriefAnalysis['confirmed'],
    colors: {
      heading: readonly [number, number, number];
      bg: readonly [number, number, number];
      border: readonly [number, number, number];
      quoteText: readonly [number, number, number];
    },
    emptyText: string,
  ) {
    drawSectionHeader(title, items.length, colors.heading);

    if (items.length === 0) {
      ensureSpace(22);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9.5);
      doc.setTextColor(...palette.slate500);
      doc.text(emptyText, marginX + 4, y + 10);
      y += 22;
      return;
    }

    items.forEach((item) => {
      const textLines = doc.splitTextToSize(safeText(item.text), contentWidth - 24);
      const quoteStr = item.sourceQuote
        ? `Source phrase: "${safeText(item.sourceQuote)}"${item.quoteVerified ? ' (verified)' : ' (check verbatim)'}`
        : '';
      const quoteLines = quoteStr ? doc.splitTextToSize(quoteStr, contentWidth - 32) : [];
      const noteLines = item.note ? doc.splitTextToSize(safeText(item.note), contentWidth - 24) : [];

      const cardH =
        18 +
        textLines.length * 13 +
        (quoteLines.length ? quoteLines.length * 11.5 + 10 : 0) +
        (noteLines.length ? noteLines.length * 11.5 + 6 : 0) +
        8;

      ensureSpace(cardH + 8);

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...palette.slate200);
      doc.setLineWidth(0.65);
      doc.roundedRect(marginX, y, contentWidth, cardH, 4, 4, 'FD');

      let cy = y + 14;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...colors.heading);
      doc.text(formatCategory(item.category).toUpperCase(), marginX + 12, cy);
      cy += 13;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...palette.slate900);
      doc.text(textLines, marginX + 12, cy);
      cy += textLines.length * 13;

      if (quoteLines.length) {
        cy += 2;
        const qBoxH = quoteLines.length * 11.5 + 8;
        doc.setFillColor(...colors.bg);
        doc.setDrawColor(...colors.border);
        doc.setLineWidth(0.5);
        doc.roundedRect(marginX + 10, cy - 8, contentWidth - 20, qBoxH, 3, 3, 'FD');

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(...colors.quoteText);
        doc.text(quoteLines, marginX + 16, cy + 2);
        cy += qBoxH + 2;
      }

      if (noteLines.length) {
        cy += 3;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(...palette.slate700);
        doc.text(noteLines, marginX + 12, cy);
      }

      y += cardH + 7;
    });
  }

  renderRequirementList(
    'Confirmed Requirements',
    analysis.confirmed,
    {
      heading: palette.greenText,
      bg: palette.greenBg,
      border: palette.greenBorder,
      quoteText: palette.greenText,
    },
    'No explicitly confirmed items found yet.',
  );

  renderRequirementList(
    'Unclear Details',
    analysis.unclear,
    {
      heading: palette.amberText,
      bg: palette.amberBg,
      border: palette.amberBorder,
      quoteText: palette.amberText,
    },
    'No unclear items flagged.',
  );

  if (analysis.vagueTerms.length > 0) {
    drawSectionHeader('Flagged Vague Terms', analysis.vagueTerms.length, palette.amberText);
    analysis.vagueTerms.forEach((v) => {
      const reasonLines = doc.splitTextToSize(safeText(v.reason), contentWidth - 24);
      const qLines = doc.splitTextToSize(`Ask: ${safeText(v.suggestedQuestion)}`, contentWidth - 24);
      const blockH = 20 + reasonLines.length * 11.5 + qLines.length * 11.5 + 10;
      ensureSpace(blockH + 6);

      doc.setFillColor(...palette.amberBg);
      doc.setDrawColor(...palette.amberBorder);
      doc.setLineWidth(0.6);
      doc.roundedRect(marginX, y, contentWidth, blockH, 4, 4, 'FD');

      let cy = y + 15;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...palette.amberText);
      doc.text(`"${safeText(v.sourceQuote)}"`, marginX + 12, cy);
      cy += 13;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...palette.slate700);
      doc.text(reasonLines, marginX + 12, cy);
      cy += reasonLines.length * 11.5 + 3;

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...palette.teal);
      doc.text(qLines, marginX + 12, cy);

      y += blockH + 6;
    });
  }

  renderRequirementList(
    'Missing Information (To Be Confirmed)',
    analysis.missing,
    {
      heading: palette.redText,
      bg: palette.redBg,
      border: palette.redBorder,
      quoteText: palette.redText,
    },
    'No critical missing decisions detected.',
  );

  // --- Deliverables Checklist ---
  drawSectionHeader('Deliverables Checklist', analysis.deliverables.length, palette.teal);
  if (analysis.deliverables.length === 0) {
    ensureSpace(22);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(...palette.slate500);
    doc.text('Deliverables to be confirmed with the client.', marginX + 4, y + 10);
    y += 22;
  } else {
    analysis.deliverables.forEach((d) => {
      const labelLines = doc.splitTextToSize(safeText(d.text), contentWidth - 96);
      const rowH = Math.max(24, labelLines.length * 13 + 10);
      ensureSpace(rowH + 5);

      setFill(d.checked ? palette.greenBg : palette.slate50);
      setDraw(palette.slate200);
      doc.setLineWidth(0.55);
      doc.roundedRect(marginX, y, contentWidth, rowH, 4, 4, 'FD');

      // Vector checkbox
      setDraw(d.checked ? palette.teal : palette.slate500);
      setFill(d.checked ? palette.teal : palette.white);
      doc.setLineWidth(0.9);
      doc.roundedRect(marginX + 10, y + 7, 10, 10, 2, 2, 'FD');
      if (d.checked) {
        doc.setDrawColor(255, 255, 255);
        doc.setLineWidth(1.3);
        doc.line(marginX + 12, y + 12, marginX + 14.2, y + 14.2);
        doc.line(marginX + 14.2, y + 14.2, marginX + 18, y + 9.5);
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      setText(palette.slate900);
      doc.text(labelLines, marginX + 28, y + 15);

      const statusText =
        d.status === 'confirmed' ? 'Confirmed' : d.status === 'unclear' ? 'Unclear' : 'Missing';
      const statusColor: Rgb =
        d.status === 'confirmed'
          ? palette.greenText
          : d.status === 'unclear'
            ? palette.amberText
            : palette.redText;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      setText(statusColor);
      doc.text(statusText, pageWidth - marginX - 10, y + 15, { align: 'right' });

      y += rowH + 5;
    });
  }

  // --- Prioritized Client Questions ---
  const mustQs = analysis.questions.filter((q) => q.priority === 'must_answer');
  const laterQs = analysis.questions.filter((q) => q.priority === 'clarify_later');

  drawSectionHeader('Client Clarification Questions', analysis.questions.length, palette.slate900);

  function renderQuestionSubset(subTitle: string, list: BriefAnalysis['questions'], subColor: readonly [number, number, number]) {
    ensureSpace(24);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...subColor);
    doc.text(`${subTitle} (${list.length})`, marginX, y + 10);
    y += 18;

    if (list.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(...palette.slate500);
      doc.text('None', marginX + 10, y + 6);
      y += 16;
      return;
    }

    list.forEach((q, idx) => {
      const statusTag = q.resolved ? '[RESOLVED]' : '[OPEN]';
      const qLines = doc.splitTextToSize(
        `${idx + 1}. ${statusTag} ${safeText(q.question)}`,
        contentWidth - 20,
      );
      const ansLines = q.clientAnswer.trim()
        ? doc.splitTextToSize(`Client answer: ${safeText(q.clientAnswer.trim())}`, contentWidth - 28)
        : [];
      const rowH = qLines.length * 12.5 + (ansLines.length ? ansLines.length * 11.5 + 6 : 0) + 12;

      ensureSpace(rowH + 6);

      setFill(q.resolved ? palette.slate50 : palette.white);
      setDraw(palette.slate200);
      doc.setLineWidth(0.55);
      doc.roundedRect(marginX, y, contentWidth, rowH, 4, 4, 'FD');

      doc.setFont('helvetica', q.resolved ? 'normal' : 'bold');
      doc.setFontSize(9);
      setText(q.resolved ? palette.slate500 : palette.slate900);
      doc.text(qLines, marginX + 10, y + 14);

      if (ansLines.length) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(...palette.teal);
        doc.text(ansLines, marginX + 18, y + 14 + qLines.length * 12.5 + 2);
      }

      y += rowH + 6;
    });

    y += 4;
  }

  renderQuestionSubset('Must answer before starting', mustQs, palette.redText);
  renderQuestionSubset('Clarify later', laterQs, palette.slate700);

  // --- Original Request Appendix ---
  drawSectionHeader('Appendix: Original Client Message', null, palette.slate700);
  const origLines = doc.splitTextToSize(safeText(analysis.originalRequest), contentWidth - 24);
  const chunkSize = 36;
  for (let i = 0; i < origLines.length; i += chunkSize) {
    const chunk = origLines.slice(i, i + chunkSize);
    const blockH = chunk.length * 12.5 + 18;
    ensureSpace(blockH + 4);

    doc.setFillColor(...palette.slate50);
    doc.setDrawColor(...palette.slate200);
    doc.setLineWidth(0.6);
    doc.roundedRect(marginX, y, contentWidth, blockH, 4, 4, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.75);
    doc.setTextColor(...palette.slate700);
    doc.text(chunk, marginX + 12, y + 14);
    y += blockH + 8;
  }

  // --- Running Footer & Page Numbers on Every Page ---
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...palette.slate200);
    doc.setLineWidth(0.6);
    doc.line(marginX, pageHeight - 36, pageWidth - marginX, pageHeight - 36);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...palette.slate500);
    doc.text(
      'Generated locally by RVM Solutions  |  Draft brief for human review  |  No client text stored permanently',
      marginX,
      pageHeight - 22,
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 22, {
      align: 'right',
    });
  }

  const filename = `${toSafeSlug(analysis.overview.projectTitle)}-brief.pdf`;
  doc.save(filename);
  return filename;
}
