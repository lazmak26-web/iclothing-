"""Turns product photos into catalog entries with the background removed.

  pip install "rembg[cpu]" pillow
  python tools/import_products.py            # everything in photos/
  python tools/import_products.py --rail a b # only make the panel cut-outs of existing products

Name each photo:  category_Title_price_Color_gender.jpg
            e.g.  sneakers_Nike Air Force 1_110_White_men.jpg
categories: sneakers, pants, tees, hoodies, jackets, sweatshirts, long-tees
genders:    men, women, unisex, youth
"""
import json, re, shutil, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageOps

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "apps/ecommerce-shop-demo"
PUBLIC = APP / "public/products"
DATA = APP / "src/lib/catalog"
CATEGORIES = {"sneakers", "pants", "tees", "hoodies", "jackets", "sweatshirts", "long-tees"}
GENDERS = {"men", "women", "unisex", "youth"}
SHOE_SIZES = ["38", "39", "40", "41", "42", "43", "44", "45"]
SIZES = ["XS", "S", "M", "L", "XL"]


def load(path):
    return json.loads(path.read_text()) if path.exists() else {}


def save(path, value):
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n")


def trim(image):
    """Cuts the empty margin off, ignoring faint leftovers."""
    box = image.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox()
    if not box:
        raise ValueError("nothing left after removing the background")
    cut = image.crop(box)
    solid = sum(cut.getchannel("A").histogram()[200:]) / (cut.width * cut.height)
    if solid < 0.15 or min(cut.size) < 80:
        raise ValueError("the product wasn't found; use a clearer photo of the whole piece")
    return cut


def light_from_above(cutout):
    """The panel's lamps: warm and bright on the shoulders, falling off towards the hem."""
    ramp = Image.new("RGB", (1, cutout.height))
    for y in range(cutout.height):
        t = y / max(cutout.height - 1, 1)
        level = 1 - 0.24 * t ** 1.3
        ramp.putpixel((0, y), tuple(round(255 * level * c) for c in (1, 0.975, 0.935)))
    lit = ImageChops.multiply(cutout.convert("RGB"), ramp.resize(cutout.size))
    lit.putalpha(cutout.getchannel("A"))
    return lit


def write_rail(handle, cutout, rail):
    cutout = cutout.copy()
    cutout.thumbnail((640, 800), Image.LANCZOS)
    cutout = light_from_above(cutout)
    cutout.save(PUBLIC / handle / "hang.webp", quality=88)
    rail[handle] = {"width": cutout.width, "height": cutout.height}


def import_photo(path, session, rail):
    from rembg import remove

    parts = [part.strip() for part in path.stem.split("_")]
    if len(parts) != 5:
        raise ValueError("the name needs 5 parts: category_Title_price_Color_gender")
    category, title, price, color, gender = parts
    category, gender, title = category.lower(), gender.lower(), title.replace("-", " ")
    if category not in CATEGORIES:
        raise ValueError(f"unknown category '{category}'")
    if gender not in GENDERS:
        raise ValueError(f"unknown gender '{gender}'")
    handle = re.sub(r"[^a-z0-9]+", "-", f"{title} {color} {gender}".lower()).strip("-")

    photo = ImageOps.exif_transpose(Image.open(path)).convert("RGBA")
    photo.thumbnail((2000, 2000), Image.LANCZOS)
    already_cut = photo.getchannel("A").getextrema()[0] < 10
    cutout = trim(photo if already_cut else remove(photo, session=session))

    (PUBLIC / handle).mkdir(parents=True, exist_ok=True)
    write_rail(handle, cutout, rail)
    square = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    fitted = ImageOps.contain(cutout, (920, 920), Image.LANCZOS)
    square.paste(fitted, ((1024 - fitted.width) // 2, (1024 - fitted.height) // 2))
    square.save(PUBLIC / handle / "main.webp", quality=90)

    summary = f"{title} in {color.lower()}."
    return {
        "handle": handle,
        "title": title,
        "brand": "Nike" if re.search(r"\b(nike|jordan)\b", title, re.I) else None,
        "summary": summary,
        "description": [summary],
        "price": float(price),
        "color": color,
        "sizes": SHOE_SIZES if category == "sneakers" else SIZES,
        "gender": gender,
        "category": category,
        "rating": 0,
        "reviewCount": 0,
        "images": [{"src": f"/products/{handle}/main.webp", "alt": f"{title} in {color.lower()}"}],
    }


def main():
    rail = load(DATA / "rail.json")
    if sys.argv[1:2] == ["--rail"]:
        for handle in sys.argv[2:]:
            write_rail(handle, trim(Image.open(PUBLIC / handle / "main.webp").convert("RGBA")), rail)
        save(DATA / "rail.json", rail)
        return

    from rembg import new_session

    photos = sorted(
        p for p in (ROOT / "photos").iterdir()
        if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}
    )
    if not photos:
        sys.exit("No photos found in photos/")
    products = {p["handle"]: p for p in load(DATA / "imported.json") or []}
    session, failed = new_session("isnet-general-use"), 0
    for path in photos:
        try:
            product = import_photo(path, session, rail)
            products[product["handle"]] = {k: v for k, v in product.items() if v is not None}
            print(f"ok    {path.name} -> {product['handle']}")
        except Exception as error:
            failed += 1
            print(f"skip  {path.name}: {error}")
    save(DATA / "imported.json", list(products.values()))
    save(DATA / "rail.json", rail)
    # Next keeps resized copies; a photo imported again under the same name must not show the old one.
    for cache in (".next/cache/images", ".next/dev/cache/images"):
        shutil.rmtree(APP / cache, ignore_errors=True)
    sys.exit(1 if failed else 0)


main()
