#!/usr/bin/env python3
"""Export the four browser captures as the existing quality-88 JPEG dossier."""
from pathlib import Path
from PIL import Image, ImageStat

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT.parent / 'shots'
for index, name in enumerate(('cover', 'select', 'range', 'ko'), 1):
    source = SHOTS / f'{name}.png'
    image = Image.open(source).convert('RGB')
    assert image.size == (1280, 720), (name, image.size)
    assert source.stat().st_size >= 60 * 1024, (name, 'incomplete PNG capture')
    target = ROOT / 'screenshots' / f'{index:02d}-{name}.jpg'
    image.save(target, quality=88, subsampling=0, optimize=True, progressive=True)
    assert target.stat().st_size < 256 * 1024, (name, 'JPEG over dossier cap')
    bands = [image.crop((0, a, 1280, b)).convert('L') for a, b in ((0, 120), (120, 580), (580, 720))]
    brightness = '/'.join(f'{ImageStat.Stat(band).mean[0]:.1f}' for band in bands)
    near_black = sum(image.convert('L').histogram()[:24]) / (1280 * 720) * 100
    print(f'{target.name}: {target.stat().st_size:,} bytes; PNG {source.stat().st_size:,}; top/middle/bottom luma {brightness}; near-black {near_black:.1f}%')
