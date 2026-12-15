"""Membuat logo dan ikon aplikasi Evedget (logo A versi 2, palet ungu-limau).

Jalankan dari folder evedget:  python alat/buat_ikon.py
Butuh Pillow (pip install pillow).
"""
from pathlib import Path
from PIL import Image, ImageDraw

ASET = Path(__file__).resolve().parent.parent / "aset"
ASET.mkdir(exist_ok=True)

UNGU = "#5B3DF5"
WARNA = {
    "terang": ("#17142B", "#5B3DF5", "#A6CC1F"),  # batang, tengah, titik (latar putih/terang)
    "gelap": ("#FFFFFF", "#8F7BFF", "#C8F03C"),   # latar gelap
    "ikon": ("#FFFFFF", "#17142B", "#C8F03C"),    # di atas kotak ungu
}
BENTUK = [  # dalam kotak 48 x 48 (sama dengan LogoEvedget di Mockup v4)
    ("rect", 8, 8, 32, 8.5, 4.25, 0),
    ("rect", 8, 19.75, 20, 8.5, 4.25, 1),
    ("circle", 35.5, 24, 4.6, 2),
    ("rect", 8, 31.5, 32, 8.5, 4.25, 0),
]


def svg(nama, warna, latar=None, rx=10.5):
    isi = []
    if latar:
        isi.append(f'<rect width="48" height="48" rx="{rx}" fill="{latar}"/>')
    for b in BENTUK:
        if b[0] == "rect":
            _, x, y, w, h, r, i = b
            isi.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{warna[i]}"/>')
        else:
            _, cx, cy, r, i = b
            isi.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{warna[i]}"/>')
    teks = '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">' + "".join(isi) + "</svg>\n"
    (ASET / nama).write_text(teks, encoding="utf-8")


def png(nama, ukuran, sudut=True, skala=1.0):
    k = 4  # gambar 4x lalu dikecilkan supaya tepinya halus
    s = ukuran * k
    u = s / 48
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if sudut:
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=10.5 * u, fill=UNGU)
    else:
        d.rectangle([0, 0, s, s], fill=UNGU)
    warna = WARNA["ikon"]
    pusat = 24

    def t(v):  # skala terhadap pusat
        return (pusat + (v - pusat) * skala) * u

    for b in BENTUK:
        if b[0] == "rect":
            _, x, y, w, h, r, i = b
            d.rounded_rectangle([t(x), t(y), t(x + w), t(y + h)], radius=r * skala * u, fill=warna[i])
        else:
            _, cx, cy, r, i = b
            d.ellipse([t(cx - r), t(cy - r), t(cx + r), t(cy + r)], fill=warna[i])
    img.resize((ukuran, ukuran), Image.LANCZOS).save(ASET / nama)


svg("logo-terang.svg", WARNA["terang"])
svg("logo-gelap.svg", WARNA["gelap"])
svg("ikon-aplikasi.svg", WARNA["ikon"], latar=UNGU)
png("icon-192.png", 192)
png("icon-512.png", 512)
png("favicon-32.png", 32)
png("apple-touch-icon.png", 180, sudut=False)
# Ikon maskable: latar ungu penuh, logo diperkecil ke zona aman (lingkaran tengah 80%).
png("icon-maskable-512.png", 512, sudut=False, skala=0.78)
print("Ikon dibuat di", ASET)
