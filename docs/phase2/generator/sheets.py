"""Renders a PDF's pages into numbered contact sheets (12 pages each) for a quick visual check, plus single pages on request."""
import sys
import pypdfium2 as pdfium
from PIL import Image, ImageDraw

pdf_path, out_prefix = sys.argv[1], sys.argv[2]
singles = [int(x) for x in sys.argv[3].split(",")] if len(sys.argv) > 3 and sys.argv[3] else []
pdf = pdfium.PdfDocument(pdf_path)
n = len(pdf)
print("pages", n)
thumbs = []
for i in range(n):
    im = pdf[i].render(scale=0.42).to_pil().convert("RGB")
    if im.width > im.height:  # landscape page: fit it inside the portrait cell
        im.thumbnail((int(595 * 0.42), int(842 * 0.42)))
    thumbs.append(im)
    if i + 1 in singles:
        pdf[i].render(scale=1.25).to_pil().save(f"{out_prefix}-p{i + 1}.png")
per = 12
w, h = int(595 * 0.42), int(842 * 0.42)
for s in range(0, n, per):
    group = thumbs[s:s + per]
    sheet = Image.new("RGB", (w * 4 + 50, (h + 22) * 3 + 10), "white")
    dr = ImageDraw.Draw(sheet)
    for k, im in enumerate(group):
        x, y = 10 + (k % 4) * (w + 10), 10 + (k // 4) * (h + 22)
        sheet.paste(im, (x, y + 18))
        dr.rectangle([x - 1, y + 17, x + w, y + 18 + h], outline="#999999")
        dr.text((x, y), f"page {s + k + 1}", fill="black")
    sheet.save(f"{out_prefix}-sheet{s // per + 1}.png")
    print("sheet", s // per + 1)
