#!/usr/bin/env python3
"""Assets do ARA 785: logo.svg, print.png (colmeia) e demo.gif (abelhas trabalhando)."""
import math
import os

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(__file__), "..")
ASSETS = os.path.join(RAIZ, "assets")
os.makedirs(ASSETS, exist_ok=True)

MADEIRA = (110, 69, 28)
CERA = [(246, 196, 83), (238, 178, 60), (224, 138, 46), (203, 191, 165), (249, 226, 160), (233, 163, 25)]
MARROM = (74, 47, 13)
FUNDO = (253, 243, 211)


def fonte(tam, bold=False):
    for nome in (["DejaVuSans-Bold.ttf"] if bold else ["DejaVuSans.ttf"]):
        for pasta in ("/usr/share/fonts/truetype/dejavu/", "/usr/share/fonts/"):
            caminho = os.path.join(pasta, nome)
            if os.path.exists(caminho):
                return ImageFont.truetype(caminho, tam)
    return ImageFont.load_default()


def hexagono(d, cx, cy, r, cor, borda=(160, 105, 25)):
    pontos = [(cx + r * math.cos(math.radians(60 * i - 90)),
               cy + r * math.sin(math.radians(60 * i - 90))) for i in range(6)]
    d.polygon(pontos, fill=cor, outline=borda, width=3)


def abelha(d, cx, cy, escala=1.0, travada=False, asa=0):
    w, h = 54 * escala, 40 * escala
    # asas
    for lado in (-1, 1):
        x0 = cx + lado * 4 * escala - 13 * escala
        d.ellipse([x0, cy - h / 2 - 14 * escala - asa, x0 + 26 * escala, cy - h / 2 + 2 * escala - asa],
                  fill=(230, 244, 255), outline=(157, 184, 196), width=2)
    # corpo listrado
    corpo = Image.new("RGBA", (int(w), int(h)), (0, 0, 0, 0))
    dc = ImageDraw.Draw(corpo)
    dc.ellipse([0, 0, w - 1, h - 1], fill=(203, 191, 165) if travada else (242, 183, 5))
    for x in range(0, int(w), int(19 * escala)):
        dc.rectangle([x + 11 * escala, 0, x + 20 * escala, h], fill=(51, 36, 10))
    mascara = Image.new("L", (int(w), int(h)), 0)
    ImageDraw.Draw(mascara).ellipse([0, 0, w - 1, h - 1], fill=255)
    corpo.putalpha(mascara)
    if travada:
        corpo = corpo.rotate(160, expand=True)
    d._image.paste(corpo, (int(cx - corpo.width / 2), int(cy - corpo.height / 2)), corpo)
    d.ellipse([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], outline=(51, 36, 10), width=2)


def cena(progresso=1.0, asa=0):
    """progresso 0..1: favos acendem e abelhas aparecem (para o GIF)."""
    img = Image.new("RGB", (1200, 760), MADEIRA)
    d = ImageDraw.Draw(img)
    d.rectangle([26, 26, 1174, 734], fill=FUNDO, outline=(122, 74, 18), width=4)
    d.text((56, 48), "ARA 785 · Workers Studio", font=fonte(38, True), fill=MARROM)
    d.text((56, 98), "a colmeia dos processos em segundo plano — heartbeat, tarefas e escala",
           font=fonte(20), fill=(138, 106, 53))
    rotulos = [("abelha-01", "operária · 74,8%"), ("abelha-02", "operária · 74,8%"),
               ("abelha-03", "operária · 74,3%"), ("abelha-04", "TRAVADA · silêncio 4500 ms"),
               ("abelha-05", "operária · 87,6%"), ("abelha-06", "sobrecarregada · 100%")]
    for i, (nome, estado) in enumerate(rotulos):
        cx = 165 + i * 175
        cy = 330 if i % 2 == 0 else 415
        aceso = progresso * 6 > i
        cor = CERA[i] if aceso else (249, 238, 205)
        hexagono(d, cx, cy, 98, cor)
        if aceso:
            abelha(d, cx, cy - 38, 1.0, travada=(i == 3), asa=asa if i != 3 else 0)
            d.text((cx, cy + 8), nome, font=fonte(19, True), fill=MARROM, anchor="ma")
            cor_txt = (179, 64, 46) if i == 3 else MARROM
            d.text((cx, cy + 34), estado, font=fonte(12 if i == 3 else 14, i == 3), fill=cor_txt, anchor="ma")
    # rótulo do pote de mel
    d.rounded_rectangle([56, 560, 1144, 690], radius=8, fill=(255, 248, 224),
                        outline=(201, 151, 63), width=3)
    d.text((80, 578), "Escala: ampliar 6 → 7 workers", font=fonte(26, True), fill=MARROM)
    d.text((80, 620), "makespan 21800 ms · vazão 38,53 tarefas/min · utilização média 82,3% · espera p95 14500 ms",
           font=fonte(19), fill=MARROM)
    d.text((80, 652), "abelha-04 travada: 3 tarefas redistribuídas para as operárias saudáveis",
           font=fonte(19), fill=(179, 64, 46))
    return img


def main():
    cena(1.0).save(os.path.join(ASSETS, "print.png"))
    quadros = [cena(p / 10, asa=(p % 2) * 4) for p in range(1, 11)]
    quadros += [cena(1.0, asa=(p % 2) * 4) for p in range(6)]
    quadros[0].save(os.path.join(ASSETS, "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=220, loop=0)
    logo = """<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
<polygon points="120,14 212,67 212,173 120,226 28,173 28,67" fill="#f6c453" stroke="#7a4a12" stroke-width="7"/>
<ellipse cx="94" cy="86" rx="30" ry="17" fill="#e6f4ff" stroke="#9db8c4" stroke-width="3" transform="rotate(-24 94 86)"/>
<ellipse cx="148" cy="86" rx="30" ry="17" fill="#e6f4ff" stroke="#9db8c4" stroke-width="3" transform="rotate(24 148 86)"/>
<clipPath id="corpo"><ellipse cx="120" cy="132" rx="56" ry="42"/></clipPath>
<g clip-path="url(#corpo)">
<rect x="64" y="90" width="112" height="84" fill="#f2b705"/>
<rect x="92" y="90" width="17" height="84" fill="#33240a"/>
<rect x="126" y="90" width="17" height="84" fill="#33240a"/>
<rect x="160" y="90" width="17" height="84" fill="#33240a"/>
</g>
<ellipse cx="120" cy="132" rx="56" ry="42" fill="none" stroke="#33240a" stroke-width="5"/>
<circle cx="84" cy="122" r="5" fill="#33240a"/>
</svg>
"""
    with open(os.path.join(ASSETS, "logo.svg"), "w", encoding="utf-8") as f:
        f.write(logo)
    print("assets gerados: logo.svg print.png demo.gif")


if __name__ == "__main__":
    main()
