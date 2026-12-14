import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "src" / "data"
ASSETS_DIR = ROOT / "assets-src"
WEB_DIR = ASSETS_DIR / "web"
HOME_IMG_DIR = ROOT / "public" / "images" / "home"
CATEGORIES_IMG_DIR = ROOT / "public" / "images" / "categories"
COMPARE_IMG_DIR = ROOT / "public" / "images" / "compare"
PRODUCTS_IMG_DIR = ROOT / "public" / "images" / "products"

SRC_CACHE = {}
RESIZED_CACHE = {}

# Distinct primary image per product slug (0 repeats across all 36 products)
PRIMARY_BY_SLUG = {
    # 10 Jeans
    "lot-01-straight-jean": "web/jeans-01.jpg",
    "lot-02-slim-jean": "web/jeans-02.jpg",
    "lot-03-relaxed-heavy-jean": "web/jeans-03.jpg",
    "lot-04-wide-summer-jean": "web/jeans-04.jpg",
    "lot-05-barrel-jean": "web/jeans-05.jpg",
    "lot-06-bootcut-jean": "web/jeans-06.jpg",
    "lot-07-skinny-jean": "web/jeans-07.jpg",
    "lot-08-winter-lined-jean": "web/jeans-08.jpg",
    "lot-09-summer-straight-jean": "web/jeans-09.jpg",
    "lot-10-relaxed-pleated-jean": "web/jeans-10.jpg",

    # 6 Jackets & Coats
    "type-ii-trucker-jacket": "web/jacket-01.jpg",
    "shearling-collar-chore-coat": "web/jacket-02.jpg",
    "quilted-denim-parka": "web/jacket-03.jpg",
    "cropped-summer-overshirt": "web/jacket-04.jpg",
    "chore-coat-denim": "web/jacket-05.jpg",
    "blanket-lined-trucker": "web/jacket-06.jpg",

    # 4 Shirts
    "chambray-work-shirt": "web/shirt-01.jpg",
    "short-sleeve-camp-shirt": "web/shirt-02.jpg",
    "western-snap-shirt": "web/shirt-03.jpg",
    "heavy-overshirt": "web/shirt-04.jpg",

    # 3 Shorts
    "mid-rise-cutoff-short": "web/shorts-01.jpg",
    "carpenter-denim-short": "web/shorts-02.jpg",
    "pleated-bermuda-short": "web/shorts-03.jpg",

    # 3 Skirts
    "column-midi-skirt": "web/skirt-01.jpg",
    "a-line-mini-skirt": "web/skirt-02.jpg",
    "wrap-denim-skirt": "web/skirt-03.jpg",

    # 3 Dresses & Overalls
    "utility-bib-overall": "web/overalls-01.jpg",
    "sleeveless-shift-dress": "web/overalls-02.jpg",
    "long-sleeve-boiler-suit": "web/overalls-03.jpg",

    # 3 Bags
    "selvedge-carryall-tote": "web/bag-01.jpg",
    "crossbody-messenger-bag": "web/bag-02.jpg",
    "weekender-duffel-bag": "web/bag-03.jpg",

    # 2 Hats & Scarves
    "six-panel-denim-cap": "web/cap-01.jpg",
    "indigo-wool-blend-scarf": "web/scarf-01.jpg",

    # 2 Belts & Small Goods
    "bridle-leather-jean-belt": "web/belt-01.jpg",
    "selvedge-card-wallet": "web/wallet-01.jpg",
}

POOL_BY_CATEGORY = {
    "Jeans": [f"web/jeans-{i:02d}.jpg" for i in range(1, 11)] + ["web/jeans-11-back.jpg", "web/jeans-12-rack.jpg", "web/jeans-13-cable.jpg", "web/jeans-14-multi.jpg"],
    "Jackets & Coats": [f"web/jacket-{i:02d}.jpg" for i in range(1, 9)],
    "Shirts": [f"web/shirt-{i:02d}.jpg" for i in range(1, 7)],
    "Shorts": [f"web/shorts-{i:02d}.jpg" for i in range(1, 5)],
    "Skirts": [f"web/skirt-{i:02d}.jpg" for i in range(1, 5)],
    "Dresses & Overalls": [f"web/overalls-{i:02d}.jpg" for i in range(1, 5)],
    "Bags": [f"web/bag-{i:02d}.jpg" for i in range(1, 5)],
}

CATEGORY_TILE_SOURCES = {
    "summer": ("web/jeans-04.jpg", 0.5, 0.35),
    "winter": ("web/jacket-03.jpg", 0.5, 0.30),
    "jeans": ("web/jeans-01.jpg", 0.5, 0.35),
    "jackets-coats": ("web/jacket-01.jpg", 0.5, 0.32),
    "shirts": ("web/shirt-01.jpg", 0.5, 0.30),
    "shorts": ("web/shorts-02.jpg", 0.5, 0.40),
    "skirts": ("web/skirt-01.jpg", 0.5, 0.35),
    "dresses-overalls": ("web/overalls-01.jpg", 0.5, 0.35),
    "bags": ("web/bag-01.jpg", 0.5, 0.45),
    "hats-scarves": ("web/cap-01.jpg", 0.5, 0.45),
    "belts-small-goods": ("web/belt-01.jpg", 0.5, 0.50),
}

