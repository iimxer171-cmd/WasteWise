// Shared helpers for building the WasteWise Phase 2 Word documents with docx-js.
const fs = require("fs");
const path = require("path");
const d = require("docx");
const {
  Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ShadingType, ImageRun,
  AlignmentType, BorderStyle, PageBreak, LevelFormat,
} = d;

const GREEN = "0F5132";
const TINT = "D9EFE2";
const BODY_FONT = "Times New Roman";
const HEAD_FONT = "Arial";

/** Pixel size of a PNG or JPEG file. */
function imageSize(file) {
  const b = fs.readFileSync(file);
  if (b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), type: "png", data: b };
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const marker = b[i + 1];
    const len = b.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7), type: "jpg", data: b };
    }
    i += 2 + len;
  }
  throw new Error("unknown image size: " + file);
}

/** Inline text with **bold** and `code` marks. */
function runs(text, opts = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...opts }));
    const t = m[0];
    if (t.startsWith("**")) out.push(new TextRun({ ...opts, text: t.slice(2, -2), bold: true }));
    else out.push(new TextRun({ ...opts, text: t.slice(1, -1), font: "Consolas", size: (opts.size ?? 22) - 2 }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...opts }));
  return out;
}

const P = (text, extra = {}) => new Paragraph({ children: runs(text), spacing: { after: 120 }, ...extra });
const H1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(text)], pageBreakBefore: true });
const H1keep = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(text)] });
const H2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] });
const H3 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(text)] });
const bullet = (text, level = 0) => new Paragraph({ numbering: { reference: "bullets", level }, children: runs(text), spacing: { after: 60 } });
const numbered = (text, ref = "steps", level = 0) => new Paragraph({ numbering: { reference: ref, level }, children: runs(text), spacing: { after: 60 } });
const pageBreak = () => new Paragraph({ children: [new PageBreak()] });

/** A requirement line: bold ID, then the text. */
const req = (id, text) =>
  new Paragraph({ children: [new TextRun({ text: id + ":  ", bold: true, color: GREEN }), ...runs(text)], indent: { left: 360 }, spacing: { after: 80 } });

const border = { style: BorderStyle.SINGLE, size: 4, color: "9FC5B0" };
const borders = { top: border, bottom: border, left: border, right: border };

function cell(content, width, { header = false, shade } = {}) {
  const paras = (Array.isArray(content) ? content : [content]).map((c) =>
    c instanceof Paragraph ? c : new Paragraph({ children: runs(String(c), { size: 20, bold: header || undefined, color: header ? GREEN : undefined }), spacing: { after: 40 } }),
  );
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders,
    shading: header || shade ? { type: ShadingType.CLEAR, color: "auto", fill: header ? TINT : shade } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: paras,
  });
}

/** table(["A","B"], [[..],[..]], [w1,w2]) — widths in DXA, summing to the table width. */
function table(headers, rows, widths) {
  const total = widths.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      ...(headers ? [new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, widths[i], { header: true })) })] : []),
      ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, widths[i])) })),
    ],
  });
}

/** Two-column key/value table (e.g. a use-case description). */
function kvTable(pairs, widths = [2200, 7438]) {
  return new Table({
    width: { size: widths[0] + widths[1], type: WidthType.DXA },
    columnWidths: widths,
    rows: pairs.map(([k, v]) => new TableRow({ cantSplit: false, children: [cell(k, widths[0], { header: true }), cell(v, widths[1])] })),
  });
}

let figureNo = 0;
/** An image scaled to fit maxW x maxH pixels (96 dpi), with a numbered caption. */
function figure(file, caption, { maxW = 640, maxH = 820 } = {}) {
  const s = imageSize(file);
  const scale = Math.min(maxW / s.w, maxH / s.h, 1.6);
  figureNo++;
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { before: 120, after: 60 },
      children: [new ImageRun({ type: s.type, data: s.data, transformation: { width: Math.round(s.w * scale), height: Math.round(s.h * scale) }, altText: { title: caption, description: caption, name: path.basename(file) } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [new TextRun({ text: `Figure ${figureNo}. `, bold: true, size: 20, color: GREEN }), new TextRun({ text: caption, italics: true, size: 20 })],
    }),
  ];
}
const resetFigures = () => (figureNo = 0);

const styles = {
  default: { document: { run: { font: BODY_FONT, size: 22 } } },
  paragraphStyles: [
    { id: "Title", name: "Title", basedOn: "Normal", run: { font: HEAD_FONT, size: 56, bold: true, color: GREEN }, paragraph: { alignment: AlignmentType.RIGHT, spacing: { before: 0, after: 120 } } },
    { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: HEAD_FONT, size: 32, bold: true, color: GREEN }, paragraph: { spacing: { before: 240, after: 160 }, keepNext: true, outlineLevel: 0 } },
    { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: HEAD_FONT, size: 26, bold: true, color: GREEN }, paragraph: { spacing: { before: 240, after: 100 }, keepNext: true, outlineLevel: 1 } },
    { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: HEAD_FONT, size: 22, bold: true, color: "1F3A2C" }, paragraph: { spacing: { before: 180, after: 80 }, keepNext: true, outlineLevel: 2 } },
  ],
};

const numbering = {
  config: [
    { reference: "bullets", levels: [
      { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } },
      { level: 1, format: LevelFormat.BULLET, text: "–", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1000, hanging: 270 } } } },
    ] },
    ...Array.from({ length: 40 }, (_, i) => ({ reference: `steps${i}`, levels: [
      { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } },
    ] })),
  ],
};

module.exports = { d, P, H1, H1keep, H2, H3, bullet, numbered, req, table, kvTable, figure, resetFigures, pageBreak, runs, styles, numbering, GREEN, TINT, HEAD_FONT, BODY_FONT, imageSize };
