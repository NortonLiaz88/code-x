"""Draws CodeX's Android launcher icons and start-up image from Logi.

Logi's shapes are the same as src/components/Logi (viewBox 0 0 120 120).
Run from the repo root after changing them:

    python3 -m pip install -r tools/icons/requirements.txt
    python3 tools/icons/make_icons.py

It writes, under android/app/src/main/res:
- mipmap-*/ic_launcher_foreground.webp: the adaptive icon's front layer,
  Logi inside the 66 dp safe circle of the 108 dp layer, so every launcher
  mask keeps the whole face;
- mipmap-*/ic_launcher.webp and ic_launcher_round.webp: the full icons
  for Android 7 to 7.1, which have no adaptive icons;
- drawable-*/splash_logi.png: Logi for the start-up window, before
  Android 12 and behind the system start-up screen after it.
The background colour and the monochrome layer are XML in the res folder.
"""

import io
import os

import cairosvg
from PIL import Image

RES = os.path.join("android", "app", "src", "main", "res")
TINT = "#E8F5E9"
DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}

# Logi, calm face, with the soft radial shading of the app's component.
LOGI = """
<defs>
  <radialGradient id="plush" cx="38%" cy="30%" r="75%">
    <stop offset="0" stop-color="#EAF6EC"/>
    <stop offset="1" stop-color="#A8D7B1"/>
  </radialGradient>
</defs>
<path d="M60 8v8" stroke="#5FA86B" stroke-width="3" stroke-linecap="round"/>
<circle cx="60" cy="7" r="5" fill="#5FA86B"/>
<path d="M60 16c26 0 42 19 42 45v24c0 12-9 21-21 21H39c-12 0-21-9-21-21V61c0-26 16-45 42-45Z"
      fill="url(#plush)" stroke="#8CCB98" stroke-width="1.5"/>
<rect x="30" y="44" width="60" height="44" rx="20" fill="#F8FCF8"/>
<circle cx="49" cy="64" r="5" fill="#081340"/>
<circle cx="71" cy="64" r="5" fill="#081340"/>
<path d="M55 75q5 4 10 0" stroke="#081340" stroke-width="2.5" fill="none" stroke-linecap="round"/>
"""

# Logi spans x 18..102 and y 2..106 of its 120 box: its middle is (60, 54).


def logi_at(size, height, cx, cy):
    """Logi scaled so it is `height` units tall, centred on (cx, cy)."""
    scale = height / 104
    tx = cx - 60 * scale
    ty = cy - 54 * scale
    return f'<g transform="translate({tx} {ty}) scale({scale})">{LOGI}</g>'


def svg(size, body, background=None, shape="square"):
    bg = ""
    if background and shape == "circle":
        bg = f'<circle cx="{size/2}" cy="{size/2}" r="{size/2}" fill="{background}"/>'
    elif background:
        r = size * 0.18
        bg = f'<rect width="{size}" height="{size}" rx="{r}" fill="{background}"/>'
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" '
        f'viewBox="0 0 {size} {size}">{bg}{body}</svg>'
    )


def render(markup, px):
    png = cairosvg.svg2png(bytestring=markup.encode(), output_width=px, output_height=px)
    return Image.open(io.BytesIO(png)).convert("RGBA")


def save(image, folder, name):
    path = os.path.join(RES, folder)
    os.makedirs(path, exist_ok=True)
    target = os.path.join(path, name)
    if name.endswith(".webp"):
        image.save(target, "WEBP", lossless=True)
    else:
        image.save(target, "PNG", optimize=True)
    return target


def main():
    written = []
    for density, factor in DENSITIES.items():
        # Adaptive front layer: 108 dp, Logi 54 dp tall, so even its corners
        # stay inside the 66 dp circle every launcher mask keeps.
        foreground = svg(108, logi_at(108, 54, 54, 54))
        written.append(save(render(foreground, round(108 * factor)),
                            f"mipmap-{density}", "ic_launcher_foreground.webp"))
        # Legacy 48 dp icons: tint shape with Logi filling most of it.
        square = svg(48, logi_at(48, 34, 24, 24.5), TINT, "square")
        round_ = svg(48, logi_at(48, 32, 24, 24.5), TINT, "circle")
        written.append(save(render(square, round(48 * factor)),
                            f"mipmap-{density}", "ic_launcher.webp"))
        written.append(save(render(round_, round(48 * factor)),
                            f"mipmap-{density}", "ic_launcher_round.webp"))
        # Start-up image: Logi 144 dp tall, the size Android 12+ draws the
        # icon's front layer on its start-up screen (288 dp for the 108 dp
        # layer), so Logi does not jump when that screen hands over.
        splash = svg(160, logi_at(160, 144, 80, 80))
        written.append(save(render(splash, round(160 * factor)),
                            f"drawable-{density}", "splash_logi.png"))
    for path in written:
        print(path)


if __name__ == "__main__":
    main()
