"""Build before/after comparison assets for the UI review.

python scripts/ui-review/make-diffs.py outputs/ui-review

Writes:
  diff/<name>--side-by-side.webp   before | after, labelled
  diff/<name>--pixel-diff.webp     changed pixels highlighted over the after image
  diff/diff-summary.json           share of changed pixels per pair
  board/...                        compressed WebP copies used by review-board.html
"""
import json
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFont

root = sys.argv[1] if len(sys.argv) > 1 else "outputs/ui-review"
before_dir, after_dir = os.path.join(root, "before"), os.path.join(root, "after")
diff_dir, board_dir = os.path.join(root, "diff"), os.path.join(root, "board")
for folder in (diff_dir, os.path.join(board_dir, "before"), os.path.join(board_dir, "after"),
               os.path.join(board_dir, "flows-before"), os.path.join(board_dir, "flows-after"), os.path.join(board_dir, "diff")):
    os.makedirs(folder, exist_ok=True)

try:
    FONT = ImageFont.truetype("arialbd.ttf", 22)
except OSError:
    FONT = ImageFont.load_default()

GOLD, VOID, IVORY = (200, 170, 110), (7, 14, 12), (240, 235, 221)


def labelled(image, text):
    bar = 40
    canvas = Image.new("RGB", (image.width, image.height + bar), VOID)
    canvas.paste(image, (0, bar))
    draw = ImageDraw.Draw(canvas)
    draw.rectangle([0, bar - 2, image.width, bar], fill=GOLD)
    draw.text((14, 8), text, fill=IVORY, font=FONT)
    return canvas


def save_webp(image, path, max_width=None, quality=80):
    if max_width and image.width > max_width:
        image = image.resize((max_width, round(image.height * max_width / image.width)), Image.LANCZOS)
    # WebP is limited to 16383px per side.
    if image.height > 16000:
        image = image.crop((0, 0, image.width, 16000))
    image.save(path, "WEBP", quality=quality, method=5)


summary = []
names = sorted(f for f in os.listdir(after_dir) if f.endswith(".png"))
for name in names:
    stem = name[:-4]
    after = Image.open(os.path.join(after_dir, name)).convert("RGB")
    full = stem.endswith("--full")
    width_cap = 1000 if "--desktop" in stem or "--w1920" in stem or "--tablet" in stem else None
    save_webp(after, os.path.join(board_dir, "after", stem + ".webp"), width_cap, 78 if full else 82)
    before_path = os.path.join(before_dir, name)
    if not os.path.exists(before_path):
        continue
    before = Image.open(before_path).convert("RGB")
    save_webp(before, os.path.join(board_dir, "before", stem + ".webp"), width_cap, 78 if full else 82)
    if full:
        continue  # full pages differ in height; compare them side by side in the board instead

    if before.size != after.size:
        before = before.resize(after.size, Image.LANCZOS)
    pair = Image.new("RGB", (after.width * 2 + 16, after.height + 40), VOID)
    pair.paste(labelled(before, "BEFORE  ·  " + stem), (0, 0))
    pair.paste(labelled(after, "AFTER  ·  " + stem), (after.width + 16, 0))
    save_webp(pair, os.path.join(diff_dir, stem + "--side-by-side.webp"), None, 82)
    save_webp(pair, os.path.join(board_dir, "diff", stem + "--side-by-side.webp"), 1600, 78)

    delta = ImageChops.difference(before, after).convert("L")
    mask = delta.point(lambda value: 255 if value > 24 else 0)
    changed = mask.histogram()[255] / (after.width * after.height)
    dimmed = Image.blend(after, Image.new("RGB", after.size, (0, 0, 0)), 0.65)
    overlay = Image.composite(Image.new("RGB", after.size, (255, 46, 160)), dimmed, mask)
    save_webp(labelled(overlay, f"PIXEL DIFF  ·  {stem}  ·  {changed:.1%} of pixels changed"),
              os.path.join(diff_dir, stem + "--pixel-diff.webp"), None, 82)
    save_webp(labelled(overlay, f"PIXEL DIFF  ·  {stem}  ·  {changed:.1%} changed"),
              os.path.join(board_dir, "diff", stem + "--pixel-diff.webp"), 1000, 76)
    summary.append({"view": stem, "width": after.width, "height": after.height, "changedPixels": round(changed, 4)})

for engine in ("firefox", "webkit"):
    engine_dir = os.path.join(root, "after-" + engine)
    if not os.path.isdir(engine_dir):
        continue
    os.makedirs(os.path.join(board_dir, "after-" + engine), exist_ok=True)
    for name in sorted(os.listdir(engine_dir)):
        if name.endswith(".png") and not name.endswith("--full.png"):
            image = Image.open(os.path.join(engine_dir, name)).convert("RGB")
            cap = 1000 if "--desktop" in name or "--w1920" in name or "--tablet" in name else None
            save_webp(image, os.path.join(board_dir, "after-" + engine, name[:-4] + ".webp"), cap, 80)

for side in ("before", "after"):
    flows = os.path.join(root, side, "flows")
    if not os.path.isdir(flows):
        continue
    for name in sorted(os.listdir(flows)):
        if name.endswith(".png"):
            image = Image.open(os.path.join(flows, name)).convert("RGB")
            save_webp(image, os.path.join(board_dir, "flows-" + side, name[:-4] + ".webp"), 1000, 80)

with open(os.path.join(diff_dir, "diff-summary.json"), "w", encoding="utf-8") as handle:
    json.dump(summary, handle, indent=2)
print(f"{len(summary)} viewport pairs compared")
for row in summary:
    print(f"  {row['view']:<28} {row['changedPixels']:.1%}")
