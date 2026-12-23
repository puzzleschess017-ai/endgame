"""Share-preview cards (1200x630) for each training mode, in the style of public/assets/social-card.png.

Run from the repository: python3 scripts/make-share-cards.py  (needs: pip install playwright pillow; playwright install chromium)
Writes public/assets/og/<mode>.jpg, which server/seo.ts gives as og:image for that page.
"""
import asyncio, base64
from pathlib import Path
from PIL import Image
from playwright.async_api import async_playwright

PUB = Path(__file__).resolve().parent.parent / 'public'
OUT = PUB / 'assets/og'
OUT.mkdir(parents=True, exist_ok=True)

def data_uri(p: Path, mime: str) -> str:
    return f'data:{mime};base64,' + base64.b64encode(p.read_bytes()).decode()

LOGO = data_uri(PUB / 'assets/aistudio/chess-tactics-guide-logo.png', 'image/png')
PIECES = {c: data_uri(PUB / f'pieces/cburnett/{c}.svg', 'image/svg+xml') for c in
          [f'{s}{p}' for s in 'wb' for p in 'KQRBNP']}

def board(fen: str, *, hidden=False, marks=(), last=(), faded=False) -> str:
    rows = fen.split()[0].split('/')
    cells = []
    for r, row in enumerate(rows):
        f = 0
        for ch in row:
            if ch.isdigit():
                for _ in range(int(ch)):
                    cells.append((r, f, None)); f += 1
            else:
                cells.append((r, f, ('w' if ch.isupper() else 'b') + ch.upper())); f += 1
    html = []
    for r, f, piece in cells:
        sq = 'abcdefgh'[f] + str(8 - r)
        light = (r + f) % 2 == 0
        bg = '#eeeed2' if light else '#769656'
        if sq in last:
            bg = '#bbcb2b' if light else '#93ab1f'
        inner = ''
        if piece and not hidden:
            inner = f'<img src="{PIECES[piece]}" style="display:block;width:100%;height:100%;{"opacity:.18;" if faded else ""}">'
        if sq in marks:
            inner += '<div class="mark"></div>'
        html.append(f'<div class="sq" style="background:{bg}">{inner}</div>')
    return '<div class="board">' + ''.join(html) + '</div>'

CSS = """
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;font-family:Inter,sans-serif;color:#fff;
 background:radial-gradient(700px 500px at 92% 8%, rgba(57,255,136,.10), transparent 60%),
            linear-gradient(155deg,#16264a 0%,#101b2f 50%,#0a1322 100%);}
.wrap{display:flex;align-items:center;justify-content:space-between;height:100%;padding:0 62px 0 70px}
.left{width:600px}
.brand{display:flex;align-items:center;gap:16px;font-size:34px;font-weight:700;letter-spacing:-.01em}
.brand img{width:84px;height:56px;object-fit:contain}
.kicker{margin-top:30px;font-size:24px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#39ff88}
h1{margin-top:8px;font-size:68px;line-height:1.02;font-weight:800;letter-spacing:-.025em}
h1 em{font-style:normal;color:#3ee07f}
.sub{margin-top:18px;font-size:27px;line-height:1.35;font-weight:500;color:#c3cde0}
.pill{display:inline-block;margin-top:30px;background:#3ee07f;color:#0b1f13;font-weight:800;font-size:26px;padding:17px 30px;border-radius:40px}
.right{position:relative}
.board{width:448px;height:448px;display:grid;grid-template-columns:repeat(8,56px);grid-template-rows:repeat(8,56px);border-radius:16px;overflow:hidden;
 box-shadow:0 0 0 8px #1f2c45,0 30px 60px rgba(0,0,0,.45)}
.sq{position:relative}
.mark{position:absolute;inset:0;box-shadow:inset 0 0 0 5px #ff3b4e;}
.badge{position:absolute;font-weight:800;border-radius:22px;padding:14px 22px;font-size:30px;box-shadow:0 14px 30px rgba(0,0,0,.4)}
.orange{background:#ff9f43;color:#2a1400}
.gold{background:#fbbf24;color:#2a1c00}
.green{background:#3ee07f;color:#0b1f13}
.dark{background:#16233b;color:#fff;border:2px solid rgba(255,255,255,.15)}
.cycles{position:absolute;right:-34px;bottom:-26px;display:flex;flex-direction:column;gap:10px}
.cycle{background:#16233b;border:2px solid rgba(255,255,255,.14);border-radius:16px;padding:10px 18px;font-size:24px;font-weight:700;display:flex;gap:18px;box-shadow:0 14px 30px rgba(0,0,0,.4)}
.cycle b{color:#3ee07f}
"""

