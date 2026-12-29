# The squares of the board in the reminder email (server/boardImage.ts): every piece on every kind of square, in one picture.
# 13 across: no piece, then wK wQ wR wB wN wP bK bQ bR bB bN bP. 4 down: light, dark, light and dark of the last move.
# The colours and the pieces are the ones the site starts with (src/utils/appearance.ts). Needs Playwright and Pillow.
#   python3 scripts/make-board-tiles.py
import asyncio, io, struct, zlib
from pathlib import Path
from PIL import Image
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
TILE = 64
LIGHT, DARK = (222, 189, 145), (184, 117, 65)
LAST = lambda square: tuple(round(own * 0.58 + mark * 0.42) for own, mark in zip(square, (155, 199, 0)))
PIECES = [''] + [c + p for c in 'wb' for p in 'KQRBNP']

async def main():
    rows = ''
    for color in (LIGHT, DARK, LAST(LIGHT), LAST(DARK)):
        for piece in PIECES:
            art = (ROOT / f'public/pieces/merida/{piece}.svg').as_uri() if piece else ''
            rows += f'<i style="background:{f"url({art}) center/100% 100% " if art else ""}rgb{color}"></i>'
    page_html = ROOT / 'scripts' / '.tiles.html'
    page_html.write_text(f'<style>body{{margin:0;display:grid;grid-template-columns:repeat(13,{TILE}px)}}i{{width:{TILE}px;height:{TILE}px}}</style>{rows}')
    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch()
            page = await browser.new_page(viewport={'width': 13 * TILE, 'height': 4 * TILE})
            await page.goto(page_html.as_uri())
            await page.wait_for_timeout(500)
            shot = await page.screenshot()
            await browser.close()
    finally:
        page_html.unlink()
    image = Image.open(io.BytesIO(shot)).convert('RGB')
    # Written without row filters, so that the server can read it with nothing but zlib.
    raw = b''.join(b'\0' + image.crop((0, y, image.width, y + 1)).tobytes() for y in range(image.height))
    chunk = lambda kind, data: struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))
    out = ROOT / 'server' / 'board-tiles.png'
    out.write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', image.width, image.height, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))
    print(out, image.size, out.stat().st_size, 'bytes')

asyncio.run(main())
