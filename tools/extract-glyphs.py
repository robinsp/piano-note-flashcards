"""Extract the few Bravura glyph outlines the app draws, as JSON on stdout.

Only needed to regenerate js/glyphs.js; the app itself has no dependency on this.

    uv run --with fonttools python tools/extract-glyphs.py Bravura.otf Bravura.json

Bravura.otf and Bravura.json (font metadata) come from
https://github.com/steinbergmedia/bravura/tree/master/redist
"""
import sys, json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
font = TTFont(sys.argv[1]); meta = json.load(open(sys.argv[2]))
gs = font.getGlyphSet(); cmap = font.getBestCmap()
want = {"gClef":0xE050,"fClef":0xE062,"flat":0xE260,"natural":0xE261,"sharp":0xE262,"noteheadBlack":0xE0A4,"brace":0xE000}
out = {}
for name, cp in want.items():
    g = gs[cmap[cp]]
    pen = SVGPathPen(gs, ntos=lambda v: str(int(round(v)))); g.draw(pen)
    bp = BoundsPen(gs); g.draw(bp)
    out[name] = {"d": pen.getCommands(), "bbox": bp.bounds, "adv": g.width}
print(json.dumps({"upm": font["head"].unitsPerEm, "version": meta.get("fontVersion"), "glyphs": out,
  "anchors": meta["glyphsWithAnchors"]["noteheadBlack"], "eng": meta["engravingDefaults"]}, indent=1))
