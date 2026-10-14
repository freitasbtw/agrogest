"""Gera as animações Lottie do app (formato bodymovin 5.7), sem dependências.

Uso (na pasta apps/mobile): python scripts/lottie_gen.py
As cores são trocadas por tema em tempo de execução (src/components/animation.tsx).
"""
import json
import os
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "assets" / "animations"
os.makedirs(OUT, exist_ok=True)
GREEN = [0.0, 0.62, 0.33, 1]
GRAY = [0.55, 0.55, 0.58, 1]
INK = [0.35, 0.35, 0.38, 1]

def st(v): return {"a": 0, "k": v}

def kf(keys, dims=1):
    """keys: lista de (frame, valor). Easing suave entre os quadros."""
    out = []
    for i, (t, s) in enumerate(keys):
        s = s if isinstance(s, list) else [s]
        item = {"t": t, "s": s}
        if i < len(keys) - 1:
            item["i"] = {"x": [0.4] * dims, "y": [1] * dims}
            item["o"] = {"x": [0.6] * dims, "y": [0] * dims}
        out.append(item)
    return {"a": 1, "k": out}

def kf_linear(keys):
    out = []
    for i, (t, s) in enumerate(keys):
        item = {"t": t, "s": [s]}
        if i < len(keys) - 1:
            item["i"] = {"x": [1], "y": [1]}
            item["o"] = {"x": [0], "y": [0]}
        out.append(item)
    return {"a": 1, "k": out}

def pos_kf(keys):
    out = []
    for i, (t, s) in enumerate(keys):
        item = {"t": t, "s": s}
        if i < len(keys) - 1:
            item.update({"i": {"x": 0.45, "y": 1}, "o": {"x": 0.55, "y": 0}, "to": [0, 0, 0], "ti": [0, 0, 0]})
        out.append(item)
    return {"a": 1, "k": out}

def transform():
    return {"ty": "tr", "nm": "Transform", "p": st([0, 0]), "a": st([0, 0]), "s": st([100, 100]),
            "r": st(0), "o": st(100), "sk": st(0), "sa": st(0)}

def stroke(color, width, opacity=100):
    return {"ty": "st", "nm": "Stroke", "c": st(color), "o": st(opacity), "w": st(width), "lc": 2, "lj": 2, "bm": 0}

def fill(color, opacity):
    return {"ty": "fl", "nm": "Fill", "c": st(color), "o": opacity if isinstance(opacity, dict) else st(opacity), "r": 1, "bm": 0}

def ellipse(size): return {"ty": "el", "nm": "Ellipse", "d": 1, "s": st([size, size]), "p": st([0, 0])}

def rect(w, h, r): return {"ty": "rc", "nm": "Rect", "d": 1, "s": st([w, h]), "p": st([0, 0]), "r": st(r)}

def path(points, closed=False):
    n = len(points)
    return {"ty": "sh", "nm": "Path", "ks": st({"i": [[0, 0]] * n, "o": [[0, 0]] * n, "v": points, "c": closed})}

def trim(end, start=None, offset=None):
    return {"ty": "tm", "nm": "Trim", "s": start or st(0), "e": end, "o": offset or st(0), "m": 1}

def group(name, items):
    return {"ty": "gr", "nm": name, "it": items + [transform()]}

def layer(ind, name, shapes, op, position=None, scale=None, rotation=None, opacity=None):
    return {
        "ddd": 0, "ind": ind, "ty": 4, "nm": name, "sr": 1,
        "ks": {"o": opacity or st(100), "r": rotation or st(0), "p": position or st([100, 100, 0]),
               "a": st([0, 0, 0]), "s": scale or st([100, 100, 100])},
        "ao": 0, "shapes": shapes, "ip": 0, "op": op, "st": 0, "bm": 0,
    }

def comp(name, op, layers):
    # Lottie desenha a primeira camada por cima.
    return {"v": "5.7.4", "fr": 60, "ip": 0, "op": op, "w": 200, "h": 200, "nm": name, "ddd": 0,
            "assets": [], "layers": layers}

# 1) Sucesso: círculo se desenha, check entra, leve "pop".
success = comp("success", 60, [
    layer(1, "check", [group("check", [path([[-30, 2], [-9, 23], [33, -21]]),
                                       trim(kf([(18, 0), (38, 100)])), stroke(GREEN, 11)])], 60),
    layer(2, "circle", [group("circle", [ellipse(150), trim(kf([(0, 0), (26, 100)])), stroke(GREEN, 8)])], 60,
          scale=kf([(0, [80, 80, 100]), (26, [100, 100, 100]), (34, [104, 104, 100]), (44, [100, 100, 100])], 3)),
    layer(3, "glow", [group("glow", [ellipse(150), fill(GREEN, kf([(8, 0), (30, 14)]))])], 60),
])

# 2) Aguardando: trilho + arco girando (salvo no aparelho, esperando envio).
pending = comp("pending", 90, [
    layer(1, "arc", [group("arc", [ellipse(140), trim(st(28), offset=kf_linear([(0, 0), (90, 360)])),
                                   stroke(GREEN, 9)])], 90),
    layer(2, "dot", [group("dot", [ellipse(14), fill(GREEN, 100)])], 90,
          scale=kf([(0, [100, 100, 100]), (45, [130, 130, 100]), (90, [100, 100, 100])], 3)),
    layer(3, "track", [group("track", [ellipse(140), stroke(GRAY, 9, 30)])], 90),
])

# 3) Leitura de nota: linhas do documento aparecem e um feixe percorre a folha.
lines = [(-36, 52), (-18, 60), (0, 44), (18, 56), (36, 34)]
line_layers = []
for i, (y, width) in enumerate(lines):
    start = 6 + i * 8
    line_layers.append(layer(
        3 + i, f"line{i}",
        [group("line", [path([[-width / 2 + (60 - width) / 2 - 4, y], [width / 2 + (60 - width) / 2 - 4, y]]),
                        trim(kf([(start, 0), (start + 18, 100)])), stroke(GRAY, 7)])], 120))
scan = comp("scan", 120, [
    layer(1, "beam", [group("beam", [path([[-58, 0], [58, 0]]), stroke(GREEN, 5)]),
                      group("beamGlow", [rect(116, 18, 9), fill(GREEN, 12)])], 120,
          position=pos_kf([(0, [100, 42, 0]), (60, [100, 158, 0]), (120, [100, 42, 0])])),
    layer(2, "doc", [group("doc", [rect(108, 138, 14), stroke(INK, 7)])], 120),
    *line_layers,
])

for name, data in {"success": success, "pending": pending, "scan": scan}.items():
    with open(f"{OUT}/{name}.json", "w", encoding="utf-8") as f:
        json.dump(data, f, separators=(",", ":"))
    print(name, os.path.getsize(f"{OUT}/{name}.json"), "bytes")
