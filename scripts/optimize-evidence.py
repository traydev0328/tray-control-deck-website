#!/usr/bin/env python3
"""본체 evidence 스크린샷을 웹용 WebP 로 변환한다.

- 입력: TRAY_CONTROL_DECK_DIR (기본: ../source/TRAY-CONTROL-DECK) 의 evidence/
- 출력: public/evidence/*.webp  (원본 폭과 절반 폭 두 가지)
- 스크린샷은 모의 데이터로 렌더링한 미리보기이며, 사이트의 캡션에 그 사실을 표시한다.

사용: python3 scripts/optimize-evidence.py
"""
import os
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
_DEFAULT_BODY = ROOT.parent / "source-v1.2.0" / "TRAY-CONTROL-DECK"
if not _DEFAULT_BODY.exists():
    _DEFAULT_BODY = ROOT.parent / "source" / "TRAY-CONTROL-DECK"
BODY = Path(os.environ.get("TRAY_CONTROL_DECK_DIR", _DEFAULT_BODY))
SOURCE = BODY / "evidence"
OUT = ROOT / "public" / "evidence"

# (원본 상대 경로, 출력 이름, 최대 폭)
# 모바일에서는 전체 데스크톱 화면이 너무 작아 읽을 수 없다. 관심 영역만 잘라 별도 WebP 로 만든다.
# (원본 상대 경로, 출력 이름, 자를 상자 left, top, right, bottom)
MOBILE_CROPS = {
    "studio-home": (250, 120, 950, 880),
    "studio-editor": (240, 150, 1120, 880),
    "studio-sensors": (250, 150, 880, 770),
    "deck-main": (0, 0, 1250, 1200),
    "phone-main": (0, 0, 820, 1780),
    "deck-media": (0, 0, 1250, 1200),
}

ITEMS = [
    ("studio-preview/01-home.png", "studio-home", 1520),
    ("studio-preview/03-editor-tile.png", "studio-editor", 1520),
    ("studio-preview/06-sensors.png", "studio-sensors", 1520),
    ("studio-preview/11-connect.png", "studio-connect", 1520),
    ("studio-preview/08-automation.png", "studio-automation", 1520),
    ("ui-preview/deck-main-tablet.png", "deck-main", 2000),
    ("ui-preview/deck-media-tablet.png", "deck-media", 2000),
    ("ui-preview/deck-power-tablet.png", "deck-power", 2000),
    ("ui-preview/deck-gaming-tablet.png", "deck-gaming", 2000),
    ("ui-preview/pair-phone.png", "pair-phone", 824),
    ("ui-preview/phone-app-main.png", "phone-main", 900),
    ("ui-preview/deck-main-phone.png", "deck-phone", 900),
    ("theme-lab/big-aurora.png", "theme-aurora", 1400),
    ("theme-lab/big-neon-city.png", "theme-neon-city", 1400),
    ("theme-lab/big-hologram.png", "theme-hologram", 1400),
]


def main() -> int:
    if not SOURCE.exists():
        print(f"evidence 폴더가 없습니다: {SOURCE}", file=sys.stderr)
        return 1
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    for relative, name, max_width in ITEMS:
        source = SOURCE / relative
        if not source.exists():
            print(f"건너뜀(없음): {relative}")
            continue
        with Image.open(source) as image:
            image = image.convert("RGB")
            width = min(image.width, max_width)
            for target_width, suffix in ((width, ""), (min(width, 760), "-760")):
                height = round(image.height * target_width / image.width)
                resized = image.resize((target_width, height), Image.LANCZOS)
                path = OUT / f"{name}{suffix}.webp"
                resized.save(path, "WEBP", quality=82, method=6)
                total += path.stat().st_size

            crop = MOBILE_CROPS.get(name)
            if crop:
                box = (
                    max(0, crop[0]),
                    max(0, crop[1]),
                    min(image.width, crop[2]),
                    min(image.height, crop[3]),
                )
                mobile = image.crop(box)
                mobile_width = min(mobile.width, 760)
                mobile_height = round(mobile.height * mobile_width / mobile.width)
                mobile = mobile.resize((mobile_width, mobile_height), Image.LANCZOS)
                mobile_path = OUT / f"{name}-mobile.webp"
                mobile.save(mobile_path, "WEBP", quality=84, method=6)
                total += mobile_path.stat().st_size
        print(f"{relative} → evidence/{name}.webp")
    print(f"완료: {total / 1024:.0f} KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
