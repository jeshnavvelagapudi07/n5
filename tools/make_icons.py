"""Draws the Nihongo Michi logo (app/icon.svg, app/icon-maskable.svg): the 道 ("michi", the way) seal over a
three-station line, like the site's route map. The glyph outline is from IPAGothic (IPA Font License v1.0),
stored in tools/michi-glyph.path, so the icon needs no font. PNGs: node tools/make-icon-png.mjs.
"""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GLYPH = open(os.path.join(ROOT, "tools", "michi-glyph.path")).read()
SHU, DEEP = "#c2401f", "#8f2c13"

def art(scale=1.0):
    s = 280 / 1842
    g = (f'<g transform="translate(256 250) scale({scale}) translate(-256 -250)">'
         f'<g transform="translate(256 222) scale({s:.5f} {-s:.5f}) translate(-1038.5 -779)">'
         f'<path d="{GLYPH}" fill="#fff" stroke="#fff" stroke-width="46" stroke-linejoin="round"/></g>'
         '<path d="M118 404H394" stroke="#fff" stroke-width="16" stroke-linecap="round"/>'
         + "".join(f'<circle cx="{x}" cy="404" r="17" fill="{SHU}" stroke="#fff" stroke-width="11"/>' for x in (150, 256, 362))
         + '</g>')
    return g

def svg(maskable=False):
    bg = (f'<rect width="512" height="512" fill="{SHU}"/>' if maskable else
          f'<rect width="512" height="512" rx="112" fill="{SHU}"/>'
          f'<rect x="30" y="30" width="452" height="452" rx="86" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="10"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{bg}{art(0.78 if maskable else 1.0)}</svg>\n'

open(os.path.join(ROOT, "app", "icon.svg"), "w").write(svg())
open(os.path.join(ROOT, "app", "icon-maskable.svg"), "w").write(svg(True))
print("wrote app/icon.svg, app/icon-maskable.svg")
