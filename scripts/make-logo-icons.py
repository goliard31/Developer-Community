"""生成头部特写版 logo（小尺寸下更易辨认）。

页头只有 30px，整幅水彩狐狸缩到 30px 会糊成一团；
这里裁出狐狸头部，做成 256 的方形小图标给导航、页脚与 favicon 用。
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public" / "media" / "logo-huli.png"


def square(img: Image.Image, size: int, bg: str = "white") -> Image.Image:
    rgb = img.convert("RGB")
    side = max(rgb.size)
    canvas = Image.new("RGB", (side, side), bg)
    canvas.paste(rgb, ((side - rgb.width) // 2, (side - rgb.height) // 2))
    return canvas.resize((size, size), Image.LANCZOS)


def main() -> None:
    img = Image.open(SRC).convert("RGB")
    w, h = img.size
    # 头部区域（按 783×767 原图目测）：耳朵顶到颈部，含鼻尖
    box = (int(w * 0.255), int(h * 0.025), int(w * 0.625), int(h * 0.40))
    head = img.crop(box)
    square(head, 256).save(ROOT / "public" / "media" / "logo-head.png", optimize=True)
    square(head, 256).save(ROOT / "app" / "icon.png", optimize=True)
    square(head, 180).save(ROOT / "app" / "apple-icon.png", optimize=True)
    print("wrote logo-head.png (256), app/icon.png (256), app/apple-icon.png (180)")


if __name__ == "__main__":
    main()
