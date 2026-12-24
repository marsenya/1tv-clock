#!/usr/bin/env python3
"""Проверяет файлы сайта и собирает их в dist/."""
from pathlib import Path
import shutil
import sys

root = Path(__file__).resolve().parent.parent
src, dist = root / "site", root / "dist"

required = [
    "index.html", "style.css", "favicon.svg", "manifest.webmanifest",
    "js/main.js", "js/clock.js", "js/glyphs.js", "js/sky.js", "js/audio.js",
    "shaders/sky.frag", "audio/day.m4a", "audio/evening.m4a",
]
missing = [f for f in required if not (src / f).is_file()]
if missing:
    sys.exit("Не хватает файлов: " + ", ".join(missing))

shutil.rmtree(dist, ignore_errors=True)
shutil.copytree(src, dist)
print(f"Готово: {sum(p.is_file() for p in dist.rglob('*'))} файлов в dist/")
