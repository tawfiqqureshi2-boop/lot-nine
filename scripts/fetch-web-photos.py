from pathlib import Path
import io
import urllib.request
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT / "assets-src" / "web"

PHOTOS = {
    # Hero widescreen contrasting editorial / light-backdrop shots (4)
    "hero-1": "https://images.unsplash.com/photo-1529391409740-59f2cea08bc6?auto=format&fit=crop&w=1800&q=85",
    "hero-2": "https://images.unsplash.com/photo-1543076447-215ad9ba6923?auto=format&fit=crop&w=1800&q=85",
    "hero-3": "https://images.unsplash.com/photo-1634564235572-cd6f37694266?auto=format&fit=crop&w=1800&q=85",
    "hero-4": "https://images.unsplash.com/photo-1560243563-062bfc001d68?auto=format&fit=crop&w=1800&q=85",

    # 14 Jeans
    "jeans-01": "https://images.unsplash.com/photo-1602293589930-45aad59ba3ab?auto=format&fit=crop&w=1200&q=85",
    "jeans-02": "https://images.unsplash.com/photo-1714143164072-7646ef5cb24d?auto=format&fit=crop&w=1200&q=85",
    "jeans-03": "https://images.unsplash.com/photo-1714143136372-ddaf8b606da7?auto=format&fit=crop&w=1200&q=85",
    "jeans-04": "https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&w=1200&q=85",
    "jeans-05": "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=1200&q=85",
    "jeans-06": "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=1200&q=85",
    "jeans-07": "https://images.unsplash.com/photo-1718252540617-6ecda2b56b57?auto=format&fit=crop&w=1200&q=85",
    "jeans-08": "https://images.unsplash.com/photo-1637069585336-827b298fe84a?auto=format&fit=crop&w=1200&q=85",
    "jeans-09": "https://images.unsplash.com/photo-1475178626620-a4d074967452?auto=format&fit=crop&w=1200&q=85",
    "jeans-10": "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=1200&q=85",
    "jeans-11-back": "https://images.unsplash.com/photo-1714143136367-7bb68f3f0669?auto=format&fit=crop&w=1200&q=85",
    "jeans-12-rack": "https://images.unsplash.com/photo-1560243563-062bfc001d68?auto=format&fit=crop&w=1200&q=85",
    "jeans-13-cable": "https://images.unsplash.com/photo-1529391409740-59f2cea08bc6?auto=format&fit=crop&w=1200&q=85",
    "jeans-14-multi": "https://images.unsplash.com/photo-1634564235572-cd6f37694266?auto=format&fit=crop&w=1200&q=85",

    # 8 Jackets & Coats
    "jacket-01": "https://images.unsplash.com/photo-1772985451338-6bbc32aeedf1?auto=format&fit=crop&w=1200&q=85",
    "jacket-02": "https://images.unsplash.com/photo-1543076447-215ad9ba6923?auto=format&fit=crop&w=1200&q=85",
    "jacket-03": "https://images.unsplash.com/photo-1601036572102-f8cd483c9518?auto=format&fit=crop&w=1200&q=85",
    "jacket-04": "https://images.unsplash.com/photo-1615943168243-5b2503679e47?auto=format&fit=crop&w=1200&q=85",
    "jacket-05": "https://images.unsplash.com/photo-1611312449408-fcece27cdbb7?auto=format&fit=crop&w=1200&q=85",
    "jacket-06": "https://images.unsplash.com/photo-1555583743-991174c11425?auto=format&fit=crop&w=1200&q=85",
    "jacket-07": "https://images.unsplash.com/photo-1709672262857-e7e6da8d1734?auto=format&fit=crop&w=1200&q=85",
    "jacket-08": "https://images.unsplash.com/photo-1580644228275-2b826dbec5bf?auto=format&fit=crop&w=1200&q=85",

    # 6 Shirts
    "shirt-01": "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1200&q=85",
    "shirt-02": "https://images.unsplash.com/photo-1613752978317-afcfd1bba65a?auto=format&fit=crop&w=1200&q=85",
    "shirt-03": "https://images.unsplash.com/photo-1792793534587-aab009facb8c?auto=format&fit=crop&w=1200&q=85",
    "shirt-04": "https://images.unsplash.com/photo-1791579521921-4996d9483c3b?auto=format&fit=crop&w=1200&q=85",
    "shirt-05": "https://images.unsplash.com/photo-1771766691105-455a273c6ca6?auto=format&fit=crop&w=1200&q=85",
    "shirt-06": "https://images.unsplash.com/photo-1761426857312-7931f596e6f3?auto=format&fit=crop&w=1200&q=85",

    # 4 Shorts
    "shorts-01": "https://images.unsplash.com/photo-1591195853828-11db59a44f6b?auto=format&fit=crop&w=1200&q=85",
    "shorts-02": "https://images.unsplash.com/photo-1789110520350-db58d2271c63?auto=format&fit=crop&w=1200&q=85",
    "shorts-03": "https://images.unsplash.com/photo-1789110519362-89db815e94e4?auto=format&fit=crop&w=1200&q=85",
    "shorts-04": "https://images.unsplash.com/photo-1789110854251-c4761785fd23?auto=format&fit=crop&w=1200&q=85",

    # 4 Skirts
    "skirt-01": "https://images.unsplash.com/photo-1789111161084-62ead1367853?auto=format&fit=crop&w=1200&q=85",
    "skirt-02": "https://images.unsplash.com/photo-1743356914615-66062f1850e6?auto=format&fit=crop&w=1200&q=85",
    "skirt-03": "https://images.unsplash.com/photo-1789111161052-fa79455e89e9?auto=format&fit=crop&w=1200&q=85",
    "skirt-04": "https://images.unsplash.com/photo-1789110519765-58b53b0b05d7?auto=format&fit=crop&w=1200&q=85",

    # 4 Overalls & Dresses
    "overalls-01": "https://images.unsplash.com/photo-1578232034073-0574e94efbf9?auto=format&fit=crop&w=1200&q=85",
    "overalls-02": "https://images.unsplash.com/photo-1792598466271-9463d1654c93?auto=format&fit=crop&w=1200&q=85",
    "overalls-03": "https://images.unsplash.com/photo-1565127453543-ad97bbbba30d?auto=format&fit=crop&w=1200&q=85",
    "overalls-04": "https://images.unsplash.com/photo-1782592273598-90436a641d14?auto=format&fit=crop&w=1200&q=85",

    # 4 Bags
    "bag-01": "https://images.unsplash.com/photo-1548863227-3af567fc3b27?auto=format&fit=crop&w=1200&q=85",
    "bag-02": "https://images.unsplash.com/photo-1574365569389-a10d488ca3fb?auto=format&fit=crop&w=1200&q=85",
    "bag-03": "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1200&q=85",
    "bag-04": "https://images.unsplash.com/photo-1630381260512-e3fe55c11973?auto=format&fit=crop&w=1200&q=85",

    # 2 Caps & 2 Scarves
    "cap-01": "https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=1200&q=85",
    "cap-02": "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=1200&q=85",
    "scarf-01": "https://images.unsplash.com/photo-1789845137167-5a6fed517e65?auto=format&fit=crop&w=1200&q=85",
    "scarf-02": "https://images.unsplash.com/photo-1791323452585-57e50cb49da8?auto=format&fit=crop&w=1200&q=85",

    # 2 Belts & 2 Wallets
    "belt-01": "https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=1200&q=85",
    "belt-02": "https://images.unsplash.com/photo-1586232710888-675866d80ad2?auto=format&fit=crop&w=1200&q=85",
    "wallet-01": "https://images.unsplash.com/photo-1639789972200-4c5dafacb6fd?auto=format&fit=crop&w=1200&q=85",
    "wallet-02": "https://images.unsplash.com/photo-1626151453023-f56216bfc923?auto=format&fit=crop&w=1200&q=85",
}


def main():
    WEB_DIR.mkdir(parents=True, exist_ok=True)
    ok = 0
    failed = []
    for key, url in PHOTOS.items():
        dest = WEB_DIR / f"{key}.jpg"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=15) as resp:
                if resp.status != 200:
                    raise RuntimeError(f"HTTP {resp.status}")
                raw = resp.read()
            img = Image.open(io.BytesIO(raw)).convert("RGB")
            if min(img.size) < 600:
                raise RuntimeError(f"Too small: {img.size}")
            img.save(dest, "JPEG", quality=90)
            ok += 1
        except Exception as exc:
            failed.append((key, str(exc)))
    print(f"Downloaded {ok}/{len(PHOTOS)} photos into {WEB_DIR}")
    if failed:
        for k, err in failed:
            print(f"FAILED {k}: {err}")


if __name__ == "__main__":
    main()
