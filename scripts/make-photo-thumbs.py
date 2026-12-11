"""
Generate gallery thumbnails for src/assets/Photos.

Run after adding photos:  python3 scripts/make-photo-thumbs.py
Needs Pillow (pip install Pillow).

- Writes src/assets/Photos/thumbs/<name>.webp at 1000px wide (used in grids and on the home page).
- Downscales any original wider or taller than 2560px in place (used in the lightbox).
- Prints the width/height entries to paste into PhotographyData.tsx.
"""
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'Photos'
THUMBS = ROOT / 'thumbs'
THUMBS.mkdir(exist_ok=True)
MAX_ORIGINAL = 2560
THUMB_WIDTH = 1000

for path in sorted(ROOT.glob('*.jpg'), key=lambda p: int(p.stem[1:])):
	with Image.open(path) as im:
		im = ImageOps.exif_transpose(im).convert('RGB')
		if max(im.size) > MAX_ORIGINAL:
			im.thumbnail((MAX_ORIGINAL, MAX_ORIGINAL), Image.LANCZOS)
			im.save(path, 'JPEG', quality=86, optimize=True, progressive=True)
		w, h = im.size
		thumb = THUMBS / f'{path.stem}.webp'
		if not thumb.exists():
			t = im.copy()
			t.thumbnail((THUMB_WIDTH, THUMB_WIDTH * 3), Image.LANCZOS)
			t.save(thumb, 'WEBP', quality=76, method=6)
		print(f"\t{{ file: '{path.stem}', width: {w}, height: {h} }},")