COMPARE_PAIR_SOURCES = {
    "raw-jeans": ("web/jeans-01.jpg", 0.5, 0.38),
    "jacket": ("web/jacket-01.jpg", 0.5, 0.32),
    "shorts": ("web/shorts-02.jpg", 0.5, 0.42),
}


def load_src(rel_path: str) -> Image.Image:
    if rel_path not in SRC_CACHE:
        SRC_CACHE[rel_path] = Image.open(ASSETS_DIR / rel_path).convert("RGB")
    return SRC_CACHE[rel_path]


def fit_cover(img: Image.Image, target_w: int, target_h: int, fx: float = 0.5, fy: float = 0.35) -> Image.Image:
    sw, sh = img.size
    target_ratio = target_w / target_h
    src_ratio = sw / sh
    if src_ratio > target_ratio:
        new_w = int(sh * target_ratio)
        left = int((sw - new_w) * fx)
        left = max(0, min(sw - new_w, left))
        crop = img.crop((left, 0, left + new_w, sh))
    else:
        new_h = int(sw / target_ratio)
        top = int((sh - new_h) * fy)
        top = max(0, min(sh - new_h, top))
        crop = img.crop((0, top, sw, top + new_h))
    return crop.resize((target_w, target_h), Image.Resampling.LANCZOS)


def pick_source_for_product(product, view: str, color_idx: int) -> tuple[str, float, float]:
    slug = product["slug"]
    cat = product["category"]
    primary = PRIMARY_BY_SLUG[slug]

    if view == "fabric":
        return ("denim-fabric.jpg", 0.5, 0.5)
    if view == "detail":
        if cat == "Bags":
            return ("web/bag-04.jpg", 0.5, 0.5)
        if slug == "six-panel-denim-cap":
            return ("web/cap-02.jpg", 0.5, 0.45)
        if slug == "indigo-wool-blend-scarf":
            return ("web/scarf-02.jpg", 0.5, 0.5)
        if slug == "bridle-leather-jean-belt":
            return ("web/belt-02.jpg", 0.5, 0.5)
        if slug == "selvedge-card-wallet":
            return ("web/wallet-02.jpg", 0.5, 0.5)
        return ("denim-detail.jpg", 0.5, 0.5)

    # Front / Back image selection
    if slug == "six-panel-denim-cap":
        src = "web/cap-01.jpg" if (color_idx % 2 == 0 and view == "front") else "web/cap-02.jpg"
        return (src, 0.5, 0.45)
    if slug == "indigo-wool-blend-scarf":
        src = "web/scarf-01.jpg" if (color_idx % 2 == 0 and view == "front") else "web/scarf-02.jpg"
        return (src, 0.5, 0.45)
    if slug == "bridle-leather-jean-belt":
        src = "web/belt-01.jpg" if (color_idx % 2 == 0 and view == "front") else "web/belt-02.jpg"
        return (src, 0.5, 0.5)
    if slug == "selvedge-card-wallet":
        src = "web/wallet-01.jpg" if (color_idx % 2 == 0 and view == "front") else "web/wallet-02.jpg"
        return (src, 0.5, 0.5)

    pool = POOL_BY_CATEGORY.get(cat, [primary])
    if color_idx == 0 and view == "front":
        return (primary, 0.5, 0.35)

    if view == "back":
        if cat == "Jeans" and color_idx == 0:
            return ("web/jeans-11-back.jpg", 0.5, 0.35)
        base_idx = pool.index(primary) if primary in pool else 0
        alt = pool[(base_idx + color_idx + 1) % len(pool)]
        return (alt, 0.5, 0.35)

    base_idx = pool.index(primary) if primary in pool else 0
    alt = pool[(base_idx + color_idx) % len(pool)]
    return (alt, 0.5, 0.35)


def get_plate(src_name: str, w: int, h: int, fx: float, fy: float) -> Image.Image:
    key = (src_name, w, h, fx, fy)
    if key not in RESIZED_CACHE:
        RESIZED_CACHE[key] = fit_cover(load_src(src_name), w, h, fx, fy)
    return RESIZED_CACHE[key]


def render_home_assets():
    HOME_IMG_DIR.mkdir(parents=True, exist_ok=True)
    hero = load_src("web/hero-models.jpg")
    fit_cover(hero, 1920, 1080, 0.55, 0.15).save(HOME_IMG_DIR / "hero-1920.webp", "WEBP", quality=88)
    fit_cover(hero, 1200, 720, 0.55, 0.15).save(HOME_IMG_DIR / "hero-1200.webp", "WEBP", quality=86)
    fit_cover(hero, 768, 680, 0.72, 0.12).save(HOME_IMG_DIR / "hero-768.webp", "WEBP", quality=86)
    fit_cover(hero, 1200, 720, 0.55, 0.15).save(HOME_IMG_DIR / "hero.jpg", "JPEG", quality=88)