MATE_FEN = 'r5rk/5p1p/5R2/4B3/8/8/7P/7K w - - 0 1'
WOOD_FEN = '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1'
BLIND_FEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1'
SURV_FEN = '2kr3r/ppp2ppp/2n5/2b1q3/4P3/2N2Q2/PPP2PPP/R1B2RK1 w - - 0 1'
DAILY_FEN = 'r1b2rk1/pp3ppp/2n5/3q4/3P4/2PB1N2/P4PPP/R2Q1RK1 w - - 0 1'
MATE2_FEN = '3K2kr/5RPN/8/8/8/8/8/3Q4 w - - 0 1'
COORD_FEN = '8/8/8/8/8/8/8/8 w - - 0 1'

CARDS = {
    'woodpecker': dict(kicker='Woodpecker Method', title='Same puzzles.<br><em>Faster each cycle.</em>',
        sub='Solve one set again and again until the patterns are automatic.', board=board(WOOD_FEN, last=('d1', 'd8')),
        extra='<div class="cycles"><div class="cycle">Cycle 1 <span>00:40</span></div><div class="cycle">Cycle 2 <b>00:26</b></div><div class="cycle">Cycle 3 <b>00:17</b></div></div>'),
    'streak': dict(kicker='Puzzle Streak', title='How far<br><em>can you go?</em>',
        sub='Puzzles get harder one by one. One wrong move ends the run.', board=board(MATE_FEN, last=('f6', 'h6')),
        extra='<div class="badge orange" style="right:-28px;top:-26px">STREAK 12</div>'),
    'survival': dict(kicker='Puzzle Survival', title='Three lives.<br><em>No clock.</em>',
        sub='Every wrong move costs a life. Solve as many as you can.', board=board(SURV_FEN),
        extra='<div class="badge dark" style="right:-28px;top:-26px;color:#ff5c6c">&#9829; &#9829; &#9825;</div>'),
    'blindfold': dict(kicker='Blindfold Training', title='See the board<br><em>in your head.</em>',
        sub='Memorize the position, then answer with the pieces gone.', board=board(BLIND_FEN, faded=True),
        extra='<div class="badge dark" style="right:-28px;top:-26px">Where is the queen?</div>'),
    'daily': dict(kicker='Daily Puzzle', title='One new puzzle<br><em>every day.</em>',
        sub='The same puzzle for everybody. Keep your streak going.', board=board(DAILY_FEN, last=('d3', 'h7')),
        extra='<div class="badge green" style="right:-28px;top:-26px">Mate in 2</div><div class="badge orange" style="left:-48px;bottom:-24px;font-size:26px">5 days in a row</div>'),
    'mate': dict(kicker='Mate in 2 - Extreme', title='Two moves.<br><em>One solution.</em>',
        sub='Hard mate in 2 puzzles. The board shows how Black escapes.', board=board(MATE2_FEN),
        extra='<div class="badge green" style="right:-28px;bottom:-26px">White to play</div>'),
    'coordinates': dict(kicker='Coordinates', title='Know every<br><em>square by heart.</em>',
        sub='Click the square you are asked for, as fast as you can.', board=board(COORD_FEN, marks=('e4',)),
        extra='<div class="badge gold" style="right:-28px;top:-26px;font-size:44px">e4</div>'),
}

def page(c: dict) -> str:
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body><div class="wrap">
<div class="left"><div class="brand"><img src="{LOGO}">Chess Tactics Guide</div>
<div class="kicker">{c['kicker']}</div><h1>{c['title']}</h1><div class="sub">{c['sub']}</div>
<div class="pill">Free &middot; chesstacticsguide.com</div></div>
<div class="right">{c['board']}{c['extra']}</div></div></body></html>"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1200, 'height': 630})
        for name, c in CARDS.items():
            await pg.set_content(page(c)); await pg.wait_for_timeout(150)
            png = OUT / f'{name}.png'
            await pg.screenshot(path=str(png))
            Image.open(png).convert('RGB').save(OUT / f'{name}.jpg', quality=86, optimize=True, progressive=True)
            png.unlink()
            print(name)
        await b.close()

asyncio.run(main())
