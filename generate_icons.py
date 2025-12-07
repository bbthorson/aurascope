
from PIL import Image, ImageDraw, ImageFont

def create_icon(size, letter, output_path):
    try:
        font = ImageFont.truetype("DejaVuSans.ttf", int(size * 0.8))
    except IOError:
        font = ImageFont.load_default()

    image = Image.new("RGB", (size, size), "black")
    draw = ImageDraw.Draw(image)

    text_width, text_height = draw.textsize(letter, font=font)
    text_x = (size - text_width) / 2
    text_y = (size - text_height) / 2

    draw.text((text_x, text_y), letter, font=font, fill="white")

    image.save(output_path)

create_icon(192, "A", "public/icon-192x192.png")
create_icon(512, "A", "public/icon-512x512.png")
create_icon(150, "A", "public/icons/mstile-150x150.png")