def render_category_tiles():
    CATEGORIES_IMG_DIR.mkdir(parents=True, exist_ok=True)
    for slug, (src_name, fx, fy) in CATEGORY_TILE_SOURCES.items():
        img = fit_cover(load_src(src_name), 240, 240, fx, fy)
        img.save(CATEGORIES_IMG_DIR / f"{slug}-240.webp", "WEBP", quality=84)
        img.save(CATEGORIES_IMG_DIR / f"{slug}.jpg", "JPEG", quality=86)


def make_new_vs_aged(base: Image.Image) -> tuple[Image.Image, Image.Image]:
    # New state: deeper raw dye, crisp contrast
    new_img = ImageEnhance.Color(base).enhance(1.12)
    new_img = ImageEnhance.Brightness(new_img).enhance(0.84)
    new_img = ImageEnhance.Contrast(new_img).enhance(1.08)

    # Aged state: 12-month sun & wash patina + soft center wear fade (same exact pixel framing)
    aged_img = ImageEnhance.Color(base).enhance(0.62)
    aged_img = ImageEnhance.Brightness(aged_img).enhance(1.22)
    aged_img = ImageEnhance.Contrast(aged_img).enhance(0.88)

    w, h = aged_img.size
    mask = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((int(w * 0.20), int(h * 0.16), int(w * 0.80), int(h * 0.88)), fill=52)
    mask = mask.filter(ImageFilter.GaussianBlur(radius=int(min(w, h) * 0.14)))
    stone_tint = Image.new("RGB", (w, h), (226, 232, 238))
    aged_img = Image.composite(stone_tint, aged_img, mask)
    return new_img, aged_img


def render_compare_pairs():
    COMPARE_IMG_DIR.mkdir(parents=True, exist_ok=True)
    for pair_id, (src_name, fx, fy) in COMPARE_PAIR_SOURCES.items():
        src_img = load_src(src_name)
        desk_base = fit_cover(src_img, 1280, 800, fx, fy)
        desk_new, desk_aged = make_new_vs_aged(desk_base)
        desk_new.save(COMPARE_IMG_DIR / f"{pair_id}-new-desktop.webp", "WEBP", quality=86)
        desk_new.save(COMPARE_IMG_DIR / f"{pair_id}-new-desktop.jpg", "JPEG", quality=87)
        desk_aged.save(COMPARE_IMG_DIR / f"{pair_id}-aged-desktop.webp", "WEBP", quality=86)
        desk_aged.save(COMPARE_IMG_DIR / f"{pair_id}-aged-desktop.jpg", "JPEG", quality=87)

        mob_base = fit_cover(src_img, 800, 1000, fx, fy)
        mob_new, mob_aged = make_new_vs_aged(mob_base)
        mob_new.save(COMPARE_IMG_DIR / f"{pair_id}-new-mobile.webp", "WEBP", quality=85)
        mob_new.save(COMPARE_IMG_DIR / f"{pair_id}-new-mobile.jpg", "JPEG", quality=86)
        mob_aged.save(COMPARE_IMG_DIR / f"{pair_id}-aged-mobile.webp", "WEBP", quality=85)
        mob_aged.save(COMPARE_IMG_DIR / f"{pair_id}-aged-mobile.jpg", "JPEG", quality=86)


def render_product_plate(product, color, color_idx, view_obj, idx):
    src_name, fx, fy = pick_source_for_product(product, view_obj["view"], color_idx)
    img_800 = get_plate(src_name, 800, 1000, fx, fy)
    img_400 = img_800.resize((400, 500), Image.Resampling.LANCZOS)

    out_dir = PRODUCTS_IMG_DIR / product["slug"]
    out_dir.mkdir(parents=True, exist_ok=True)
    stem = f"{color['slug']}-{idx}"

    img_800.save(out_dir / f"{stem}-800.webp", "WEBP", quality=85)
    img_400.save(out_dir / f"{stem}-400.webp", "WEBP", quality=83)
    img_800.save(out_dir / f"{stem}.jpg", "JPEG", quality=88)


def main():
    products = json.loads((DATA_DIR / "products.json").read_text(encoding="utf-8"))

    render_home_assets()
    render_category_tiles()
    render_compare_pairs()

    p_count = 0
    for product in products:
        for color_idx, color in enumerate(product["colors"]):
            for idx, view_obj in enumerate(color["images"], start=1):
                render_product_plate(product, color, color_idx, view_obj, idx)
                p_count += 1

    print(f"Generated home banners, 11 category tiles, 3 before/after compare pairs, and {p_count} product photo sets.")


if __name__ == "__main__":
    main()
