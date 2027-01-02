"""Draws the pictures the Google Play listing asks for.

Run from the repo root after changing Logi or the screens in docs/assets:

    python3 -m pip install -r tools/icons/requirements.txt
    python3 tools/icons/make_store_images.py

It writes, under docs/store:
- icon.png: 512 x 512, full square (Play rounds the corners itself);
- banner.png: 1024 x 500;
- screen-*.png: 1080 x 1920 phone pictures. The app's own screenshots are
  taller than the 2:1 Play accepts, so each one sits under a short title.
"""

import os

from PIL import Image, ImageDraw, ImageFont

from make_icons import TINT, logi_at, render, svg

ASSETS = os.path.join("docs", "assets")
FONTS = os.path.join("src", "assets", "fonts")
OUT = os.path.join("docs", "store")
INK = "#081340"
MUTED = "#3D4870"
BORDER = "#C9DFCC"

SCREENS = [
    ("lesson-path.webp", "Lições curtas,\numa de cada vez"),
    ("lesson-explanation.webp", "Primeiro, uma\nexplicação"),
    ("lesson-wrong-answer.webp", "Um erro tem\nexplicação"),
    ("lesson-order-lines.webp", "Exercícios\nsó com toques"),
    ("conversation.jpg", "Um tutor com IA\npara suas dúvidas"),
]


def font(weight, size):
    return ImageFont.truetype(os.path.join(FONTS, f"Nunito-{weight}.ttf"), size)


def save(image, name):
    path = os.path.join(OUT, name)
    image.convert("RGB").save(path, "PNG", optimize=True)
    print(path)


def logi(height):
    """Logi alone, `height` pixels tall, on a transparent square."""
    return render(svg(108, logi_at(108, 104, 54, 54)), height)


def icon():
    image = Image.new("RGBA", (512, 512), TINT)
    face = logi(368)
    image.alpha_composite(face, (72, 66))
    save(image, "icon.png")


def banner():
    image = Image.new("RGBA", (1024, 500), TINT)
    image.alpha_composite(logi(330), (90, 85))
    draw = ImageDraw.Draw(image)
    draw.text((472, 158), "CodeXLogi", font=font("Black", 98), fill=INK)
    draw.multiline_text((476, 296), "Aprenda a programar\nno seu ritmo",
                        font=font("SemiBold", 42), fill=MUTED, spacing=6)
    save(image, "banner.png")


def screen(number, source, title):
    image = Image.new("RGBA", (1080, 1920), TINT)
    draw = ImageDraw.Draw(image)
    draw.multiline_text((540, 190), title, font=font("ExtraBold", 76), fill=INK,
                        anchor="mm", align="center", spacing=4)
    shot = Image.open(os.path.join(ASSETS, source)).convert("RGBA")
    height = 1480
    width = round(shot.width * height / shot.height)
    shot = shot.resize((width, height), Image.LANCZOS)
    left, top = (1080 - width) // 2, 370
    # Drawn at 4x and reduced, so the rounded corners are smooth.
    mask = Image.new("L", (width * 4, height * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, width * 4 - 1, height * 4 - 1), 44 * 4, fill=255)
    draw.rounded_rectangle((left - 4, top - 4, left + width + 3, top + height + 3),
                           48, fill=BORDER)
    image.paste(shot, (left, top), mask.resize((width, height), Image.LANCZOS))
    save(image, f"screen-{number}.png")


def main():
    os.makedirs(OUT, exist_ok=True)
    icon()
    banner()
    for number, (source, title) in enumerate(SCREENS, 1):
        screen(number, source, title)


if __name__ == "__main__":
    main()
