"""Side-by-side sheets for the typography options.

python scripts/ui-review/type-compare.py outputs/ui-review/typography
Reads <dir>/{A,B,C}/<view>--<device>.png and writes <dir>/compare/<view>--<device>.webp (labelled A | B | C).
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

root = sys.argv[1] if len(sys.argv) > 1 else "outputs/ui-review/typography"
labels = {"A": "A · Chakra Petch + Be Vietnam Pro", "B": "B · Barlow Condensed + Be Vietnam Pro", "C": "C · Exo 2 + Be Vietnam Pro"}
out_dir = os.path.join(root, "compare")
os.makedirs(out_dir, exist_ok=True)
try:
    FONT = ImageFont.truetype("arialbd.ttf", 22)
except OSError:
    FONT = ImageFont.load_default()

names = sorted(f for f in os.listdir(os.path.join(root, "A")) if f.endswith(".png"))
for name in names:
    shots = [Image.open(os.path.join(root, key, name)).convert("RGB") for key in labels if os.path.exists(os.path.join(root, key, name))]
    scale = .5 if shots[0].width > 1000 else 1
    shots = [s.resize((round(s.width * scale), round(s.height * scale)), Image.LANCZOS) for s in shots]
    gap, bar = 16, 44
    sheet = Image.new("RGB", (sum(s.width for s in shots) + gap * (len(shots) - 1), shots[0].height + bar), (7, 14, 12))
    draw = ImageDraw.Draw(sheet)
    x = 0
    for key, shot in zip(labels, shots):
        sheet.paste(shot, (x, bar))
        draw.rectangle([x, bar - 3, x + shot.width, bar - 1], fill=(200, 170, 110))
        draw.text((x + 10, 10), labels[key] if shot.width > 500 else key, fill=(240, 235, 221), font=FONT)
        x += shot.width + gap
    sheet.save(os.path.join(out_dir, name[:-4] + ".webp"), "WEBP", quality=82, method=5)
print(len(names), "comparison sheets in", out_dir)
